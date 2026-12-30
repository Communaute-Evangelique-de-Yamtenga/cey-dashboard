"use client";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/Dialog";
import { Icon } from "@/components/ui/Icon";
import { Card, EmptyState, ListCard, PageHeader, Tag } from "@/components/ui/Page";
import { useToast } from "@/components/ui/Toast";
import { useAccess } from "@/lib/access";
import { sendAdmin, useCollection } from "@/lib/use-collection";

interface Message { id: string; nom: string; contact: string; message: string; lu: boolean; created_at: string; }

const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
const isPhone = (value: string) => /^[\d\s+\-().]{6,}$/.test(value);
/** Envoyé par le formulaire de la page « Bâtissons le nouveau temple ». */
const isDonation = (value: string) => value.startsWith("Soutien au nouveau temple");
const longDate = (value: string) => new Date(value).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });

export default function MessagesPage() {
  const { canWrite, canDeleteContent } = useAccess();
  const toast = useToast();
  const { items, loadError, busy, reload, remove } = useCollection<Message>("messages-contact");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Message | null>(null);

  const selected = items?.find((m) => m.id === selectedId) ?? null;
  const unread = items?.filter((m) => !m.lu).length ?? 0;

  async function markRead(message: Message, lu: boolean) {
    const error = await sendAdmin("messages-contact", "PUT", { id: message.id, lu });
    if (error) return toast(error, "error");
    await reload();
    // Met à jour le compteur du menu et de la cloche.
    window.dispatchEvent(new CustomEvent("message-read", { detail: { lu } }));
  }

  async function copyNumber(number: string) {
    try {
      await navigator.clipboard.writeText(number);
      toast("Numéro copié");
    } catch {
      toast("La copie n'a pas marché. Recopiez le numéro à la main.", "error");
    }
  }

  return (
    <div className="animate-fade-in">
      <PageHeader title="Messages" description={unread > 0 ? `${unread} message${unread > 1 ? "s" : ""} non lu${unread > 1 ? "s" : ""}.` : "Les messages et promesses de don envoyés depuis le site."} />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]">
        <div className={selected ? "max-lg:hidden" : ""}>
          <ListCard items={items} error={loadError} onRetry={() => void reload()} empty={<EmptyState icon="mail" title="Aucun message">Les messages envoyés depuis le site arriveront ici.</EmptyState>}>
            {(list) => list.map((m) => (
              <li key={m.id}>
                <button
                  type="button"
                  aria-current={m.id === selectedId || undefined}
                  onClick={() => { setSelectedId(m.id); if (canWrite && !m.lu) void markRead(m, true); }}
                  className={`block w-full px-6 py-4 text-left transition-colors ${m.id === selectedId ? "bg-[var(--bg-surface-hover)]" : "hover:bg-[var(--bg-body)]"}`}
                >
                  <span className="flex items-center gap-3">
                    {!m.lu ? <span className="size-2.5 flex-none rounded-full bg-[var(--brand)]"><span className="sr-only">Non lu</span></span> : null}
                    <span className={`min-w-0 flex-1 truncate text-base ${m.lu ? "font-medium text-[var(--text-secondary)]" : "font-semibold"}`}>{m.nom}</span>
                    <span className="flex-none text-sm text-[var(--text-muted)]">{new Date(m.created_at).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}</span>
                  </span>
                  <span className="mt-1 line-clamp-1 text-[15px] text-[var(--text-secondary)]">{m.message}</span>
                  {isDonation(m.message) ? <span className="mt-2 block"><Tag tone="brand">Soutien au temple</Tag></span> : null}
                </button>
              </li>
            ))}
          </ListCard>
        </div>

        {selected ? (
          <Card className="p-6 sm:p-8 lg:sticky lg:top-28">
            <Button variant="ghost" size="sm" icon="back" className="-ml-2.5 mb-4 lg:hidden" onClick={() => setSelectedId(null)}>Tous les messages</Button>
            <h2 className="break-words font-display text-[28px] font-semibold leading-tight">{selected.nom}</h2>
            <p className="mt-1 break-words text-base text-[var(--accent-purple)]">{selected.contact}</p>
            <p className="mt-1 text-sm text-[var(--text-muted)]">{longDate(selected.created_at)}</p>
            <p className="mt-6 whitespace-pre-wrap break-words border-t border-[var(--border-subtle)] pt-6 text-base leading-relaxed">{selected.message}</p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              {isEmail(selected.contact) ? <Button icon="mail" onClick={() => { window.location.href = `mailto:${selected.contact}`; }}>Répondre par e-mail</Button> : null}
              {isPhone(selected.contact) ? (
                <>
                  <Button icon="phone" onClick={() => { window.location.href = `tel:${selected.contact.replace(/[^\d+]/g, "")}`; }}>Appeler</Button>
                  <Button variant="secondary" onClick={() => void copyNumber(selected.contact)}>Copier le numéro</Button>
                </>
              ) : null}
            </div>
            <div className="-ml-2.5 mt-3 flex flex-wrap sm:-ml-3.5">
              {canWrite ? <Button variant="ghost" size="sm" onClick={() => void markRead(selected, !selected.lu)}>{selected.lu ? "Marquer non lu" : "Marquer lu"}</Button> : null}
              {canDeleteContent ? <Button variant="dangerGhost" size="sm" icon="trash" onClick={() => setDeleting(selected)}>Supprimer</Button> : null}
            </div>
          </Card>
        ) : items && items.length > 0 ? (
          <Card className="hidden min-h-[320px] flex-col items-center justify-center text-[var(--text-secondary)] lg:flex">
            <Icon name="mail" size={34} className="text-[var(--brand)]" />
            <p className="mt-4 text-base">Choisissez un message pour le lire.</p>
          </Card>
        ) : null}
      </div>

      <ConfirmDialog open={deleting !== null} title="Supprimer ce message ?" busy={busy} onClose={() => setDeleting(null)} onConfirm={async () => { if (deleting) await remove({ id: deleting.id }, "Message supprimé"); setDeleting(null); }}>
        <p>Le message de {deleting?.nom} et ses coordonnées seront perdus définitivement.</p>
      </ConfirmDialog>
    </div>
  );
}
