"use client";
import { useEffect, useState } from "react";
import { adminFetch } from "@/lib/api";
import { useAccess } from "@/lib/access";
import { scrollToEditForm } from "@/lib/scroll-to-form";

const API = process.env.NEXT_PUBLIC_CEY_WEBSITE_URL ?? "http://localhost:3000";

interface Annonce { id: string; text: string; date: string; active: boolean; }

export default function AnnoncesPage() {
  const { canWrite, canDeleteContent } = useAccess();
  const [annonces, setAnnonces] = useState<Annonce[]>([]);
  const [text, setText] = useState("");
  const [editing, setEditing] = useState<Annonce | null>(null);
  const [loading, setLoading] = useState(false);

  async function load() {
    const res = await adminFetch(`${API}/api/admin/annonces`);
    setAnnonces(await res.json());
  }

  useEffect(() => {
    void (async () => { await load(); })();
  }, []);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    setLoading(true);
    await adminFetch(`${API}/api/admin/annonces`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, date: new Date().toLocaleDateString("fr-FR"), active: true }),
    });
    setText("");
    await load();
    setLoading(false);
  }

  async function handleEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing || !text.trim()) return;
    setLoading(true);
    await adminFetch(`${API}/api/admin/annonces`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: editing.id,
        text: text.trim(),
        date: editing.date,
        active: editing.active,
      }),
    });
    setEditing(null);
    setText("");
    await load();
    setLoading(false);
  }

  function startEditing(annonce: Annonce) {
    setEditing(annonce);
    setText(annonce.text);
    scrollToEditForm("annonce-edit-form");
  }

  function cancelEditing() {
    setEditing(null);
    setText("");
  }

  async function handleDelete(id: string) {
    await adminFetch(`${API}/api/admin/annonces`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    await load();
  }

  return (
    <div className="animate-fade-in">
      <h1 className="page-title">Annonces</h1>
      {canWrite && <div id="annonce-edit-form" className="content-card mb-6 scroll-mt-6">
        <h2 className="font-semibold text-[var(--text-primary)] mb-3">
          {editing ? "Modifier l'annonce" : "Nouvelle annonce"}
        </h2>
        <form onSubmit={editing ? handleEdit : handleAdd} className="flex gap-3">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Texte de l'annonce..."
            rows={2}
            className="flex-1 bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[var(--accent-purple)] resize-none transition-colors"
          />
          <button type="submit" disabled={loading} className="bg-[var(--accent-purple)] text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-[var(--accent-hover)] transition-colors disabled:opacity-50 self-end">
            {editing ? "Enregistrer" : "Publier"}
          </button>
          {editing && <button type="button" onClick={cancelEditing} className="text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] self-end px-2">Annuler</button>}
        </form>
      </div>}
      <div className="content-card !p-0 divide-y divide-[var(--border-subtle)] overflow-hidden">
        {annonces.length === 0 && <p className="text-sm text-[var(--text-muted)] p-5">Aucune annonce pour le moment.</p>}
        {annonces.map((a) => (
          <div key={a.id} className="flex items-start justify-between p-4 gap-4 hover:bg-[var(--bg-surface-hover)] transition-colors">
            <div>
              <p className="text-sm text-[var(--text-primary)]">{a.text}</p>
              <p className="text-xs text-[var(--text-secondary)] mt-1">{a.date}</p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              {canWrite && <button onClick={() => startEditing(a)} className="text-xs text-[var(--accent-purple)] hover:text-[var(--accent-hover)] transition-colors">Modifier</button>}
              {canDeleteContent && <button onClick={() => handleDelete(a.id)} className="text-xs text-[#f87171] hover:text-[#fca5a5] transition-colors">Supprimer</button>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
