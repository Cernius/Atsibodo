import { sendEmail } from "./brevo";
import { accessToken, fields, Google } from "./google";
import { buildEmail, localClock, lowStockDue, lowStockMessage, type Email, type StockItem } from "./logic";

export interface Env {
  FIREBASE_PROJECT_ID: string;
  FIREBASE_CLIENT_EMAIL: string;
  FIREBASE_PRIVATE_KEY: string;
  BREVO_API_KEY: string;
  SENDER_EMAIL: string;
  APP_URL: string;
}

interface UserInfo {
  email?: string;
  emailReminders?: boolean;
  lowStockNotifiedOn?: string;
}

function recipient(user: UserInfo | null): string | null {
  if (!user?.email || user.emailReminders === false) return null;
  return user.email;
}

async function sendDueQuestions(google: Google, env: Env, now: Date): Promise<void> {
  for (const doc of await google.dueQueue(now)) {
    const item = fields(doc) as { uid: string; title: string; body: string; url: string };
    const userDoc = await google.get(`users/${item.uid}`);
    const to = recipient(userDoc ? (fields(userDoc) as UserInfo) : null);
    if (to) await sendEmail(env.BREVO_API_KEY, env.SENDER_EMAIL, to, buildEmail(item.title, item.body, item.url, "Pažymėti, ar padėjo"));
    await google.delete(doc.name);
  }
}

async function sendLowStock(google: Google, env: Env, now: Date, appUrl: string): Promise<void> {
  const clock = localClock(now);
  for (const user of await google.list("users")) {
    const uid = user.name.split("/").pop()!;
    const info = fields(user) as UserInfo;
    if (!lowStockDue(clock, info.lowStockNotifiedOn ?? null)) continue;
    await google.setString(`users/${uid}`, "lowStockNotifiedOn", clock.date);
    const to = recipient(info);
    if (!to) continue;
    const meds = (await google.list(`users/${uid}/meds`)).map((doc) => fields(doc) as unknown as StockItem);
    const message = lowStockMessage(meds);
    if (!message) continue;
    const email: Email = buildEmail(message.title, message.body, `${appUrl}/vaistinele/`, "Atidaryti vaistinėlę");
    await sendEmail(env.BREVO_API_KEY, env.SENDER_EMAIL, to, email);
  }
}

async function tick(env: Env): Promise<void> {
  const google = new Google(env.FIREBASE_PROJECT_ID, await accessToken(env.FIREBASE_CLIENT_EMAIL, env.FIREBASE_PRIVATE_KEY));
  const now = new Date();
  await sendDueQuestions(google, env, now);
  await sendLowStock(google, env, now, env.APP_URL.replace(/\/$/, ""));
}

const worker = {
  async scheduled(_controller: unknown, env: Env, ctx: { waitUntil(promise: Promise<unknown>): void }) {
    ctx.waitUntil(tick(env));
  },
};

export default worker;
