"use client";

import { signOut } from "firebase/auth";
import { useEffect, useRef, useState } from "react";
import { Button, Card, Stepper } from "@/components/ui";
import { auth } from "@/lib/firebase";
import { enablePush, pushState, type PushState } from "@/lib/push";
import { buildExport, importData, saveSettings, useStore, type ExportFile } from "@/lib/store";

const PUSH_TEXT: Record<PushState, string> = {
  unsupported: "Šioje naršyklėje pranešimai neveikia.",
  "needs-home-screen": "iPhone pranešimai veikia tik atidarius programėlę iš pradžios ekrano. Safari: Bendrinti → „Į pradžios ekraną“.",
  denied: "Pranešimai išjungti. Įjunk juos telefono nustatymuose.",
  off: "Pranešimai dar neįjungti.",
  on: "Pranešimai įjungti. 10:00 primins apie baigiančius vaistus, o po 2 val. paklaus „Ar padėjo?“.",
};

export default function SettingsPage() {
  const store = useStore();
  const [push, setPush] = useState<PushState | null>(null);
  const [message, setMessage] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    pushState().then(setPush);
  }, []);

  async function turnOnPush() {
    try {
      setPush(await enablePush());
    } catch (error) {
      setMessage(`Nepavyko įjungti pranešimų: ${String(error)}`);
    }
  }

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

      <Card className="space-y-3">
        <p className="font-semibold">Pranešimai</p>
        {push && <p className="text-sm text-muted">{PUSH_TEXT[push]}</p>}
        {push === "off" && <Button onClick={turnOnPush}>Įjungti pranešimus</Button>}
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
