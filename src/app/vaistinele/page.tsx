"use client";

import { useState } from "react";
import { Button, Card, inputClass, Sheet, Stepper } from "@/components/ui";
import { formatAmount } from "@/lib/logic";
import { addPack, deleteMed, saveMed, useStore } from "@/lib/store";
import type { Med } from "@/lib/types";
import { DEFAULT_LOW_LIMIT } from "@/lib/types";

type Draft = Omit<Med, "id"> & { id?: string };

const EMPTY_DRAFT: Draft = { name: "", strength: "", count: 10, lowLimit: DEFAULT_LOW_LIMIT, packSize: 10 };

export default function MedicineCabinetPage() {
  const { meds } = useStore();
  const [draft, setDraft] = useState<Draft | null>(null);

  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Vaistinėlė</h1>
        <Button onClick={() => setDraft({ ...EMPTY_DRAFT })}>+ Vaistas</Button>
      </header>

      {meds.length === 0 && (
        <Card className="text-center text-muted">
          <p className="text-4xl">🫙</p>
          <p>Vaistinėlė tuščia. Gal ir gerai, bet geriau ką nors turėti.</p>
        </Card>
      )}

      {meds.map((med) => {
        const low = med.count <= med.lowLimit;
        return (
          <Card key={med.id} className={low ? "border-amber-400 dark:border-amber-700" : ""}>
            <div className="flex items-start justify-between gap-3">
              <button className="text-left" onClick={() => setDraft({ ...med })}>
                <p className="text-lg font-semibold">
                  {med.name} <span className="text-sm font-normal text-muted">{med.strength}</span>
                </p>
                <p className={low ? "font-semibold text-amber-600 dark:text-amber-400" : "text-muted"}>
                  Liko {formatAmount(med.count)} vnt.{low ? " · laikas į vaistinę" : ""}
                </p>
              </button>
              <Button variant="ghost" onClick={() => addPack(med)}>
                + pakuotė ({med.packSize})
              </Button>
            </div>
          </Card>
        );
      })}

      <Sheet open={draft !== null} onClose={() => setDraft(null)} title={draft?.id ? "Redaguoti vaistą" : "Naujas vaistas"}>
        {draft && <MedForm draft={draft} onDone={() => setDraft(null)} />}
      </Sheet>
    </div>
  );
}

function MedForm({ draft, onDone }: { draft: Draft; onDone: () => void }) {
  const [value, setValue] = useState(draft);
  const set = (patch: Partial<Draft>) => setValue((prev) => ({ ...prev, ...patch }));

  async function save() {
    if (!value.name.trim()) return;
    await saveMed({ ...value, name: value.name.trim(), strength: value.strength.trim() });
    onDone();
  }

  async function remove() {
    if (!value.id || !confirm(`Ištrinti ${value.name}? Išgertų vaistų istorija liks.`)) return;
    await deleteMed(value.id);
    onDone();
  }

  return (
    <div className="space-y-4">
      <input className={inputClass} placeholder="Pavadinimas, pvz. Ibuprofenas" value={value.name} onChange={(e) => set({ name: e.target.value })} />
      <input className={inputClass} placeholder="Stiprumas, pvz. 400 mg (nebūtina)" value={value.strength} onChange={(e) => set({ strength: e.target.value })} />
      <Row label="Dabar turiu">
        <Stepper value={value.count} onChange={(count) => set({ count })} step={0.5} suffix=" vnt." />
      </Row>
      <Row label="Pakuotėje">
        <Stepper value={value.packSize} onChange={(packSize) => set({ packSize })} min={1} suffix=" vnt." />
      </Row>
      <Row label="Priminti, kai liks">
        <Stepper value={value.lowLimit} onChange={(lowLimit) => set({ lowLimit })} suffix=" vnt." />
      </Row>
      <Button onClick={save} disabled={!value.name.trim()} className="w-full">
        Išsaugoti
      </Button>
      {value.id && (
        <Button variant="danger" onClick={remove} className="w-full">
          Ištrinti vaistą
        </Button>
      )}
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span>{label}</span>
      {children}
    </div>
  );
}
