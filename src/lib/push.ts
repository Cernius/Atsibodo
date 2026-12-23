import { arrayUnion, doc, setDoc } from "firebase/firestore";
import { getMessaging, getToken, isSupported } from "firebase/messaging";
import { auth, BASE_PATH, firebaseApp, firestore, VAPID_KEY } from "./firebase";

export type PushState = "unsupported" | "needs-home-screen" | "denied" | "off" | "on";

function isIos(): boolean {
  return /iPhone|iPad|iPod/.test(navigator.userAgent);
}

function isStandalone(): boolean {
  return window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

export async function pushState(): Promise<PushState> {
  if (isIos() && !isStandalone()) return "needs-home-screen";
  if (!("Notification" in window) || !(await isSupported())) return "unsupported";
  if (Notification.permission === "denied") return "denied";
  return Notification.permission === "granted" ? "on" : "off";
}

export async function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (!("serviceWorker" in navigator)) return null;
  return navigator.serviceWorker.register(`${BASE_PATH}/sw.js`, { scope: `${BASE_PATH}/` });
}

export async function enablePush(): Promise<PushState> {
  const permission = await Notification.requestPermission();
  if (permission !== "granted") return permission === "denied" ? "denied" : "off";
  await refreshPushToken();
  return "on";
}

export async function refreshPushToken(): Promise<void> {
  const user = auth().currentUser;
  if (!user || Notification.permission !== "granted" || !(await isSupported())) return;
  const registration = await registerServiceWorker();
  if (!registration) return;
  await navigator.serviceWorker.ready;
  const token = await getToken(getMessaging(firebaseApp()), { vapidKey: VAPID_KEY, serviceWorkerRegistration: registration });
  if (token) await setDoc(doc(firestore(), "users", user.uid), { pushTokens: arrayUnion(token) }, { merge: true });
}
