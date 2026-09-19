"use client";
import { useEffect, useState } from "react";
import { adminFetch } from "@/lib/api";
import { useAccess } from "@/lib/access";
import { scrollToEditForm } from "@/lib/scroll-to-form";

const API = process.env.NEXT_PUBLIC_CEY_WEBSITE_URL ?? "http://localhost:3000";

interface ProgramItem { id: string; day: string; title: string; hours: string; ordre: number; }
const empty = { day: "", title: "", hours: "", ordre: 1 };

export default function ProgrammePage() {
  const { canWrite, canDeleteContent } = useAccess();
  const [items, setItems] = useState<ProgramItem[]>([]);
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function load() {
    const res = await adminFetch(`${API}/api/admin/programme`);
    setItems(await res.json());
  }

  useEffect(() => {
    void (async () => { await load(); })();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    if (editing) {
      await adminFetch(`${API}/api/admin/programme`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: editing, ...form }) });
      setEditing(null);
    } else {
      await adminFetch(`${API}/api/admin/programme`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    }
    setForm(empty);
    await load();
    setLoading(false);
  }

  async function handleDelete(id: string) {
    await adminFetch(`${API}/api/admin/programme`, { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    await load();
  }

  function startEdit(item: ProgramItem) {
    setEditing(item.id);
    setForm({ day: item.day, title: item.title, hours: item.hours, ordre: item.ordre });
    scrollToEditForm("programme-edit-form");
  }

  return (
    <div className="animate-fade-in">
      <h1 className="page-title mb-6">Programme hebdomadaire</h1>
      {canWrite && <div id="programme-edit-form" className="content-card mb-6 scroll-mt-6">
        <h2 className="font-semibold text-[var(--text-primary)] mb-3">{editing ? "Modifier" : "Ajouter un créneau"}</h2>
        <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-3">
          <input value={form.day} onChange={(e) => setForm({ ...form, day: e.target.value })} placeholder="Jour (ex: MARDI)" required className="bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[var(--accent-purple)] transition-colors" />
          <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Titre (ex: Étude Biblique)" required className="bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[var(--accent-purple)] transition-colors" />
          <input value={form.hours} onChange={(e) => setForm({ ...form, hours: e.target.value })} placeholder="Horaires (ex: 19h00 – 20h30)" required className="bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[var(--accent-purple)] transition-colors" />
          <div>
            <input type="number" value={form.ordre} min={1} onChange={(e) => setForm({ ...form, ordre: Math.max(1, Number(e.target.value)) })} placeholder="Ordre d&apos;affichage" className="w-full bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[var(--accent-purple)] transition-colors" />
            <p className="text-xs text-[var(--text-secondary)] mt-1">Définit la position d&apos;affichage sur le site (1 = en premier)</p>
          </div>
          <div className="flex gap-2 col-span-2">
            <button type="submit" disabled={loading} className="bg-[var(--accent-purple)] text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-[var(--accent-hover)] transition-colors disabled:opacity-50">{editing ? "Mettre à jour" : "Ajouter"}</button>
            {editing && <button type="button" onClick={() => { setEditing(null); setForm(empty); }} className="px-4 py-2 rounded-lg text-sm border border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-colors">Annuler</button>}
          </div>
        </form>
      </div>}
      <div className="content-card !p-0 divide-y divide-[var(--border-subtle)] overflow-hidden">
        {items.length === 0 && <p className="text-sm text-[var(--text-muted)] p-5">Aucun créneau.</p>}
        {items.map((item) => (
          <div key={item.id} className="flex items-center justify-between p-4 hover:bg-[var(--bg-surface-hover)] transition-colors">
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-wide text-[var(--accent-orange)]">{item.day}</span>
              <p className="text-sm font-medium text-[var(--text-primary)] mt-0.5">{item.title}</p>
              <p className="text-xs text-[var(--text-secondary)]">{item.hours}</p>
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
