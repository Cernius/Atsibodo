"use client";

import { onAuthStateChanged, type User } from "firebase/auth";
import {
  collection,
  deleteDoc,
  doc,
  increment,
  onSnapshot,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
} from "firebase/firestore";
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { dayKey } from "./dates";
import { auth, BASE_PATH, firestore, isConfigured } from "./firebase";
import type { Headache, Helped, Intake, Level, Med, Period, Settings } from "./types";
import { ASK_AFTER_MS, DEFAULT_PERIOD_LENGTH } from "./types";

export interface Snapshot {
  headaches: Headache[];
  meds: Med[];
  intakes: Intake[];
  periods: Period[];
  settings: Settings;
}

interface StoreValue extends Snapshot {
  user: User | null;
  authReady: boolean;
  dataReady: boolean;
  configured: boolean;
}

const EMPTY: Snapshot = { headaches: [], meds: [], intakes: [], periods: [], settings: { periodLength: DEFAULT_PERIOD_LENGTH, emailReminders: true } };

const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const configured = isConfigured();
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(!configured);
  const [data, setData] = useState<Snapshot>(EMPTY);
  const [loaded, setLoaded] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!configured) return;
    return onAuthStateChanged(auth(), (next) => {
      setUser(next);
      setAuthReady(true);
    });
  }, [configured]);

  useEffect(() => {
    if (!user) return;
    const db = firestore();
    const base = `users/${user.uid}`;
    const mark = (name: string) => setLoaded((prev) => (prev.has(name) ? prev : new Set(prev).add(name)));
    const unsubscribers = [
      onSnapshot(collection(db, base, "headaches"), (snap) => {
        setData((prev) => ({ ...prev, headaches: snap.docs.map((d) => d.data() as Headache) }));
        mark("headaches");
      }),
      onSnapshot(collection(db, base, "meds"), (snap) => {
        const meds = snap.docs.map((d) => ({ ...(d.data() as Omit<Med, "id">), id: d.id }));
        setData((prev) => ({ ...prev, meds: meds.sort((a, b) => a.name.localeCompare(b.name, "lt")) }));
        mark("meds");
      }),
      onSnapshot(collection(db, base, "intakes"), (snap) => {
        const intakes = snap.docs.map((d) => ({ ...(d.data() as Omit<Intake, "id">), id: d.id }));
        setData((prev) => ({ ...prev, intakes: intakes.sort((a, b) => a.takenAt.localeCompare(b.takenAt)) }));
        mark("intakes");
      }),
      onSnapshot(collection(db, base, "periods"), (snap) => {
        setData((prev) => ({ ...prev, periods: snap.docs.map((d) => ({ ...(d.data() as Omit<Period, "id">), id: d.id })) }));
        mark("periods");
      }),
      onSnapshot(doc(db, "users", user.uid), (snap) => {
        const value = snap.data() ?? {};
        setData((prev) => ({ ...prev, settings: { periodLength: Number(value.periodLength ?? DEFAULT_PERIOD_LENGTH), emailReminders: value.emailReminders !== false } }));
        mark("settings");
      }),
    ];
    return () => {
      unsubscribers.forEach((unsubscribe) => unsubscribe());
      setData(EMPTY);
      setLoaded(new Set());
    };
  }, [user]);

  const value = useMemo<StoreValue>(
    () => ({ ...data, user, authReady, dataReady: loaded.size === 5, configured }),
    [data, user, authReady, loaded, configured],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const value = useContext(StoreContext);
  if (!value) throw new Error("useStore outside StoreProvider");
  return value;
}

function uid(): string {
  const current = auth().currentUser;
  if (!current) throw new Error("Not signed in");
  return current.uid;
}

function userDoc(...path: string[]) {
  return doc(firestore(), "users", uid(), ...path);
}

function newId(): string {
  return doc(collection(firestore(), "ids")).id;
}

export async function saveHeadache(headache: Headache): Promise<void> {
  await setDoc(userDoc("headaches", headache.date), headache);
}

export async function logHeadacheNow(level: Level): Promise<void> {
  const now = new Date();
  await setDoc(userDoc("headaches", dayKey(now)), { date: dayKey(now), level, startedAt: now.toISOString(), endedAt: null, note: "" }, { merge: true });
}

export async function deleteHeadache(date: string): Promise<void> {
  await deleteDoc(userDoc("headaches", date));
}

export async function saveMed(med: Omit<Med, "id"> & { id?: string }): Promise<void> {
  const { id, ...fields } = med;
  await setDoc(userDoc("meds", id ?? newId()), fields);
}

export async function deleteMed(id: string): Promise<void> {
  await deleteDoc(userDoc("meds", id));
}

export async function addPack(med: Med): Promise<void> {
  await updateDoc(userDoc("meds", med.id), { count: increment(med.packSize) });
}

export async function addIntake(input: { takenAt: Date; medId: string | null; name: string; amount: number }): Promise<void> {
  const id = newId();
  const intake: Omit<Intake, "id"> = {
    date: dayKey(input.takenAt),
    takenAt: input.takenAt.toISOString(),
    medId: input.medId,
    name: input.name,
    amount: input.amount,
    helped: null,
  };
  const batch = writeBatch(firestore());
  batch.set(userDoc("intakes", id), intake);
  if (input.medId) batch.update(userDoc("meds", input.medId), { count: increment(-input.amount) });
  const askAt = input.takenAt.getTime() + ASK_AFTER_MS;
  if (askAt > Date.now()) {
    batch.set(doc(firestore(), "reminders", id), {
      uid: uid(),
      sendAt: Timestamp.fromMillis(askAt),
      title: `Ar padėjo ${input.name}?`,
      body: "Praėjo 2 valandos nuo vaistų. Atidaryk nuorodą ir pažymėk, ar padėjo.",
      url: `${window.location.origin}${BASE_PATH}/?ivertinti=${id}`,
    });
  }
  await batch.commit();
}

export async function deleteIntake(intake: Intake, meds: Med[]): Promise<void> {
  const batch = writeBatch(firestore());
  batch.delete(userDoc("intakes", intake.id));
  if (intake.medId && meds.some((m) => m.id === intake.medId)) {
    batch.update(userDoc("meds", intake.medId), { count: increment(intake.amount) });
  }
  batch.delete(doc(firestore(), "reminders", intake.id));
  await batch.commit();
}

export async function rateIntake(id: string, helped: Helped): Promise<void> {
  const batch = writeBatch(firestore());
  batch.update(userDoc("intakes", id), { helped });
  batch.delete(doc(firestore(), "reminders", id));
  await batch.commit();
}

export async function startPeriod(start: string, length: number): Promise<void> {
  await setDoc(userDoc("periods", start), { start, length });
}

export async function setPeriodLength(period: Period, length: number): Promise<void> {
  await updateDoc(userDoc("periods", period.id), { length: Math.max(1, Math.min(14, length)) });
}

export async function deletePeriod(id: string): Promise<void> {
  await deleteDoc(userDoc("periods", id));
}

export async function rememberEmail(): Promise<void> {
  const current = auth().currentUser;
  if (current?.email) await setDoc(doc(firestore(), "users", current.uid), { email: current.email }, { merge: true });
}

export async function saveSettings(settings: Partial<Settings>): Promise<void> {
  await setDoc(doc(firestore(), "users", uid()), settings, { merge: true });
}

export interface ExportFile extends Snapshot {
  app: "atsibodo";
  version: 1;
  exportedAt: string;
}

export function buildExport(data: Snapshot): ExportFile {
  const { headaches, meds, intakes, periods, settings } = data;
  return { app: "atsibodo", version: 1, exportedAt: new Date().toISOString(), headaches, meds, intakes, periods, settings };
}

export async function importData(file: ExportFile): Promise<void> {
  if (file.app !== "atsibodo" || file.version !== 1) throw new Error("Netinkamas failas");
  const writes: [string[], object][] = [
    ...file.headaches.map((h): [string[], object] => [["headaches", h.date], h]),
    ...file.meds.map(({ id, ...m }): [string[], object] => [["meds", id], m]),
    ...file.intakes.map(({ id, ...i }): [string[], object] => [["intakes", id], i]),
    ...file.periods.map(({ id, ...p }): [string[], object] => [["periods", id], p]),
  ];
  for (let i = 0; i < writes.length; i += 400) {
    const batch = writeBatch(firestore());
    for (const [path, value] of writes.slice(i, i + 400)) batch.set(userDoc(...path), value);
    await batch.commit();
  }
  await saveSettings(file.settings);
}
