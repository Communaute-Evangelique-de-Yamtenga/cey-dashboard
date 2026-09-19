"use client";
import { useEffect, useState } from "react";
import { adminFetch } from "@/lib/api";
import { useAccess } from "@/lib/access";

const API = process.env.NEXT_PUBLIC_CEY_WEBSITE_URL ?? "http://localhost:3000";

interface InfosContact { id: string; adresse: string; telephone: string; horaires: string; facebook: string; youtube: string; tiktok: string; }

export default function InfosContactPage() {
  const { canWrite } = useAccess();
  const [infos, setInfos] = useState<InfosContact | null>(null);
  const [form, setForm] = useState({ adresse: "", telephone: "", horaires: "", facebook: "", youtube: "", tiktok: "" });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    adminFetch(`${API}/api/admin/infos-contact`).then((r) => r.json()).then((data) => {
      if (data) { setInfos(data); setForm({ adresse: data.adresse, telephone: data.telephone, horaires: data.horaires, facebook: data.facebook, youtube: data.youtube, tiktok: data.tiktok }); }
    });
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!infos) return;
    setSaving(true);
    await adminFetch(`${API}/api/admin/infos-contact`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: infos.id, ...form }) });
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <h1 className="page-title">Infos de contact</h1>

      <div className="content-card">
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Adresse — affichée sur la page Contact</label>
            <input value={form.adresse} onChange={(e) => setForm({ ...form, adresse: e.target.value })} placeholder="Ex: Temple principal — quartier Yamtenga, Ouagadougou" readOnly={!canWrite} className="w-full bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[var(--accent-purple)] transition-colors" />
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Téléphone</label>
            <input value={form.telephone} onChange={(e) => setForm({ ...form, telephone: e.target.value })} placeholder="Ex: +226 XX XX XX XX" className="w-full bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[var(--accent-purple)] transition-colors" />
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Horaires d'accueil — affichés sur la page Contact</label>
            <textarea value={form.horaires} onChange={(e) => setForm({ ...form, horaires: e.target.value })} placeholder="Ex: Dimanche 8h30 · Mercredi 18h30&#10;Secrétariat : en semaine, sur rendez-vous" rows={3} className="w-full bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[var(--accent-purple)] resize-none transition-colors" />
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Lien Facebook</label>
            <input value={form.facebook} onChange={(e) => setForm({ ...form, facebook: e.target.value })} placeholder="https://www.facebook.com/..." className="w-full bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[var(--accent-purple)] transition-colors" />
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Lien YouTube</label>
            <input value={form.youtube} onChange={(e) => setForm({ ...form, youtube: e.target.value })} placeholder="https://www.youtube.com/..." className="w-full bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[var(--accent-purple)] transition-colors" />
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Lien TikTok</label>
            <input value={form.tiktok} onChange={(e) => setForm({ ...form, tiktok: e.target.value })} placeholder="https://www.tiktok.com/..." className="w-full bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[var(--accent-purple)] transition-colors" />
          </div>
          {canWrite && (
          <button type="submit" disabled={saving} className="bg-[var(--accent-purple)] text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-[var(--accent-hover)] transition-colors disabled:opacity-50">
            {saving ? "Sauvegarde..." : saved ? "Sauvegardé ✓" : "Sauvegarder"}
          </button>
          )}
        </form>
      </div>
    </div>
  );
}
