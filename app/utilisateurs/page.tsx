"use client";
import { useEffect, useState } from "react";
import { adminFetch } from "@/lib/api";

const API = process.env.NEXT_PUBLIC_CEY_WEBSITE_URL ?? "http://localhost:3000";

interface AdminUser { id: string; email: string; role: string; created_at: string; }
const ROLES = ["super_admin", "annonces", "evenements", "pasteurs", "construction"];
const roleLabel: Record<string, string> = {
  super_admin: "Super Admin", annonces: "Annonces", evenements: "Événements", pasteurs: "Pasteurs", construction: "Construction",
};

export default function UtilisateursPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("annonces");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const load = async () => {
    try {
      const res = await adminFetch(`${API}/api/admin/utilisateurs`);
      const data = await res.json();
      setUsers(Array.isArray(data) ? data : []);
    } catch (e) {
      setUsers([]);
    }
  };

  useEffect(() => {
    load();
  }, []);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await adminFetch(`${API}/api/admin/utilisateurs`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, role }),
    });
    const data = await res.json();
    if (data.error) { setError(data.error); } else { setEmail(""); setPassword(""); await load(); }
    setLoading(false);
  }

  async function handleDelete(id: string) {
    await adminFetch(`${API}/api/admin/utilisateurs`, { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    await load();
  }

  return (
    <div className="animate-fade-in">
      <h1 className="page-title mb-6">Utilisateurs admin</h1>
      <div className="content-card mb-6">
        <h2 className="font-semibold text-[var(--text-primary)] mb-3">Ajouter un administrateur</h2>
        <form onSubmit={handleAdd} className="grid grid-cols-2 gap-3">
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" required className="bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[var(--accent-purple)] transition-colors" />
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Mot de passe" required minLength={6} className="bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[var(--accent-purple)] transition-colors" />
          <select value={role} onChange={(e) => setRole(e.target.value)} className="bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[var(--accent-purple)] transition-colors">
            {ROLES.map((r) => <option key={r} value={r}>{roleLabel[r]}</option>)}
          </select>
          <button type="submit" disabled={loading} className="bg-[var(--accent-purple)] text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-[var(--accent-hover)] transition-colors disabled:opacity-50">{loading ? "Création..." : "Créer"}</button>
          {error && <p className="text-sm text-[#f87171] col-span-2">{error}</p>}
        </form>
      </div>
      <div className="content-card !p-0 divide-y divide-[var(--border-subtle)] overflow-hidden">
        {users.length === 0 && <p className="text-sm text-[var(--text-muted)] p-5">Aucun utilisateur.</p>}
        {users.map((u) => (
          <div key={u.id} className="flex items-center justify-between p-4 hover:bg-[var(--bg-surface-hover)] transition-colors">
            <div>
              <p className="text-sm font-medium text-[var(--text-primary)]">{u.email}</p>
              <span className="inline-block mt-1 text-xs bg-[var(--accent-purple-glow)] text-[var(--accent-purple-light)] border border-[var(--border-subtle)] px-2 py-0.5 rounded-full">{roleLabel[u.role] ?? u.role}</span>
            </div>
            <button onClick={() => handleDelete(u.id)} className="text-xs text-[#f87171] hover:text-[#fca5a5] transition-colors">Supprimer</button>
          </div>
        ))}
      </div>
    </div>
  );
}
