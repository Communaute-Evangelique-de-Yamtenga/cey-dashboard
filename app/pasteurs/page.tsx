"use client";
import { useState } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/Dialog";
import { Input, Textarea } from "@/components/ui/Field";
import { FormPanel } from "@/components/ui/FormPanel";
import { ImageField } from "@/components/ui/ImagePicker";
import { Icon } from "@/components/ui/Icon";
import { EmptyState, ListCard, PageHeader } from "@/components/ui/Page";
import { RowActions } from "@/components/ui/RowActions";
import { useAccess } from "@/lib/access";
import { useCollection } from "@/lib/use-collection";

interface Pasteur { id: string; name: string; role: string; description: string | null; photo: string | null; }

const EMPTY = { name: "", role: "", description: "", photo: "" };

export default function PasteursPage() {
  const { canWrite } = useAccess();
  const { items, loadError, busy, reload, save, remove } = useCollection<Pasteur>("pasteurs");
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState<Pasteur | null>(null);

  function openForm(item?: Pasteur) {
    setEditing(item?.id ?? "new");
    setForm(item ? { name: item.name, role: item.role, description: item.description ?? "", photo: item.photo ?? "" } : EMPTY);
    setError("");
  }

  async function submit() {
    const failure = editing === "new"
      ? await save("POST", form, "Pasteur ajouté")
      : await save("PUT", { id: editing, ...form }, "Fiche mise à jour");
    if (failure) setError(failure);
    else setEditing(null);
  }

  return (
    <div className="animate-fade-in">
      <PageHeader title="Pasteurs" description="L'équipe pastorale, présentée sur l'accueil et la page Pasteurs." action={canWrite ? <Button icon="add" onClick={() => openForm()}>Ajouter un pasteur</Button> : null} />

      <ListCard items={items} error={loadError} onRetry={() => void reload()} empty={<EmptyState icon="pastors" title="Aucun pasteur">Ajoutez les membres de l&apos;équipe pastorale.</EmptyState>}>
        {(list) => list.map((p) => (
          <li key={p.id} className="flex gap-5 px-6 py-5 sm:px-7">
            <div className="flex size-20 flex-none items-center justify-center overflow-hidden rounded-full bg-[var(--bg-surface-hover)] text-[var(--text-muted)]">
              {p.photo ? <Image src={p.photo} alt="" width={160} height={160} className="h-full w-full object-cover" /> : <Icon name="user" size={30} />}
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-2 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
              <div className="min-w-0">
                <p className="break-words font-display text-xl font-semibold">{p.name}</p>
                <p className="text-[15px] font-medium text-[var(--brand)]">{p.role}</p>
                {p.description ? <p className="mt-1 line-clamp-2 max-w-[65ch] text-[15px] text-[var(--text-secondary)]">{p.description}</p> : null}
              </div>
              <RowActions subject={p.name} onEdit={() => openForm(p)} onDelete={() => setDeleting(p)} className="max-sm:[&_svg]:hidden" />
            </div>
          </li>
        ))}
      </ListCard>

      <FormPanel open={editing !== null} title={editing === "new" ? "Ajouter un pasteur" : "Modifier la fiche"} submitLabel={editing === "new" ? "Ajouter" : "Enregistrer"} busy={busy || uploading} error={error} onSubmit={() => void submit()} onClose={() => setEditing(null)}>
        <Input label="Nom complet" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required maxLength={200} />
        <Input label="Rôle" placeholder="Ex : Pasteur principal" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} required maxLength={200} />
        <Textarea label="Présentation" hint="Affichée sous le nom, sur la page Pasteurs." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={4} maxLength={5000} />
        <ImageField round label="Photo" folder="cey/pasteurs" value={form.photo} onChange={(photo) => setForm((f) => ({ ...f, photo }))} onBusy={setUploading} />
      </FormPanel>

      <ConfirmDialog open={deleting !== null} title="Supprimer cette fiche ?" busy={busy} onClose={() => setDeleting(null)} onConfirm={async () => { if (deleting) await remove({ id: deleting.id }, "Fiche supprimée"); setDeleting(null); }}>
        <p>La fiche de {deleting?.name} disparaîtra du site et ne pourra pas être récupérée.</p>
      </ConfirmDialog>
    </div>
  );
}
