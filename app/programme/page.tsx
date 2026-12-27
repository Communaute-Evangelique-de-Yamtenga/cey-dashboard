"use client";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/Dialog";
import { Input } from "@/components/ui/Field";
import { FormPanel } from "@/components/ui/FormPanel";
import { EmptyState, ListCard, PageHeader } from "@/components/ui/Page";
import { RowActions } from "@/components/ui/RowActions";
import { useAccess } from "@/lib/access";
import { useCollection } from "@/lib/use-collection";

interface ProgramItem { id: string; day: string; title: string; hours: string; ordre: number; }

const EMPTY = { day: "", title: "", hours: "", ordre: 1 };
const DAYS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche", "1er dimanche du mois", "Dernier vendredi du mois"];

export default function ProgrammePage() {
  const { canWrite } = useAccess();
  const { items, loadError, busy, reload, save, remove } = useCollection<ProgramItem>("programme");
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState<ProgramItem | null>(null);

  function openForm(item?: ProgramItem) {
    setEditing(item?.id ?? "new");
    setForm(item
      ? { day: item.day, title: item.title, hours: item.hours, ordre: Math.max(1, item.ordre) }
      : { ...EMPTY, ordre: Math.max(0, ...(items ?? []).map((i) => i.ordre)) + 1 });
    setError("");
  }

  async function submit() {
    const failure = editing === "new"
      ? await save("POST", form, "Créneau ajouté")
      : await save("PUT", { id: editing, ...form }, "Créneau mis à jour");
    if (failure) setError(failure);
    else setEditing(null);
  }

  return (
    <div className="animate-fade-in">
      <PageHeader title="Programme" description="Les rendez-vous de chaque semaine. Pendant l'un d'eux, le site affiche « En cours » automatiquement." action={canWrite ? <Button icon="add" onClick={() => openForm()}>Nouveau créneau</Button> : null} />

      <ListCard items={items} error={loadError} onRetry={() => void reload()} empty={<EmptyState icon="clock" title="Aucun créneau">Ajoutez les cultes et les rencontres de la semaine.</EmptyState>}>
        {(list) => list.map((item) => (
          <li key={item.id} className="flex flex-col gap-2 px-6 py-5 sm:px-7 lg:flex-row lg:items-center lg:gap-8">
            <p className="flex-none font-display text-xl font-bold text-[var(--brand)] lg:w-44">{item.day}</p>
            <div className="min-w-0 flex-1">
              <p className="break-words text-base font-semibold">{item.title}</p>
              <p className="mt-0.5 text-[15px] text-[var(--text-secondary)]">{item.hours}</p>
            </div>
            <RowActions subject={`${item.day}, ${item.title}`} onEdit={() => openForm(item)} onDelete={() => setDeleting(item)} />
          </li>
        ))}
      </ListCard>

      <FormPanel open={editing !== null} title={editing === "new" ? "Nouveau créneau" : "Modifier le créneau"} submitLabel={editing === "new" ? "Ajouter" : "Enregistrer"} busy={busy} error={error} onSubmit={() => void submit()} onClose={() => setEditing(null)}>
        <Input label="Jour" list="jours" hint="Écrivez le jour en toutes lettres : le site s'en sert pour savoir quand afficher « En cours »." value={form.day} onChange={(e) => setForm({ ...form, day: e.target.value })} required maxLength={100} />
        <datalist id="jours">{DAYS.map((day) => <option key={day} value={day} />)}</datalist>
        <Input label="Titre" placeholder="Ex : Étude biblique" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required maxLength={300} />
        <Input label="Horaires" placeholder="Ex : 19h00 – 20h30" hint="Avec l'heure de fin, le site sait quand le rendez-vous se termine." value={form.hours} onChange={(e) => setForm({ ...form, hours: e.target.value })} required maxLength={200} />
        <Input label="Position dans la liste" type="number" min={1} max={1000} hint="1 = en premier sur le site" value={form.ordre} onChange={(e) => setForm({ ...form, ordre: Math.max(1, Math.trunc(Number(e.target.value)) || 1) })} />
      </FormPanel>

      <ConfirmDialog open={deleting !== null} title="Supprimer ce créneau ?" busy={busy} onClose={() => setDeleting(null)} onConfirm={async () => { if (deleting) await remove({ id: deleting.id }, "Créneau supprimé"); setDeleting(null); }}>
        <p>« {deleting?.title} » ({deleting?.day}, {deleting?.hours}) disparaîtra du programme affiché sur le site.</p>
      </ConfirmDialog>
    </div>
  );
}
