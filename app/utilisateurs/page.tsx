"use client";
import { useEffect, useState } from "react";
import { adminFetch } from "@/lib/api";
import { useAccess } from "@/lib/access";
import {
  ROLE_DESCRIPTIONS,
  ROLE_LABELS,
  creatableRoles,
  normalizeRole,
  type AdminRole,
} from "@/lib/roles";

const API = process.env.NEXT_PUBLIC_CEY_WEBSITE_URL ?? "http://localhost:3000";

interface AdminUser { id: string; email: string; role: string; created_at: string; }

export default function UtilisateursPage() {
  const access = useAccess();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<AdminRole>("editeur");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const availableRoles = creatableRoles(access.role);

  const load = async () => {
    try {
      const res = await adminFetch(`${API}/api/admin/utilisateurs`);
      const data = await res.json();
      setUsers(Array.isArray(data) ? data : []);
    } catch {
      setUsers([]);
    }
  };

  useEffect(() => {
    async function loadUsers() {
      try {
        const res = await adminFetch(`${API}/api/admin/utilisateurs`);
        const data = await res.json();
        setUsers(Array.isArray(data) ? data : []);
      } catch {
        setUsers([]);
      }
    }

    void loadUsers();
  }, []);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!access.canCreateUsers) return;
    if (!availableRoles.includes(role)) {
      setError("Vous ne pouvez pas attribuer ce rôle.");
      return;
    }
    setLoading(true);
    setError("");
    const res = await adminFetch(`${API}/api/admin/utilisateurs`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, role }),
    });
    const data = await res.json();
    if (data.error) {
      setError(data.error);
    } else {
      setEmail("");
      setPassword("");
      await load();
    }
    setLoading(false);
  }

  async function handleDelete(id: string) {
    if (!access.canDeleteUsers) return;
    await adminFetch(`${API}/api/admin/utilisateurs`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    await load();
  }

  if (!access.canCreateUsers) {
    return <p className="text-sm text-[var(--text-muted)]">Vous n&apos;avez pas accès à la gestion des comptes.</p>;
  }

  return (
    <div className="animate-fade-in">
      <h1 className="page-title mb-6">Utilisateurs admin</h1>
      <div className="content-card mb-6">
        <h2 className="font-semibold text-[var(--text-primary)] mb-3">Ajouter un administrateur</h2>
        <form onSubmit={handleAdd} className="grid grid-cols-2 gap-3">
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" required className="bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[var(--accent-purple)] transition-colors" />
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Mot de passe" required minLength={6} className="bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[var(--accent-purple)] transition-colors" />
          <select value={role} onChange={(e) => setRole(e.target.value as AdminRole)} className="bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[var(--accent-purple)] transition-colors">
            {availableRoles.map((r) => (
              <option key={r} value={r}>{ROLE_LABELS[r]}</option>
            ))}
          </select>
          <button type="submit" disabled={loading} className="bg-[var(--accent-purple)] text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-[var(--accent-hover)] transition-colors disabled:opacity-50">{loading ? "Création..." : "Créer"}</button>
          <p className="text-xs text-[var(--text-muted)] col-span-2">{ROLE_DESCRIPTIONS[role]}</p>
          {error && <p className="text-sm text-[#f87171] col-span-2">{error}</p>}
        </form>
      </div>
      <div className="content-card !p-0 divide-y divide-[var(--border-subtle)] overflow-hidden">
        {users.length === 0 && <p className="text-sm text-[var(--text-muted)] p-5">Aucun utilisateur.</p>}
        {users.map((u) => {
          const resolved = normalizeRole(u.role);
          const isSelf = access.email === u.email;
          return (
            <div key={u.id} className="flex items-center justify-between p-4 hover:bg-[var(--bg-surface-hover)] transition-colors">
              <div>
                <p className="text-sm font-medium text-[var(--text-primary)]">{u.email}</p>
                <span className="inline-block mt-1 text-xs bg-[var(--accent-purple-glow)] text-[var(--accent-purple-light)] border border-[var(--border-subtle)] px-2 py-0.5 rounded-full">{ROLE_LABELS[resolved]}</span>
                <p className="text-[11px] text-[var(--text-muted)] mt-1 max-w-md">{ROLE_DESCRIPTIONS[resolved]}</p>
              </div>
              {access.canDeleteUsers && !isSelf ? (
                <button onClick={() => handleDelete(u.id)} className="text-xs text-[#f87171] hover:text-[#fca5a5] transition-colors">Supprimer</button>
              ) : (
                <span className="text-[11px] text-[var(--text-muted)]">{isSelf ? "Vous" : "Suppression réservée au Super Admin"}</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
