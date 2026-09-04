"use client";
import { useEffect, useState } from "react";
import { adminFetch } from "@/lib/api";

const API = process.env.NEXT_PUBLIC_CEY_WEBSITE_URL ?? "http://localhost:3000";

interface Localisation { id: string; label: string; type: "principal" | "annexe"; iframe_url: string; adresse: string; ordre: number; }
const empty = { label: "", type: "annexe" as "principal" | "annexe", iframe_url: "", adresse: "", ordre: 1 };

export default function LocalisationPage() {
  const [items, setItems] = useState<Localisation[]>([]);
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function load() {
    const res = await adminFetch(`${API}/api/admin/localisations`);
    setItems(await res.json());
  }

  useEffect(() => { load(); }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    if (editing) {
      await adminFetch(`${API}/api/admin/localisations`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: editing, ...form }) });
      setEditing(null);
    } else {
      await adminFetch(`${API}/api/admin/localisations`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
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
  }

  const principal = items.find((i) => i.type === "principal");
  const annexes = items.filter((i) => i.type === "annexe");

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Localisation</h1>

      {/* Formulaire */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <h2 className="font-semibold text-gray-800 mb-4">{editing ? "Modifier" : "Ajouter une localisation"}</h2>
        <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-gray-500 mb-1">Nom (ex: Temple principal, Annexe Karpala)</label>
            <input value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} placeholder="Ex: Temple principal" required className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Type</label>
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as "principal" | "annexe" })} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
              <option value="principal">Temple principal</option>
              <option value="annexe">Annexe</option>
            </select>
          </div>
          <div className="col-span-2">
            <label className="block text-xs text-gray-500 mb-1">Adresse (ex: Quartier Yamtenga — Ouagadougou)</label>
            <input value={form.adresse} onChange={(e) => setForm({ ...form, adresse: e.target.value })} placeholder="Ex: Quartier Yamtenga — Ouagadougou" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div className="col-span-2">
            <label className="block text-xs text-gray-500 mb-1">URL iframe Google Maps — copiez le lien depuis Google Maps &gt; Partager &gt; Intégrer une carte</label>
            <textarea value={form.iframe_url} onChange={(e) => setForm({ ...form, iframe_url: e.target.value })} placeholder="https://www.google.com/maps/embed?pb=..." required rows={2} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
          </div>
          {form.iframe_url && (
            <div className="col-span-2">
              <p className="text-xs text-gray-500 mb-1">Aperçu</p>
              <iframe src={form.iframe_url} className="w-full h-40 rounded-lg" style={{ border: 0 }} loading="lazy" />
            </div>
          )}
          <div className="flex gap-2 col-span-2">
            <button type="submit" disabled={loading} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50">{editing ? "Mettre à jour" : "Ajouter"}</button>
            {editing && <button type="button" onClick={() => { setEditing(null); setForm(empty); }} className="px-4 py-2 rounded-lg text-sm border border-gray-300 hover:bg-gray-50">Annuler</button>}
          </div>
        </form>
      </div>

      {/* Temple principal */}
      {principal && (
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="font-semibold text-gray-800">{principal.label}</h2>
              {principal.adresse && <p className="text-xs text-gray-400">{principal.adresse}</p>}
            </div>
            <div className="flex gap-2">
              <button onClick={() => startEdit(principal)} className="text-xs text-blue-500 hover:text-blue-700">Modifier</button>
              <button onClick={() => handleDelete(principal.id)} className="text-xs text-red-500 hover:text-red-700">Supprimer</button>
            </div>
          </div>
          <iframe src={principal.iframe_url} className="w-full h-52 rounded-lg" style={{ border: 0 }} loading="lazy" />
        </div>
      )}

      {/* Annexes */}
      {annexes.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h2 className="font-semibold text-gray-800 mb-4">Annexes</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {annexes.map((a) => (
              <div key={a.id} className="border border-gray-100 rounded-lg p-3">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <p className="text-sm font-medium text-gray-800">{a.label}</p>
                    {a.adresse && <p className="text-xs text-gray-400">{a.adresse}</p>}
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => startEdit(a)} className="text-xs text-blue-500 hover:text-blue-700">Modifier</button>
                    <button onClick={() => handleDelete(a.id)} className="text-xs text-red-500 hover:text-red-700">Supprimer</button>
                  </div>
                </div>
                <iframe src={a.iframe_url} className="w-full h-32 rounded-lg" style={{ border: 0 }} loading="lazy" />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
