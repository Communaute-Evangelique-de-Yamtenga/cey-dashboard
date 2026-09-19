"use client";
import { useEffect, useState } from "react";
import { adminFetch } from "@/lib/api";
import { useAccess } from "@/lib/access";

interface Message {
  id: string;
  nom: string;
  contact: string;
  message: string;
  lu: boolean;
  created_at: string;
}

export default function MessagesPage() {
  const { canWrite, canDeleteContent } = useAccess();
  const [messages, setMessages] = useState<Message[]>([]);
  const [selected, setSelected] = useState<Message | null>(null);

  async function load() {
    try {
      const res = await adminFetch("/api/admin/messages-contact");
      const data = await res.json();
      setMessages(Array.isArray(data) ? data : []);
    } catch {
      setMessages([]);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleMarkLu(id: string, lu: boolean) {
    await adminFetch("/api/admin/messages-contact", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, lu }),
    });
    await load();
    if (selected?.id === id) setSelected((s) => (s ? { ...s, lu } : null));
    window.dispatchEvent(new CustomEvent("message-read", { detail: { lu } }));
  }

  async function handleDelete(id: string) {
    await adminFetch("/api/admin/messages-contact", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    setSelected(null);
    await load();
  }

  const nonLus = messages.filter((m) => !m.lu).length;

  return (
    <div className="animate-fade-in">
      <div className="flex items-center gap-3 mb-6">
        <h1 className="page-title !mb-0">Messages de contact</h1>
        {nonLus > 0 && (
          <span className="bg-[#f87171] text-white text-xs font-bold px-2 py-0.5 rounded-full shadow-[0_0_10px_rgba(248,113,113,0.3)]">
            {nonLus} non lu{nonLus > 1 ? "s" : ""}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.5fr] gap-4">
        {/* Liste */}
        <div className="content-card !p-0 divide-y divide-[var(--border-subtle)] overflow-hidden">
          {messages.length === 0 && <p className="text-sm text-[var(--text-muted)] p-5">Aucun message.</p>}
          {messages.map((m) => (
            <div
              key={m.id}
              onClick={() => {
                setSelected(m);
                if (canWrite && !m.lu) handleMarkLu(m.id, true);
              }}
              className={`p-4 cursor-pointer hover:bg-[var(--bg-surface-hover)] transition-colors ${
                selected?.id === m.id ? "bg-[var(--bg-surface-hover)] border-l-2 border-l-[var(--accent-purple)]" : "border-l-2 border-l-transparent"
              }`}
            >
              <div className="flex items-center justify-between">
                <p className={`text-sm ${m.lu ? "text-[var(--text-secondary)]" : "font-bold text-[var(--text-primary)]"}`}>{m.nom}</p>
                {!m.lu && <span className="w-2 h-2 rounded-full bg-[var(--accent-purple)] shrink-0" />}
              </div>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">{m.contact}</p>
              <p className="text-xs text-[var(--text-muted)] mt-1 truncate">{m.message}</p>
              <p className="text-xs text-[var(--text-muted)] opacity-50 mt-1">
                {new Date(m.created_at).toLocaleDateString("fr-FR", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </p>
            </div>
          ))}
        </div>

        {/* Détail */}
        {selected ? (
          <div className="content-card">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h2 className="font-semibold text-[var(--text-primary)]">{selected.nom}</h2>
                <p className="text-sm text-[var(--text-secondary)]">{selected.contact}</p>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  {new Date(selected.created_at).toLocaleDateString("fr-FR", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              </div>
              <div className="flex gap-2">
                {canWrite && (
                <button
                  onClick={() => handleMarkLu(selected.id, !selected.lu)}
                  className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                >
                  {selected.lu ? "Marquer non lu" : "Marquer lu"}
                </button>
                )}
                {canDeleteContent && (
                <button
                  onClick={() => handleDelete(selected.id)}
                  className="text-xs text-[#f87171] hover:text-[#fca5a5] transition-colors"
                >
                  Supprimer
                </button>
                )}
              </div>
            </div>
            <div className="bg-[var(--bg-input)] rounded-lg p-4 border border-[var(--border-subtle)]">
              <p className="text-sm text-[var(--text-primary)] whitespace-pre-wrap leading-relaxed">{selected.message}</p>
            </div>
            <div className="mt-4 flex gap-2">
              {/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(selected.contact) && (
                <button
                  onClick={() => {
                    window.location.href = `mailto:${selected.contact}`;
                  }}
                  className="bg-[var(--accent-purple)] text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-[var(--accent-hover)] transition-colors"
                >
                  Répondre par email
                </button>
              )}
              {/^[\d\s+\-().]{6,}$/.test(selected.contact) && (
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(selected.contact);
                    alert(`Numéro copié : ${selected.contact}`);
                  }}
                  className="bg-[var(--accent-green)] text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-[#16a34a] transition-colors"
                >
                  Copier le numéro
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="content-card flex items-center justify-center text-sm text-[var(--text-muted)] min-h-[300px]">
            Sélectionnez un message pour le lire
          </div>
        )}
      </div>
    </div>
  );
}
