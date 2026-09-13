"use client";
import { useEffect, useState } from "react";
import { adminFetch } from "@/lib/api";
import { useAccess } from "@/lib/access";
import { scrollToEditForm } from "@/lib/scroll-to-form";

const API = process.env.NEXT_PUBLIC_CEY_WEBSITE_URL ?? "http://localhost:3000";

function isAllowedMapUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" &&
      ["www.google.com", "maps.google.com"].includes(url.hostname) &&
      url.pathname === "/maps/embed";
  } catch {
    return false;
  }
}

interface Localisation { id: string; label: string; type: "principal" | "annexe"; iframe_url: string; adresse: string; ordre: number; }
const empty = { label: "", type: "annexe" as "principal" | "annexe", iframe_url: "", adresse: "", ordre: 1 };

export default function LocalisationPage() {
  const { canWrite, canDeleteContent } = useAccess();
  const [items, setItems] = useState<Localisation[]>([]);
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    const res = await adminFetch(`${API}/api/admin/localisations`);
    setItems(await res.json());
  }

  useEffect(() => {
    void (async () => { await load(); })();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isAllowedMapUrl(form.iframe_url.trim())) {
      setError("L'URL doit être une URL Google Maps d'intégration valide.");
      return;
    }
    setError("");
    setLoading(true);
    const payload = { ...form, iframe_url: form.iframe_url.trim() };
    if (editing) {
      await adminFetch(`${API}/api/admin/localisations`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: editing, ...payload }) });
      setEditing(null);
    } else {
      await adminFetch(`${API}/api/admin/localisations`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    }
    setForm(empty);
    await load();
    setLoading(false);
  }

  async function handleDelete(id: string) {
    await adminFetch(`${API}/api/admin/localisations`, { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    await load();
  }

  function startEdit(item: Localisation) {
    setEditing(item.id);
    setForm({ label: item.label, type: item.type, iframe_url: item.iframe_url, adresse: item.adresse, ordre: item.ordre });
    scrollToEditForm("localisation-edit-form");
  }

  const principal = items.find((i) => i.type === "principal");
  const annexes = items.filter((i) => i.type === "annexe");

  return (
    <div className="space-y-6 animate-fade-in">
      <h1 className="page-title">Localisation</h1>

      {/* Formulaire */}
      {canWrite && <div id="localisation-edit-form" className="content-card scroll-mt-6">
        <h2 className="font-semibold text-[var(--text-primary)] mb-4">{editing ? "Modifier" : "Ajouter une localisation"}</h2>
        <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Nom (ex: Temple principal, Annexe Karpala)</label>
            <input value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} placeholder="Ex: Temple principal" required className="w-full bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[var(--accent-purple)] transition-colors" />
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Type</label>
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as "principal" | "annexe" })} className="w-full bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[var(--accent-purple)] transition-colors">
              <option value="principal">Temple principal</option>
              <option value="annexe">Annexe</option>
            </select>
          </div>
          <div className="col-span-2">
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Adresse (ex: Quartier Yamtenga — Ouagadougou)</label>
            <input value={form.adresse} onChange={(e) => setForm({ ...form, adresse: e.target.value })} placeholder="Ex: Quartier Yamtenga — Ouagadougou" className="w-full bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[var(--accent-purple)] transition-colors" />
          </div>
          <div className="col-span-2">
            <label className="block text-xs text-[var(--text-secondary)] mb-1">URL iframe Google Maps — copiez le lien depuis Google Maps &gt; Partager &gt; Intégrer une carte</label>
            <textarea value={form.iframe_url} onChange={(e) => setForm({ ...form, iframe_url: e.target.value })} placeholder="https://www.google.com/maps/embed?pb=..." required rows={2} className="w-full bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[var(--accent-purple)] resize-none transition-colors" />
            {error && <p className="text-sm text-[#f87171] mt-1">{error}</p>}
          </div>
          {isAllowedMapUrl(form.iframe_url) && (
            <div className="col-span-2">
              <p className="text-xs text-[var(--text-secondary)] mb-1">Aperçu</p>
              <iframe src={form.iframe_url} title="Aperçu Google Maps" sandbox="allow-scripts allow-same-origin" referrerPolicy="no-referrer" className="w-full h-40 rounded-lg border border-[var(--border-subtle)]" style={{ border: 0 }} loading="lazy" />
            </div>
          )}
          <div className="flex gap-2 col-span-2">
            <button type="submit" disabled={loading} className="bg-[var(--accent-purple)] text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-[var(--accent-hover)] transition-colors disabled:opacity-50">{editing ? "Mettre à jour" : "Ajouter"}</button>
            {editing && <button type="button" onClick={() => { setEditing(null); setForm(empty); }} className="px-4 py-2 rounded-lg text-sm border border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-colors">Annuler</button>}
          </div>
        </form>
      </div>}

      {/* Temple principal */}
      {principal && (
        <div className="content-card">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="font-semibold text-[var(--text-primary)]">{principal.label}</h2>
              {principal.adresse && <p className="text-xs text-[var(--text-secondary)]">{principal.adresse}</p>}
            </div>
            <div className="flex gap-2">
              {canWrite && <button onClick={() => startEdit(principal)} className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors">Modifier</button>}
              {canDeleteContent && <button onClick={() => handleDelete(principal.id)} className="text-xs text-[#f87171] hover:text-[#fca5a5] transition-colors">Supprimer</button>}
            </div>
          </div>
          <iframe src={principal.iframe_url} title={principal.label} sandbox="allow-scripts allow-same-origin" referrerPolicy="no-referrer" className="w-full h-52 rounded-lg border border-[var(--border-subtle)]" style={{ border: 0 }} loading="lazy" />
        </div>
      )}

      {/* Annexes */}
      {annexes.length > 0 && (
        <div className="content-card">
          <h2 className="font-semibold text-[var(--text-primary)] mb-4">Annexes</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {annexes.map((a) => (
              <div key={a.id} className="border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] transition-colors rounded-lg p-3">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <p className="text-sm font-medium text-[var(--text-primary)]">{a.label}</p>
                    {a.adresse && <p className="text-xs text-[var(--text-secondary)]">{a.adresse}</p>}
                  </div>
                  <div className="flex gap-2">
                    {canWrite && <button onClick={() => startEdit(a)} className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors">Modifier</button>}
                    {canDeleteContent && <button onClick={() => handleDelete(a.id)} className="text-xs text-[#f87171] hover:text-[#fca5a5] transition-colors">Supprimer</button>}
                  </div>
                </div>
                <iframe src={a.iframe_url} title={a.label} sandbox="allow-scripts allow-same-origin" referrerPolicy="no-referrer" className="w-full h-32 rounded-lg border border-[var(--border-subtle)]" style={{ border: 0 }} loading="lazy" />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
