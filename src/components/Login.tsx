"use client";

import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from "firebase/auth";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { auth } from "@/lib/firebase";
import { Button, inputClass } from "./ui";

const REGISTER_ERRORS: Record<string, string> = {
  "auth/email-already-in-use": "Toks el. paštas jau užregistruotas. Prisijunk.",
  "auth/invalid-email": "Neteisingas el. pašto adresas.",
  "auth/weak-password": "Slaptažodis per trumpas. Reikia bent 6 simbolių.",
  "auth/operation-not-allowed": "Registracija išjungta.",
};

export function AuthScreen({ mode }: { mode: "login" | "register" }) {
  const register = mode === "register";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (register && password !== repeat) {
      setError("Slaptažodžiai nesutampa.");
      return;
    }
    setBusy(true);
    try {
      if (register) await createUserWithEmailAndPassword(auth(), email.trim(), password);
      else await signInWithEmailAndPassword(auth(), email.trim(), password);
    } catch (caught) {
      const code = (caught as { code?: string }).code ?? "";
      setError(register ? (REGISTER_ERRORS[code] ?? "Nepavyko užsiregistruoti. Bandyk dar kartą.") : "Neprisijungė. Patikrink el. paštą ir slaptažodį.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-dvh items-center justify-center p-6">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4">
        <div className="text-center">
          <p className="text-5xl">🤕</p>
          <h1 className="mt-2 text-3xl font-bold">Atsibodo</h1>
          <p className="text-muted">{register ? "Susikurk paskyrą. Galva paskaudės ir be jos." : "Galva, vaistai ir menkės vienoje vietoje."}</p>
        </div>
        <input className={inputClass} type="email" autoComplete="email" placeholder="El. paštas" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <input
          className={inputClass}
          type="password"
          autoComplete={register ? "new-password" : "current-password"}
          placeholder="Slaptažodis"
          minLength={register ? 6 : undefined}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        {register && (
          <input className={inputClass} type="password" autoComplete="new-password" placeholder="Pakartok slaptažodį" value={repeat} onChange={(e) => setRepeat(e.target.value)} required />
        )}
        {error && <p className="text-sm text-red-600">{error}</p>}
        <Button type="submit" disabled={busy} className="w-full">
          {register ? "Registruotis" : "Prisijungti"}
        </Button>
        <p className="text-center text-sm text-muted">
          {register ? (
            <>
              Jau turi paskyrą?{" "}
              <Link href="/" className="font-semibold text-accent">
                Prisijunk
              </Link>
            </>
          ) : (
            <>
              Dar neturi paskyros?{" "}
              <Link href="/registracija/" className="font-semibold text-accent">
                Registruokis
              </Link>
            </>
          )}
        </p>
      </form>
    </div>
  );
}
