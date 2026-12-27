"use client";
import { useEffect, useState, useRef } from "react";
import Image from "next/image";
import { adminFetch } from "@/lib/api";
import { useAccess } from "@/lib/access";
import { validateImageFile } from "@/lib/upload-validation";

const API = process.env.NEXT_PUBLIC_CEY_WEBSITE_URL ?? "http://localhost:3000";

interface HeroImage { id: string; url: string; caption: string; }

export default function HeroImagePage() {
  const { canWrite, canDeleteContent } = useAccess();
  const [heroImage, setHeroImage] = useState<HeroImage | null>(null);
  const [caption, setCaption] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  async function load() {
    const res = await adminFetch(`${API}/api/admin/hero-image`);
    const data = await res.json();
    setHeroImage(data);
    if (data?.caption) setCaption(data.caption);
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
    fd.append("folder", "cey/hero");
    const res = await adminFetch(`${API}/api/admin/upload`, { method: "POST", body: fd });
    const { url } = await res.json();
    await adminFetch(`${API}/api/admin/hero-image`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url, caption }),
    });
    await load();
    setUploading(false);
    if (fileRef.current) fileRef.current.value = "";
  }

  async function handleDelete() {
    await adminFetch(`${API}/api/admin/hero-image`, { method: "DELETE" });
    setHeroImage(null);
    setCaption("");
  }

  async function handleCaptionSave() {
    if (!heroImage) return;
    await adminFetch(`${API}/api/admin/hero-image`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: heroImage.url, caption }),
    });
    await load();
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <h1 className="page-title">Image à la une</h1>

      <div className="content-card">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-semibold text-[var(--text-primary)]">Image principale (Hero)</h2>
            <p className="text-sm text-[var(--text-secondary)] mt-0.5">Affichée en haut de la page d&apos;accueil — 1 seule image</p>
          </div>
          {canWrite && (
          <>
          <input ref={fileRef} type="file" accept="image/*" onChange={handleUpload} className="hidden" />
          <button
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className="bg-[var(--accent-purple)] text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-[var(--accent-hover)] transition-colors disabled:opacity-50"
          >
            {uploading ? "Upload..." : heroImage ? "Remplacer" : "+ Ajouter"}
          </button>
          {uploadError && <p className="text-sm text-[var(--danger)]">{uploadError}</p>}
          </>
          )}
        </div>

        {heroImage ? (
          <div className="space-y-3">
            <div className="relative group w-full max-w-lg">
              <Image src={heroImage.url} alt={heroImage.caption || "Image à la une"} width={960} height={240} className="w-full h-60 object-cover rounded-lg border border-[var(--border-subtle)]" />
              {canDeleteContent && (
              <button
                onClick={handleDelete}
                className="absolute top-2 right-2 bg-[var(--danger)] hover:bg-[var(--danger-hover)] text-white rounded-full w-6 h-6 text-sm hidden group-hover:flex items-center justify-center transition-colors shadow-lg"
              >×</button>
              )}
            </div>
            {canWrite && (
            <div className="flex gap-2 max-w-lg">
              <input
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Légende (ex: 31 Jours de prière)"
                className="flex-1 bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[var(--accent-purple)] transition-colors"
              />
              <button onClick={handleCaptionSave} className="bg-[var(--bg-surface-hover)] border border-[var(--border-subtle)] text-[var(--text-primary)] px-4 py-2 rounded-lg text-sm font-medium hover:bg-[var(--accent-purple)] hover:text-white hover:border-transparent transition-all">
                Sauvegarder
              </button>
            </div>
            )}
          </div>
        ) : (
          <div className="w-full max-w-lg h-60 rounded-lg bg-[var(--bg-input)] border-2 border-dashed border-[var(--border-subtle)] flex items-center justify-center text-sm text-[var(--text-muted)]">
            Aucune image à la une
          </div>
        )}
      </div>
    </div>
  );
}
