const TOKEN_URL = "https://oauth2.googleapis.com/token";
const SCOPES = "https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/firebase.messaging";

let cached: { token: string; expires: number } | null = null;

function base64url(input: ArrayBuffer | string): string {
  const bytes = typeof input === "string" ? new TextEncoder().encode(input) : new Uint8Array(input);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function importKey(pem: string): Promise<CryptoKey> {
  const body = pem.replace(/\\n/g, "\n").replace(/-----[^-]+-----/g, "").replace(/\s+/g, "");
  const der = Uint8Array.from(atob(body), (c) => c.charCodeAt(0));
  return crypto.subtle.importKey("pkcs8", der, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
}

export async function accessToken(clientEmail: string, privateKey: string): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  if (cached && cached.expires - 60 > now) return cached.token;
  const header = base64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = base64url(JSON.stringify({ iss: clientEmail, scope: SCOPES, aud: TOKEN_URL, iat: now, exp: now + 3600 }));
  const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", await importKey(privateKey), new TextEncoder().encode(`${header}.${claims}`));
  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${header}.${claims}.${base64url(signature)}` }),
  });
  if (!response.ok) throw new Error(`token ${response.status}: ${await response.text()}`);
  const json = (await response.json()) as { access_token: string; expires_in: number };
  cached = { token: json.access_token, expires: now + json.expires_in };
  return json.access_token;
}

type Value =
  | { stringValue: string }
  | { integerValue: string }
  | { doubleValue: number }
  | { timestampValue: string }
  | { nullValue: null }
  | { booleanValue: boolean }
  | { arrayValue: { values?: Value[] } }
  | { mapValue: { fields?: Record<string, Value> } };

export interface FirestoreDoc {
  name: string;
  fields?: Record<string, Value>;
}

export function plain(value: Value | undefined): unknown {
  if (!value) return undefined;
  if ("stringValue" in value) return value.stringValue;
  if ("integerValue" in value) return Number(value.integerValue);
  if ("doubleValue" in value) return value.doubleValue;
  if ("timestampValue" in value) return value.timestampValue;
  if ("booleanValue" in value) return value.booleanValue;
  if ("nullValue" in value) return null;
  if ("arrayValue" in value) return (value.arrayValue.values ?? []).map(plain);
  if ("mapValue" in value) return Object.fromEntries(Object.entries(value.mapValue.fields ?? {}).map(([k, v]) => [k, plain(v)]));
  return undefined;
}

export function fields(doc: FirestoreDoc): Record<string, unknown> {
  return Object.fromEntries(Object.entries(doc.fields ?? {}).map(([k, v]) => [k, plain(v)]));
}

export class Google {
  constructor(
    private projectId: string,
    private token: string,
  ) {}

  private get root(): string {
    return `https://firestore.googleapis.com/v1/projects/${this.projectId}/databases/(default)/documents`;
  }

  private async call<T>(url: string, init: RequestInit = {}): Promise<T> {
    const response = await fetch(url, { ...init, headers: { authorization: `Bearer ${this.token}`, "content-type": "application/json", ...init.headers } });
    if (!response.ok) throw new Error(`${init.method ?? "GET"} ${url} → ${response.status}: ${await response.text()}`);
    return (await response.json()) as T;
  }

  async list(path: string): Promise<FirestoreDoc[]> {
    const docs: FirestoreDoc[] = [];
    let pageToken = "";
    do {
      const page = await this.call<{ documents?: FirestoreDoc[]; nextPageToken?: string }>(
        `${this.root}/${path}?pageSize=300${pageToken ? `&pageToken=${pageToken}` : ""}`,
      );
      docs.push(...(page.documents ?? []));
      pageToken = page.nextPageToken ?? "";
    } while (pageToken);
    return docs;
  }

  async dueQueue(now: Date): Promise<FirestoreDoc[]> {
    const rows = await this.call<{ document?: FirestoreDoc }[]>(`${this.root}:runQuery`, {
      method: "POST",
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: "pushQueue" }],
          where: { fieldFilter: { field: { fieldPath: "sendAt" }, op: "LESS_THAN_OR_EQUAL", value: { timestampValue: now.toISOString() } } },
          limit: 50,
        },
      }),
    });
    return rows.flatMap((row) => (row.document ? [row.document] : []));
  }

  async get(path: string): Promise<FirestoreDoc | null> {
    const response = await fetch(`${this.root}/${path}`, { headers: { authorization: `Bearer ${this.token}` } });
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`GET ${path} → ${response.status}`);
    return (await response.json()) as FirestoreDoc;
  }

  async delete(name: string): Promise<void> {
    await this.call(`https://firestore.googleapis.com/v1/${name}`, { method: "DELETE" });
  }

  async setString(path: string, field: string, value: string): Promise<void> {
    await this.call(`${this.root}/${path}?updateMask.fieldPaths=${field}`, {
      method: "PATCH",
      body: JSON.stringify({ fields: { [field]: { stringValue: value } } }),
    });
  }

  async removeToken(userPath: string, token: string): Promise<void> {
    await this.call(`${this.root}:commit`, {
      method: "POST",
      body: JSON.stringify({
        writes: [
          {
            transform: {
              document: `projects/${this.projectId}/databases/(default)/documents/${userPath}`,
              fieldTransforms: [{ fieldPath: "pushTokens", removeAllFromArray: { values: [{ stringValue: token }] } }],
            },
          },
        ],
      }),
    });
  }

  async push(token: string, data: Record<string, string>): Promise<"sent" | "gone"> {
    const response = await fetch(`https://fcm.googleapis.com/v1/projects/${this.projectId}/messages:send`, {
      method: "POST",
      headers: { authorization: `Bearer ${this.token}`, "content-type": "application/json" },
      body: JSON.stringify({ message: { token, data, webpush: { headers: { Urgency: "high", TTL: "86400" } } } }),
    });
    if (response.ok) return "sent";
    const text = await response.text();
    if (response.status === 404 || text.includes("UNREGISTERED")) return "gone";
    throw new Error(`FCM ${response.status}: ${text}`);
  }
}
