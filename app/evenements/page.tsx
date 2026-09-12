"use client";
import { useEffect, useState } from "react";
import { adminFetch } from "@/lib/api";
import { useAccess } from "@/lib/access";
import { scrollToEditForm } from "@/lib/scroll-to-form";

const API = process.env.NEXT_PUBLIC_CEY_WEBSITE_URL ?? "http://localhost:3000";

interface Evenement { id: string; title: string; description: string; date: string; tag: string; tag_accent: string; }
const empty = { title: "", description: "", date: "", tag: "", tag_accent: "blue" };

export default function EvenementsPage() {
  const { canWrite, canDeleteContent } = useAccess();
  const [items, setItems] = useState<Evenement[]>([]);
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function load() {
    const res = await adminFetch(`${API}/api/admin/evenements`);
    setItems(await res.json());
  }

  useEffect(() => {
    void (async () => { await load(); })();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    if (editing) {
      await adminFetch(`${API}/api/admin/evenements`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: editing, ...form }) });
      setEditing(null);
    } else {
      await adminFetch(`${API}/api/admin/evenements`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    }
    setForm(empty);
    await load();
    setLoading(false);
  }

  async function handleDelete(id: string) {
    await adminFetch(`${API}/api/admin/evenements`, { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    await load();
  }

  function startEdit(item: Evenement) {
    setEditing(item.id);
    setForm({ title: item.title, description: item.description, date: item.date, tag: item.tag, tag_accent: item.tag_accent });
    scrollToEditForm("evenement-edit-form");
  }

  return (
    <div className="animate-fade-in">
      <h1 className="page-title">Événements</h1>
      {canWrite && <div id="evenement-edit-form" className="content-card mb-6 scroll-mt-6">
        <h2 className="font-semibold text-[var(--text-primary)] mb-3">{editing ? "Modifier l'événement" : "Nouvel événement"}</h2>
        <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-3">
          <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Titre" required className="bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[var(--accent-purple)] col-span-2 transition-colors" />
          <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Description" className="bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[var(--accent-purple)] col-span-2 transition-colors" />
          <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required className="bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[var(--accent-purple)] transition-colors" />
          <input value={form.tag} onChange={(e) => setForm({ ...form, tag: e.target.value })} placeholder="Tag (ex: Évangélisation)" className="bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[var(--accent-purple)] transition-colors" />
          <select value={form.tag_accent} onChange={(e) => setForm({ ...form, tag_accent: e.target.value })} className="bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[var(--accent-purple)] transition-colors">
            <option value="blue">Bleu</option>
            <option value="red">Rouge</option>
            <option value="navy">Navy</option>
          </select>
          <div className="flex gap-2 col-span-2">
            <button type="submit" disabled={loading} className="bg-[var(--accent-purple)] text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-[var(--accent-hover)] transition-colors disabled:opacity-50">{editing ? "Mettre à jour" : "Ajouter"}</button>
            {editing && <button type="button" onClick={() => { setEditing(null); setForm(empty); }} className="px-4 py-2 rounded-lg text-sm border border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-colors">Annuler</button>}
          </div>
        </form>
      </div>}
      <div className="content-card !p-0 divide-y divide-[var(--border-subtle)] overflow-hidden">
        {items.length === 0 && <p className="text-sm text-[var(--text-muted)] p-5">Aucun événement.</p>}
        {items.map((item) => (
          <div key={item.id} className="flex items-center justify-between p-4 hover:bg-[var(--bg-surface-hover)] transition-colors">
            <div>
              <p className="text-sm font-medium text-[var(--text-primary)]">{item.title}</p>
              <p className="text-xs text-[var(--text-secondary)]">{item.date} · {item.tag}</p>
            </div>
            <div className="flex gap-2">
              {canWrite && <button onClick={() => startEdit(item)} className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors">Modifier</button>}
              {canDeleteContent && <button onClick={() => handleDelete(item.id)} className="text-xs text-[#f87171] hover:text-[#fca5a5] transition-colors">Supprimer</button>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
