"use client";
import { useEffect, useState, useRef } from "react";
import Image from "next/image";
import { adminFetch } from "@/lib/api";
import { useAccess } from "@/lib/access";
import { validateImageFile } from "@/lib/upload-validation";

const API = process.env.NEXT_PUBLIC_CEY_WEBSITE_URL ?? "http://localhost:3000";

interface TempleImage { id: string; url: string; caption: string; }
interface ChantierPhoto { id: string; url: string; caption: string; ordre: number; }

export default function ConstructionPage() {
  const { canWrite, canDeleteContent } = useAccess();
  const [templeImg, setTempleImg] = useState<TempleImage | null>(null);
  const [chantierPhotos, setChantierPhotos] = useState<ChantierPhoto[]>([]);
  const [uploading, setUploading] = useState<"temple" | "chantier" | null>(null);
  const [uploadError, setUploadError] = useState("");
  const [editingCaption, setEditingCaption] = useState<{ id: string; caption: string } | null>(null);
  const templeRef = useRef<HTMLInputElement>(null);
  const chantierRef = useRef<HTMLInputElement>(null);

  async function load() {
    const [t, c] = await Promise.all([
      adminFetch(`${API}/api/admin/temple-image`).then((r) => r.json()),
      adminFetch(`${API}/api/admin/chantier-photos`).then((r) => r.json()),
    ]);
    setTempleImg(t);
    setChantierPhotos(Array.isArray(c) ? c : []);
  }

  useEffect(() => {
    void (async () => { await load(); })();
  }, []);

  async function uploadFile(file: File, folder: string): Promise<string | null> {
    const validationError = validateImageFile(file);
    if (validationError) {
      setUploadError(validationError);
      return null;
    }
    const fd = new FormData();
    fd.append("file", file);
    fd.append("folder", `cey/${folder}`);
    const res = await adminFetch(`${API}/api/admin/upload`, { method: "POST", body: fd });
    const data = await res.json();
    if (!res.ok || data.error) {
      setUploadError("Erreur lors de l'envoi de l'image.");
      return null;
    }
    return data.url;
  }

  async function handleTempleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError("");
    setUploading("temple");
    const url = await uploadFile(file, "temple");
    if (!url) { setUploading(null); return; }
    await adminFetch(`${API}/api/admin/temple-image`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url, caption: "" }) });
    await load();
    setUploading(null);
    if (templeRef.current) templeRef.current.value = "";
  }

  async function handleTempleDelete() {
    await adminFetch(`${API}/api/admin/temple-image`, { method: "DELETE" });
    setTempleImg(null);
  }

  async function handleChantierUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    setUploadError("");
    setUploading("chantier");
    for (const file of files) {
      const url = await uploadFile(file, "chantier");
      await adminFetch(`${API}/api/admin/chantier-photos`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url, caption: "", ordre: chantierPhotos.length }) });
    }
    await load();
    setUploading(null);
  }

  async function handleChantierDelete(id: string) {
    await adminFetch(`${API}/api/admin/chantier-photos`, { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    await load();
  }

  async function saveCaption(id: string, caption: string) {
    await adminFetch(`${API}/api/admin/chantier-photos`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, caption }) });
    setEditingCaption(null);
    await load();
  }

  return (
    <div className="space-y-8 animate-fade-in">
      <h1 className="page-title">Construction</h1>
      <div className="content-card">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-semibold text-[var(--text-primary)]">Image du nouveau temple</h2>
            <p className="text-sm text-[var(--text-secondary)] mt-0.5">Affichée sur la page d&apos;accueil — 1 seule image</p>
          </div>
          {canWrite && (
          <>
          <input ref={templeRef} type="file" accept="image/*" onChange={handleTempleUpload} className="hidden" />
          <button onClick={() => templeRef.current?.click()} disabled={uploading === "temple"} className="bg-[var(--accent-purple)] text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-[var(--accent-hover)] transition-colors disabled:opacity-50">
            {uploading === "temple" ? "Upload..." : templeImg ? "Remplacer" : "+ Ajouter"}
          </button>
          {uploadError && <p className="text-sm text-[var(--danger)]">{uploadError}</p>}
          </>
          )}
        </div>
        {templeImg ? (
          <div className="relative group w-full max-w-md">
            <Image src={templeImg.url} alt="temple" width={640} height={208} className="w-full h-52 object-cover rounded-lg border border-[var(--border-subtle)]" />
            {canDeleteContent && <button onClick={handleTempleDelete} className="absolute top-2 right-2 bg-[var(--danger)] hover:bg-[var(--danger-hover)] text-white rounded-full w-6 h-6 text-sm hidden group-hover:flex items-center justify-center transition-colors shadow-lg">×</button>}
          </div>
        ) : (
          <div className="w-full max-w-md h-52 rounded-lg bg-[var(--bg-input)] border-2 border-dashed border-[var(--border-subtle)] flex items-center justify-center text-sm text-[var(--text-muted)]">Aucune image</div>
        )}
      </div>

      <div className="content-card">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-semibold text-[var(--text-primary)]">Photos du chantier</h2>
            <p className="text-sm text-[var(--text-secondary)] mt-0.5">Affichées sur la page Projet — plusieurs photos possibles</p>
          </div>
          {canWrite && (
          <>
          <input ref={chantierRef} type="file" accept="image/*" multiple onChange={handleChantierUpload} className="hidden" />
          <button onClick={() => chantierRef.current?.click()} disabled={uploading === "chantier"} className="bg-[var(--accent-purple)] text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-[var(--accent-hover)] transition-colors disabled:opacity-50">
            {uploading === "chantier" ? "Upload..." : "+ Ajouter des photos"}
          </button>
          {uploadError && <p className="text-sm text-[var(--danger)]">{uploadError}</p>}
          </>
          )}
        </div>
        {chantierPhotos.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)]">Aucune photo du chantier.</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {chantierPhotos.map((p) => (
              <div key={p.id} className="group relative">
                <Image src={p.url} alt={p.caption} width={320} height={112} className="w-full h-28 object-cover rounded-lg border border-[var(--border-subtle)]" />
                {canDeleteContent && <button onClick={() => handleChantierDelete(p.id)} className="absolute top-1.5 right-1.5 bg-[var(--danger)] hover:bg-[var(--danger-hover)] text-white rounded-full w-5 h-5 text-sm hidden group-hover:flex items-center justify-center transition-colors shadow-lg">×</button>}
                {canWrite && editingCaption?.id === p.id ? (
                  <div className="mt-1 flex gap-1">
                    <input value={editingCaption.caption} onChange={(e) => setEditingCaption({ id: p.id, caption: e.target.value })} className="flex-1 border border-[var(--border-subtle)] bg-[var(--bg-input)] text-[var(--text-primary)] rounded px-2 py-1 text-sm focus:outline-none focus:border-[var(--accent-purple)] transition-colors" />
                    <button onClick={() => saveCaption(p.id, editingCaption.caption)} className="text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-medium transition-colors">✓</button>
                  </div>
                ) : (
                  <p onClick={() => canWrite && setEditingCaption({ id: p.id, caption: p.caption ?? "" })} className={`mt-1 text-sm text-[var(--text-secondary)] truncate ${canWrite ? "cursor-pointer hover:text-[var(--text-primary)]" : ""} transition-colors`}>{p.caption || (canWrite ? "Ajouter une légende..." : "")}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
