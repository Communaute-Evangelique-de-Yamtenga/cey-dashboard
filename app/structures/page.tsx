"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { adminFetch } from "@/lib/api";

const API = process.env.NEXT_PUBLIC_CEY_WEBSITE_URL ?? "http://localhost:3000";

interface Structure { slug: string; id_sigle: string; full_name: string; public_cible: string; rendez_vous: string; }

export default function StructuresPage() {
  const [structures, setStructures] = useState<Structure[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        const res = await adminFetch(`${API}/api/admin/structures`);
        if (!res.ok) {
          setError(`Erreur API : ${res.status} ${res.statusText}`);
          setLoading(false);
          return;
        }
        const data = await res.json();
        console.log("Structures reçues :", data);
        setStructures(Array.isArray(data) ? data : []);
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : String(e);
        console.error("Erreur chargement structures :", msg);
        setError(`Erreur réseau : ${msg}`);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  return (
    <div className="animate-fade-in">
      <h1 className="page-title mb-6">Structures</h1>

      {loading && (
        <p className="text-sm text-[var(--text-secondary)] animate-pulse">Chargement des structures...</p>
      )}

      {error && (
        <div className="bg-[#f87171]/10 border border-[#f87171]/30 text-[#f87171] px-4 py-3 rounded-lg text-sm mb-4">
          {error}
        </div>
      )}

      {!loading && !error && structures.length === 0 && (
        <p className="text-sm text-[var(--text-muted)]">Aucune structure trouvée.</p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {structures.map((s) => (
          <Link key={s.slug} href={`/structures/${s.slug}`} className="block content-card !p-5 hover:-translate-y-1 transition-all">
            <div className="flex items-center gap-3 mb-2">
              <span className="text-xl font-extrabold text-[var(--accent-purple-light)] drop-shadow-[0_0_10px_rgba(167,139,250,0.3)]">{s.id_sigle}</span>
              <span className="text-sm text-[var(--text-secondary)]">{s.full_name}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              <span className="text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] px-2 py-1 rounded-full">{s.public_cible}</span>
              <span className="text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] px-2 py-1 rounded-full">{s.rendez_vous}</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
