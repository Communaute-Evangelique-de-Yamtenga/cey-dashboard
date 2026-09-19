"use client";
import { useEffect, useState, useRef } from "react";
import Image from "next/image";
import { adminFetch } from "@/lib/api";
import { useAccess } from "@/lib/access";
import { scrollToEditForm } from "@/lib/scroll-to-form";
import { validateImageFile } from "@/lib/upload-validation";

const API = process.env.NEXT_PUBLIC_CEY_WEBSITE_URL ?? "http://localhost:3000";

interface Pasteur { id: string; name: string; role: string; description: string; photo: string; }
const empty = { name: "", role: "", description: "", photo: "" };

export default function PasteursPage() {
  const { canWrite, canDeleteContent } = useAccess();
  const [items, setItems] = useState<Pasteur[]>([]);
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [loading, setLoading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function load() {
    const res = await adminFetch(`${API}/api/admin/pasteurs`);
    setItems(await res.json());
  }

  useEffect(() => {
    void (async () => { await load(); })();
  }, []);

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const validationError = validateImageFile(file);
    if (validationError) {
      setUploadError(validationError);
      if (fileRef.current) fileRef.current.value = "";
      return;
    }
    setUploadError("");
    setUploading(true);
    const fd = new FormData();
    fd.append("file", file);
    fd.append("folder", "cey/pasteurs");
    const res = await adminFetch(`${API}/api/admin/upload`, { method: "POST", body: fd });
    const { url } = await res.json();
    setForm((f) => ({ ...f, photo: url }));
    setUploading(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    if (editing) {
      await adminFetch(`${API}/api/admin/pasteurs`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: editing, ...form }) });
      setEditing(null);
    } else {
      await adminFetch(`${API}/api/admin/pasteurs`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    }
    setForm(empty);
    await load();
    setLoading(false);
  }

  async function handleDelete(id: string) {
    await adminFetch(`${API}/api/admin/pasteurs`, { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    await load();
  }

  function startEdit(p: Pasteur) {
    setEditing(p.id);
    setForm({ name: p.name, role: p.role, description: p.description, photo: p.photo });
    scrollToEditForm("pasteur-edit-form");
  }

  return (
    <div className="animate-fade-in">
      <h1 className="page-title">Pasteurs</h1>
      {canWrite && <div id="pasteur-edit-form" className="content-card mb-6 scroll-mt-6">
        <h2 className="font-semibold text-[var(--text-primary)] mb-3">{editing ? "Modifier le pasteur" : "Ajouter un pasteur"}</h2>
        <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-3">
          <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Nom complet" required className="bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[var(--accent-purple)] transition-colors" />
          <input value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} placeholder="Rôle" required className="bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[var(--accent-purple)] transition-colors" />
          <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Description (affichée sous le nom sur la page Pasteurs)" rows={2} className="bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[var(--accent-purple)] col-span-2 resize-none transition-colors" />
          <div className="flex items-center gap-3">
            <input ref={fileRef} type="file" accept="image/*" onChange={handleUpload} className="hidden" />
            <button type="button" onClick={() => fileRef.current?.click()} className="border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-lg px-3 py-2 text-sm hover:bg-[var(--bg-surface-hover)] transition-colors">{uploading ? "Upload..." : "Photo"}</button>
            {uploadError && <p className="text-xs text-[#f87171]">{uploadError}</p>}
            {form.photo && <Image src={form.photo} alt="" width={40} height={40} className="w-10 h-10 rounded-full object-cover border border-[var(--border-subtle)]" />}
          </div>
          <div className="flex gap-2 col-span-2">
            <button type="submit" disabled={loading || uploading} className="bg-[var(--accent-purple)] text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-[var(--accent-hover)] transition-colors disabled:opacity-50">{editing ? "Mettre à jour" : "Ajouter"}</button>
            {editing && <button type="button" onClick={() => { setEditing(null); setForm(empty); }} className="px-4 py-2 rounded-lg text-sm border border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-colors">Annuler</button>}
          </div>
        </form>
      </div>}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((p) => (
          <div key={p.id} className="content-card !p-4 flex gap-3 hover:bg-[var(--bg-surface-hover)] transition-colors">
            {p.photo ? <Image src={p.photo} alt={p.name} width={48} height={48} className="w-12 h-12 rounded-full object-cover shrink-0 border border-[var(--border-subtle)]" /> : <div className="w-12 h-12 rounded-full bg-[var(--bg-input)] flex items-center justify-center text-[var(--text-muted)] shrink-0 border border-[var(--border-subtle)]">👤</div>}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-[var(--text-primary)] truncate">{p.name}</p>
              <p className="text-xs text-[var(--text-secondary)]">{p.role}</p>
              <div className="flex gap-2 mt-2">
                {canWrite && <button onClick={() => startEdit(p)} className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors">Modifier</button>}
                {canDeleteContent && <button onClick={() => handleDelete(p.id)} className="text-xs text-[#f87171] hover:text-[#fca5a5] transition-colors">Supprimer</button>}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
