"use client";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/Dialog";
import { Input, Select, Textarea } from "@/components/ui/Field";
import { FormPanel } from "@/components/ui/FormPanel";
import { DateTile, EmptyState, ListCard, PageHeader } from "@/components/ui/Page";
import { RowActions } from "@/components/ui/RowActions";
import { useAccess } from "@/lib/access";
import { useCollection } from "@/lib/use-collection";

interface Evenement { id: string; title: string; description: string | null; date: string; tag: string | null; tag_accent: string | null; }

const EMPTY = { title: "", description: "", date: "", tag: "", tag_accent: "blue" };
const ACCENTS: Record<string, string> = { blue: "#2e3192", red: "#b4322a", navy: "#11143d" };

export default function EvenementsPage() {
  const { canWrite } = useAccess();
  const { items, loadError, busy, reload, save, remove } = useCollection<Evenement>("evenements");
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState<Evenement | null>(null);

  // Ouagadougou est à l'heure UTC.
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = items?.filter((e) => e.date >= today) ?? null;
  const past = items?.filter((e) => e.date < today).reverse() ?? [];

  function openForm(item?: Evenement) {
    setEditing(item?.id ?? "new");
    setForm(item ? { title: item.title, description: item.description ?? "", date: item.date, tag: item.tag ?? "", tag_accent: item.tag_accent ?? "blue" } : EMPTY);
    setError("");
  }

  async function submit() {
    const failure = editing === "new"
      ? await save("POST", form, "Événement ajouté")
      : await save("PUT", { id: editing, ...form }, "Événement mis à jour");
    if (failure) setError(failure);
    else setEditing(null);
  }

  const set = (key: keyof typeof EMPTY) => (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value });

  const row = (item: Evenement, isPast: boolean) => (
    <li key={item.id} className="flex gap-5 px-6 py-5 sm:px-7">
      <DateTile date={item.date} muted={isPast} />
      <div className="flex min-w-0 flex-1 flex-col gap-2 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
        <div className="min-w-0">
          <p className="break-words text-base font-semibold">{item.title}</p>
          {item.description ? <p className="mt-0.5 line-clamp-2 max-w-[65ch] text-[15px] text-[var(--text-secondary)]">{item.description}</p> : null}
          {item.tag ? <p className="mt-1.5 flex items-center gap-2 text-sm text-[var(--text-muted)]"><span className="size-2.5 rounded-full" style={{ backgroundColor: ACCENTS[item.tag_accent ?? "blue"] }} />{item.tag}</p> : null}
        </div>
        <RowActions subject={item.title} onEdit={() => openForm(item)} onDelete={() => setDeleting(item)} />
      </div>
    </li>
  );

  return (
    <div className="animate-fade-in">
      <PageHeader title="Événements" description="Les rendez-vous datés, affichés sur l'accueil et la page Événements." action={canWrite ? <Button icon="add" onClick={() => openForm()}>Nouvel événement</Button> : null} />

      <h2 className="mb-4 font-display text-2xl font-semibold">À venir</h2>
      <ListCard items={upcoming} error={loadError} onRetry={() => void reload()} empty={<EmptyState icon="calendar" title="Aucun événement à venir">Ajoutez le prochain rendez-vous pour qu&apos;il apparaisse sur le site.</EmptyState>}>
        {(list) => list.map((item) => row(item, false))}
      </ListCard>

      {past.length > 0 ? (
        <>
          <h2 className="mb-4 mt-10 font-display text-2xl font-semibold">Passés</h2>
          <ListCard items={past} error="" onRetry={() => void reload()} empty={null}>{(list) => list.map((item) => row(item, true))}</ListCard>
        </>
      ) : null}

      <FormPanel open={editing !== null} title={editing === "new" ? "Nouvel événement" : "Modifier l'événement"} submitLabel={editing === "new" ? "Ajouter" : "Enregistrer"} busy={busy} error={error} onSubmit={() => void submit()} onClose={() => setEditing(null)}>
        <Input label="Titre" value={form.title} onChange={set("title")} required maxLength={300} />
        <Input label="Date" type="date" value={form.date} onChange={set("date")} required />
        <Textarea label="Description" hint="Le lieu et l'heure, par exemple : Temple principal · 10h00" value={form.description} onChange={set("description")} rows={3} maxLength={5000} />
        <Input label="Catégorie" hint="Ex : Évangélisation, Mariage, Jeunesse" value={form.tag} onChange={set("tag")} maxLength={100} />
        <Select label="Couleur de la catégorie" value={form.tag_accent} onChange={set("tag_accent")}>
          <option value="blue">Bleu</option>
          <option value="red">Rouge</option>
          <option value="navy">Bleu nuit</option>
        </Select>
      </FormPanel>

      <ConfirmDialog open={deleting !== null} title="Supprimer cet événement ?" busy={busy} onClose={() => setDeleting(null)} onConfirm={async () => { if (deleting) await remove({ id: deleting.id }, "Événement supprimé"); setDeleting(null); }}>
        <p>« {deleting?.title} » disparaîtra du site et ne pourra pas être récupéré.</p>
      </ConfirmDialog>
    </div>
  );
}
