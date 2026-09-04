"use client";
import { useEffect, useState, useRef } from "react";
import { adminFetch } from "@/lib/api";

const API = process.env.NEXT_PUBLIC_CEY_WEBSITE_URL ?? "http://localhost:3000";

interface HeroImage { id: string; url: string; caption: string; }

export default function HeroImagePage() {
  const [heroImage, setHeroImage] = useState<HeroImage | null>(null);
  const [caption, setCaption] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function load() {
    const res = await adminFetch(`${API}/api/admin/hero-image`);
    const data = await res.json();
    setHeroImage(data);
    if (data?.caption) setCaption(data.caption);
  }

  useEffect(() => { load(); }, []);

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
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
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Image à la une</h1>

      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-semibold text-gray-800">Image principale (Hero)</h2>
            <p className="text-xs text-gray-400 mt-0.5">Affichée en haut de la page d'accueil — 1 seule image</p>
          </div>
          <input ref={fileRef} type="file" accept="image/*" onChange={handleUpload} className="hidden" />
          <button
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
          >
            {uploading ? "Upload..." : heroImage ? "Remplacer" : "+ Ajouter"}
          </button>
        </div>

        {heroImage ? (
          <div className="space-y-3">
            <div className="relative group w-full max-w-lg">
              <img src={heroImage.url} alt={heroImage.caption || "Image à la une"} className="w-full h-60 object-cover rounded-lg" />
              <button
                onClick={handleDelete}
                className="absolute top-2 right-2 bg-red-500 text-white rounded-full w-6 h-6 text-xs hidden group-hover:flex items-center justify-center"
              >×</button>
            </div>
            <div className="flex gap-2 max-w-lg">
              <input
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Légende (ex: 31 Jours de prière)"
                className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button onClick={handleCaptionSave} className="bg-gray-800 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-900">
                Sauvegarder
              </button>
            </div>
          </div>
        ) : (
          <div className="w-full max-w-lg h-60 rounded-lg bg-gray-50 border-2 border-dashed border-gray-200 flex items-center justify-center text-sm text-gray-400">
            Aucune image à la une
          </div>
        )}
      </div>
    </div>
  );
}
