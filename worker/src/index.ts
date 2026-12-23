import { accessToken, fields, Google } from "./google";
import { localClock, lowStockDue, lowStockMessage, type StockItem } from "./logic";

export interface Env {
  FIREBASE_PROJECT_ID: string;
  FIREBASE_CLIENT_EMAIL: string;
  FIREBASE_PRIVATE_KEY: string;
  APP_URL: string;
}

async function pushToUser(google: Google, uid: string, data: Record<string, string>): Promise<void> {
  const user = await google.get(`users/${uid}`);
  const tokens = ((user && fields(user).pushTokens) as string[] | undefined) ?? [];
  for (const token of tokens) {
    if ((await google.push(token, data)) === "gone") await google.removeToken(`users/${uid}`, token);
  }
}

async function sendDueQuestions(google: Google, now: Date): Promise<void> {
  for (const doc of await google.dueQueue(now)) {
    const item = fields(doc) as { uid: string; title: string; body: string; url: string };
    const id = doc.name.split("/").pop()!;
    await pushToUser(google, item.uid, { title: item.title, body: item.body, url: item.url, tag: `ask-${id}` });
    await google.delete(doc.name);
  }
}

async function sendLowStock(google: Google, now: Date, appUrl: string): Promise<void> {
  const clock = localClock(now);
  for (const user of await google.list("users")) {
    const uid = user.name.split("/").pop()!;
    const data = fields(user) as { lowStockNotifiedOn?: string };
    if (!lowStockDue(clock, data.lowStockNotifiedOn ?? null)) continue;
    await google.setString(`users/${uid}`, "lowStockNotifiedOn", clock.date);
    const meds = (await google.list(`users/${uid}/meds`)).map((doc) => fields(doc) as unknown as StockItem);
    const message = lowStockMessage(meds);
    if (message) await pushToUser(google, uid, { ...message, url: `${appUrl}/vaistinele/`, tag: "low-stock" });
  }
}

async function tick(env: Env): Promise<void> {
  const google = new Google(env.FIREBASE_PROJECT_ID, await accessToken(env.FIREBASE_CLIENT_EMAIL, env.FIREBASE_PRIVATE_KEY));
  const now = new Date();
  await sendDueQuestions(google, now);
  await sendLowStock(google, now, env.APP_URL.replace(/\/$/, ""));
}

const worker = {
  async scheduled(_controller: unknown, env: Env, ctx: { waitUntil(promise: Promise<unknown>): void }) {
    ctx.waitUntil(tick(env));
  },
};

export default worker;
