"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { adminFetch } from "@/lib/api";

const API = process.env.NEXT_PUBLIC_CEY_WEBSITE_URL ?? "http://localhost:3000";

interface Structure { slug: string; id_sigle: string; full_name: string; public_cible: string; rendez_vous: string; }

export default function StructuresPage() {
  const [structures, setStructures] = useState<Structure[]>([]);

  useEffect(() => {
    adminFetch(`${API}/api/admin/structures`).then((r) => r.json()).then(setStructures);
  }, []);

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Structures</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {structures.map((s) => (
          <Link key={s.slug} href={`/structures/${s.slug}`} className="bg-white rounded-xl border border-gray-200 p-5 hover:shadow-sm transition-shadow">
            <div className="flex items-center gap-3 mb-2">
              <span className="text-xl font-extrabold text-blue-700">{s.id_sigle}</span>
              <span className="text-sm text-gray-500">{s.full_name}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-full">{s.public_cible}</span>
              <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-full">{s.rendez_vous}</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
