"use client";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/Dialog";
import { Textarea } from "@/components/ui/Field";
import { FormPanel } from "@/components/ui/FormPanel";
import { EmptyState, ListCard, PageHeader, Tag } from "@/components/ui/Page";
import { RowActions } from "@/components/ui/RowActions";
import { useToast } from "@/components/ui/Toast";
import { useAccess } from "@/lib/access";
import { useCollection } from "@/lib/use-collection";

interface Annonce { id: string; text: string; date: string; active: boolean; }

/** Champs attendus par l'API lors d'une modification. */
const pick = ({ id, text, date, active }: Annonce) => ({ id, text, date, active });

export default function AnnoncesPage() {
  const { canWrite } = useAccess();
  const toast = useToast();
  const { items, loadError, busy, reload, save, remove } = useCollection<Annonce>("annonces");
  const [editing, setEditing] = useState<Annonce | "new" | null>(null);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState<Annonce | null>(null);

  function openForm(target: Annonce | "new") {
    setEditing(target);
    setText(target === "new" ? "" : target.text);
    setError("");
  }

  async function submit() {
    if (!editing || !text.trim()) return setError("Écrivez le texte de l'annonce.");
    const failure = editing === "new"
      ? await save("POST", { text: text.trim(), date: new Date().toLocaleDateString("fr-FR"), active: true }, "Annonce publiée")
      : await save("PUT", { ...pick(editing), text: text.trim() }, "Annonce mise à jour");
    if (failure) setError(failure);
    else setEditing(null);
  }

  async function toggleActive(annonce: Annonce) {
    const failure = await save("PUT", { ...pick(annonce), active: !annonce.active }, annonce.active ? "Annonce masquée du site" : "Annonce remise en ligne");
    if (failure) toast(failure, "error");
  }

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Annonces"
        description="Affichées sur la page d'accueil du site, dans « À la une »."
        action={canWrite ? <Button icon="add" onClick={() => openForm("new")}>Nouvelle annonce</Button> : null}
      />
      <ListCard items={items} error={loadError} onRetry={() => void reload()} empty={
        <EmptyState icon="announce" title="Aucune annonce pour le moment" action={canWrite ? <Button icon="add" onClick={() => openForm("new")}>Écrire la première</Button> : null}>
          Une annonce informe les visiteurs dès leur arrivée sur le site.
        </EmptyState>
      }>
        {(list) => list.map((a) => (
          <li key={a.id} className="flex flex-col gap-3 px-6 py-5 sm:px-7 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
            <div className="min-w-0">
              <p className={`max-w-[65ch] whitespace-pre-line break-words text-base leading-relaxed ${a.active ? "" : "text-[var(--text-secondary)]"}`}>{a.text}</p>
              <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[var(--text-muted)]">{a.date}<Tag tone={a.active ? "success" : "neutral"}>{a.active ? "En ligne" : "Masquée"}</Tag></p>
            </div>
            <RowActions subject={a.text.slice(0, 60)} onEdit={() => openForm(a)} onDelete={() => setDeleting(a)} className="max-sm:[&_svg]:hidden">
              <Button variant="ghost" size="sm" icon={a.active ? "hide" : "show"} disabled={busy} onClick={() => void toggleActive(a)}>{a.active ? "Masquer" : "Afficher"}</Button>
            </RowActions>
          </li>
        ))}
      </ListCard>

      <FormPanel open={editing !== null} title={editing === "new" ? "Nouvelle annonce" : "Modifier l'annonce"} submitLabel={editing === "new" ? "Publier" : "Enregistrer"} busy={busy} error={error} onSubmit={() => void submit()} onClose={() => setEditing(null)}>
        <Textarea label="Texte de l'annonce" hint="Une ou deux phrases suffisent : quoi, quand, où." value={text} onChange={(e) => setText(e.target.value)} rows={6} maxLength={5000} required />
      </FormPanel>

      <ConfirmDialog open={deleting !== null} title="Supprimer cette annonce ?" busy={busy} onClose={() => setDeleting(null)} onConfirm={async () => { if (deleting) await remove({ id: deleting.id }, "Annonce supprimée"); setDeleting(null); }}>
        <p>Elle disparaîtra du site et ne pourra pas être récupérée. Pour la retirer sans la perdre, choisissez plutôt « Masquer ».</p>
        <p className="mt-3 line-clamp-3 rounded-2xl bg-[var(--bg-body)] px-4 py-3 text-[var(--text-primary)]">{deleting?.text}</p>
      </ConfirmDialog>
    </div>
  );
}
