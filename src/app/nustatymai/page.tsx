"use client";

import { signOut } from "firebase/auth";
import { useRef, useState } from "react";
import { Button, Card, Stepper } from "@/components/ui";
import { auth } from "@/lib/firebase";
import { buildExport, importData, saveSettings, useStore, type ExportFile } from "@/lib/store";

export default function SettingsPage() {
  const store = useStore();
  const [message, setMessage] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);

  async function exportJson() {
    const data = buildExport(store);
    const name = `atsibodo-${data.exportedAt.slice(0, 10)}.json`;
    const file = new File([JSON.stringify(data, null, 2)], name, { type: "application/json" });
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title: name }).catch(() => undefined);
      return;
    }
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = name;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  async function importJson(file: File) {
    try {
      const data = JSON.parse(await file.text()) as ExportFile;
      if (!confirm("Įkelti duomenis iš failo? Įrašai su tais pačiais ID bus perrašyti.")) return;
      await importData(data);
      setMessage("Duomenys įkelti.");
    } catch (error) {
      setMessage(`Nepavyko įkelti: ${String(error)}`);
    }
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Nustatymai</h1>

      <Card className="flex items-center justify-between gap-3">
        <div>
          <p className="font-semibold">Priminimai el. paštu</p>
          <p className="text-sm text-muted">
            Į {store.user?.email}: 10:00, kai baigiasi vaistai, ir „Ar padėjo?“ praėjus 2 val. po vaistų.
          </p>
        </div>
        <input
          type="checkbox"
          className="h-6 w-6 accent-[var(--accent)]"
          checked={store.settings.emailReminders}
          onChange={(e) => saveSettings({ emailReminders: e.target.checked })}
          aria-label="Priminimai el. paštu"
        />
      </Card>

      <Card className="flex items-center justify-between gap-3">
        <div>
          <p className="font-semibold">Menkių trukmė</p>
          <p className="text-sm text-muted">Tiek dienų pažymima paspaudus „Menkės prasidėjo“.</p>
        </div>
        <Stepper value={store.settings.periodLength} onChange={(periodLength) => saveSettings({ periodLength: Math.max(1, Math.min(14, periodLength)) })} min={1} suffix=" d." />
      </Card>

      <Card className="space-y-3">
        <p className="font-semibold">Atsarginė kopija</p>
        <p className="text-sm text-muted">Visi duomenys viename JSON faile.</p>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="ghost" onClick={exportJson}>
            Eksportuoti
          </Button>
          <Button variant="ghost" onClick={() => fileInput.current?.click()}>
            Importuoti
          </Button>
        </div>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) importJson(file);
            e.target.value = "";
          }}
        />
      </Card>

      {message && <p className="text-sm">{message}</p>}

      <Card className="flex items-center justify-between">
        <p className="text-sm text-muted">{store.user?.email}</p>
        <Button variant="ghost" onClick={() => signOut(auth())}>
          Atsijungti
        </Button>
      </Card>
    </div>
  );
}
