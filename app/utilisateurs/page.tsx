"use client";
import { useEffect, useState } from "react";
import { adminFetch } from "@/lib/api";
import { useAccess } from "@/lib/access";
import { createClient } from "@/lib/supabase/client";
import {
  ROLE_DESCRIPTIONS,
  ROLE_LABELS,
  creatableRoles,
  normalizeRole,
  type AdminRole,
} from "@/lib/roles";

const API = process.env.NEXT_PUBLIC_CEY_WEBSITE_URL ?? "http://localhost:3000";

interface AdminUser { id: string; email: string; username?: string; role: string; status?: "actif" | "en_attente"; invitationExpired?: boolean; created_at: string; }
interface PendingRoleChange { id: string; username: string; role: AdminRole; }

export default function UtilisateursPage() {
  const access = useAccess();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<AdminRole>("editeur");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [invitationNotice, setInvitationNotice] = useState<{ email: string; message: string } | null>(null);
  const [pendingRoleChange, setPendingRoleChange] = useState<PendingRoleChange | null>(null);
  const [reauthPassword, setReauthPassword] = useState("");
  const [reauthError, setReauthError] = useState("");
  const [reauthLoading, setReauthLoading] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<AdminUser | null>(null);
  const [deleteStep, setDeleteStep] = useState<"password" | "warning">("password");
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [deletePasswordLoading, setDeletePasswordLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [expiredInvitationToRemove, setExpiredInvitationToRemove] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState("");
  const [actionError, setActionError] = useState("");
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
      body: JSON.stringify({ email, role }),
    });
    const data = await res.json();
    if (data.error) {
      setError(data.error);
    } else {
      setEmail("");
      setActionNotice("");
      setActionError("");
      setInvitationNotice({
        email: email.trim().toLowerCase(),
        message: data.message || "Invitation envoyée. Le compte doit confirmer son email.",
      });
      await load();
    }
    setLoading(false);
  }

  async function handleDelete(id: string) {
    if (!access.canDeleteUsers) return;
    const user = users.find((item) => item.id === id);
    if (!user || access.email === user.email) return;
    setDeleteStep("password");
    setDeletePassword("");
    setDeleteError("");
    setPendingDelete(user);
  }

  async function handleResendInvitation(user: AdminUser) {
    setError("");
    const res = await adminFetch(`${API}/api/admin/utilisateurs`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: user.id, expiredInvitation: true }),
    });
    const data = await res.json();
    if (!res.ok || data.error) {
      setError(data.error || "La suppression de l'invitation expirée a échoué.");
      return;
    }
    setEmail(user.email);
    setRole(normalizeRole(user.role));
    setInvitationNotice(null);
    setActionNotice("L'ancienne invitation a été retirée. Vous pouvez maintenant en créer une nouvelle.");
    setUsers((current) => current.filter((item) => item.id !== user.id));
  }

  async function handleRemoveExpiredInvitation(user: AdminUser) {
    setError("");
    if (expiredInvitationToRemove !== user.id) {
      setExpiredInvitationToRemove(user.id);
      return;
    }
    const res = await adminFetch(`${API}/api/admin/utilisateurs`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: user.id, expiredInvitation: true }),
    });
    const data = await res.json();
    if (!res.ok || data.error) {
      setError(data.error || "La suppression de l'invitation expirée a échoué.");
      return;
    }
    setUsers((current) => current.filter((item) => item.id !== user.id));
    setExpiredInvitationToRemove(null);
  }

  async function confirmDeletePassword(event: React.FormEvent) {
    event.preventDefault();
    if (!pendingDelete || !access.email) return;
    setDeletePasswordLoading(true);
    setDeleteError("");
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({
      email: access.email,
      password: deletePassword,
    });
    if (error) {
      setDeleteError("Mot de passe incorrect.");
      setDeletePassword("");
      setDeletePasswordLoading(false);
      return;
    }
    setDeleteStep("warning");
    setDeletePasswordLoading(false);
  }

  async function confirmDelete() {
    if (!pendingDelete || !access.canDeleteUsers) return;
    setDeleteLoading(true);
    setActionNotice("");
    setActionError("");
    const res = await adminFetch(`${API}/api/admin/utilisateurs`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: pendingDelete.id }),
    });
    const data = await res.json();
    if (data.error || !res.ok) {
      setActionError(data.error || "La suppression du compte a échoué.");
      setDeleteLoading(false);
      return;
    }
    setPendingDelete(null);
    setDeleteLoading(false);
    setActionNotice("Le compte a été supprimé.");
    await load();
  }

  async function handleRoleChange(id: string, nextRole: AdminRole) {
    const user = users.find((item) => item.id === id);
    if (!user) return;
    setReauthPassword("");
    setReauthError("");
    setPendingRoleChange({ id, username: user.username || user.email.split("@")[0], role: nextRole });
  }

  async function confirmRoleChange(event: React.FormEvent) {
    event.preventDefault();
    if (!pendingRoleChange || !access.email) return;
    setReauthLoading(true);
    setReauthError("");

    const supabase = createClient();
    const { error: authError } = await supabase.auth.signInWithPassword({
      email: access.email,
      password: reauthPassword,
    });
    if (authError) {
      setReauthError("Mot de passe incorrect.");
      setReauthPassword("");
      setReauthLoading(false);
      return;
    }

    setError("");
    setActionNotice("");
    setActionError("");
    const res = await adminFetch(`${API}/api/admin/utilisateurs`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: pendingRoleChange.id,
        role: pendingRoleChange.role,
      }),
    });
    const data = await res.json();
    if (data.error || !res.ok) {
      setReauthError(data.error);
      setReauthLoading(false);
      return;
    }
    setPendingRoleChange(null);
    setReauthLoading(false);
    setActionNotice("Le rôle a été mis à jour.");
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
          <p className="text-sm text-[var(--text-muted)] col-span-2">Une invitation sera envoyée. La personne choisira son mot de passe après avoir confirmé son email.</p>
          <select value={role} onChange={(e) => setRole(e.target.value as AdminRole)} className="bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[var(--accent-purple)] transition-colors">
            {availableRoles.map((r) => (
              <option key={r} value={r}>{ROLE_LABELS[r]}</option>
            ))}
          </select>
          <button type="submit" disabled={loading} className="bg-[var(--accent-purple)] text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-[var(--accent-hover)] transition-colors disabled:opacity-50">{loading ? "Création..." : "Créer"}</button>
          <p className="text-sm text-[var(--text-muted)] col-span-2">{ROLE_DESCRIPTIONS[role]}</p>
          {error && <p className="text-sm text-[var(--danger)] col-span-2">{error}</p>}
          {actionNotice && <p className="text-sm text-[var(--success)] col-span-2">{actionNotice}</p>}
          {actionError && <p className="text-sm text-[var(--danger)] col-span-2">{actionError}</p>}
        </form>
      </div>
      <div className="content-card !p-0 divide-y divide-[var(--border-subtle)] overflow-hidden">
        {users.length === 0 && <p className="text-sm text-[var(--text-muted)] p-5">Aucun utilisateur.</p>}
        {users.map((u) => {
          const resolved = normalizeRole(u.role);
          const isSelf = access.email === u.email;
          const canEditRole = access.role === "super_admin"
            ? !isSelf
            : access.role === "admin" && !isSelf && resolved !== "super_admin";
          const roleOptions = access.role === "super_admin"
            ? ["super_admin", "admin", "editeur", "lecteur"] as AdminRole[]
            : ["admin", "editeur", "lecteur"] as AdminRole[];
          return (
            <div key={u.id} className="flex flex-wrap items-center justify-between gap-3 p-4 hover:bg-[var(--bg-surface-hover)] transition-colors">
              <div>
                <p className="text-sm font-medium text-[var(--text-primary)]">{u.email}</p>
                <span className="inline-block mt-1 text-sm bg-[var(--accent-purple-glow)] text-[var(--accent-purple-light)] border border-[var(--border-subtle)] px-2 py-0.5 rounded-full">{ROLE_LABELS[resolved]}</span>
                {u.status === "actif" ? (
                  <span className="inline-block mt-1 ml-2 text-sm px-2 py-0.5 rounded-full border text-[var(--success)] border-[var(--success)]/30 bg-[var(--success)]/10">Actif</span>
                ) : u.invitationExpired ? (
                  <span className="inline-flex items-center gap-2 mt-1 ml-2">
                    <button type="button" onClick={() => void handleResendInvitation(u)} className="text-sm px-2 py-0.5 rounded-full border text-[var(--success)] border-[var(--success)]/30 bg-[var(--success)]/10 hover:bg-[var(--success)]/20">Renvoyer le lien</button>
                    <button type="button" onClick={() => void handleRemoveExpiredInvitation(u)} className="text-sm px-2 py-0.5 rounded-full border text-[var(--danger)] border-[var(--danger)]/30 bg-[var(--danger)]/10 hover:bg-[var(--danger)]/20">
                      Supprimer
                    </button>
                    {expiredInvitationToRemove === u.id && (
                      <span className="inline-flex items-center gap-2 text-sm text-[var(--danger)]">
                        Confirmer la suppression ?
                        <button type="button" onClick={() => void handleRemoveExpiredInvitation(u)} className="font-semibold underline">Oui</button>
                        <button type="button" onClick={() => setExpiredInvitationToRemove(null)} className="underline">Annuler</button>
                      </span>
                    )}
                  </span>
                ) : (
                  <span className="inline-block mt-1 ml-2 text-sm px-2 py-0.5 rounded-full border text-[var(--warning)] border-[var(--warning)]/30 bg-[var(--warning)]/10">En attente</span>
                )}
                <p className="text-[13px] text-[var(--text-muted)] mt-1 max-w-md">{ROLE_DESCRIPTIONS[resolved]}</p>
                {invitationNotice?.email === u.email.toLowerCase() && (
                  <p className="text-sm text-[var(--success)] mt-2">{invitationNotice.message}</p>
                )}
              </div>
              {canEditRole || (access.canDeleteUsers && !isSelf) ? (
                <div className="flex items-center gap-3">
                  {canEditRole && (
                    <select
                      value={resolved}
                      onChange={(event) => void handleRoleChange(u.id, event.target.value as AdminRole)}
                      className="bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-lg px-2 py-1 text-sm"
                      aria-label={`Modifier le rôle de ${u.email}`}
                    >
                      {roleOptions.map((option) => (
                        <option key={option} value={option}>{ROLE_LABELS[option]}</option>
                      ))}
                    </select>
                  )}
                  {access.canDeleteUsers && !isSelf && (
                    <button onClick={() => handleDelete(u.id)} className="text-sm text-[var(--danger)] hover:text-[var(--danger-hover)] transition-colors">Supprimer</button>
                  )}
                </div>
              ) : (
                <span className="text-[13px] text-[var(--text-muted)]">{isSelf ? "Vous" : "Modification réservée aux administrateurs"}</span>
              )}
            </div>
          );
        })}
      </div>
      {pendingRoleChange && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-md">
          <div className="bg-[var(--bg-surface)] p-8 rounded-2xl shadow-2xl max-w-sm w-full border border-[var(--border-medium)]">
            <h2 className="text-lg font-semibold text-[var(--text-primary)] mb-2">Confirmer le changement</h2>
            <p className="text-sm text-[var(--text-muted)] mb-5">
              Entrez le mot de passe de votre compte pour modifier le rôle de {pendingRoleChange.username}.
            </p>
            <form onSubmit={confirmRoleChange} className="space-y-4">
              <input
                type="password"
                value={reauthPassword}
                onChange={(event) => setReauthPassword(event.target.value)}
                placeholder="Votre mot de passe"
                required
                autoFocus
                autoComplete="current-password"
                className="w-full bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-[var(--accent-purple)]"
              />
              {reauthError && <p className="text-sm text-[var(--danger)] bg-[var(--danger)]/10 px-3 py-2 rounded-lg">{reauthError}</p>}
              <div className="flex gap-3">
                <button type="button" onClick={() => setPendingRoleChange(null)} className="flex-1 border border-[var(--border-subtle)] text-[var(--text-secondary)] rounded-xl py-2.5 text-sm font-medium">Annuler</button>
                <button type="submit" disabled={reauthLoading} className="flex-1 bg-[var(--accent-purple)] text-white rounded-xl py-2.5 text-sm font-semibold disabled:opacity-50">
                  {reauthLoading ? "Vérification..." : "Confirmer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {pendingDelete && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-md">
          <div className="bg-[var(--bg-surface)] p-8 rounded-2xl shadow-2xl max-w-sm w-full border border-[var(--border-medium)]">
            {deleteStep === "password" ? (
              <>
                <h2 className="text-lg font-semibold text-[var(--text-primary)] mb-2">Vérifier votre identité</h2>
                <p className="text-sm text-[var(--text-muted)] mb-5">Entrez le mot de passe du compte Super Admin avant de continuer.</p>
                <form onSubmit={confirmDeletePassword} className="space-y-4">
                  <input
                    type="password"
                    value={deletePassword}
                    onChange={(event) => setDeletePassword(event.target.value)}
                    placeholder="Votre mot de passe"
                    required
                    autoFocus
                    autoComplete="current-password"
                    className="w-full bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-[var(--accent-purple)]"
                  />
                  {deleteError && <p className="text-sm text-[var(--danger)] bg-[var(--danger)]/10 px-3 py-2 rounded-lg">{deleteError}</p>}
                  <div className="flex gap-3">
                    <button type="button" onClick={() => setPendingDelete(null)} className="flex-1 border border-[var(--border-subtle)] text-[var(--text-secondary)] rounded-xl py-2.5 text-sm font-medium">Annuler</button>
                    <button type="submit" disabled={deletePasswordLoading} className="flex-1 bg-[var(--accent-purple)] text-white rounded-xl py-2.5 text-sm font-semibold disabled:opacity-50">{deletePasswordLoading ? "Vérification..." : "Continuer"}</button>
                  </div>
                </form>
              </>
            ) : (
              <>
                <h2 className="text-lg font-semibold text-[var(--text-primary)] mb-2">Supprimer ce compte ?</h2>
                <p className="text-sm text-[var(--text-muted)] mb-5">Cette action supprimera définitivement le compte <strong className="text-[var(--text-primary)]">{pendingDelete.email}</strong>. Cette action est irréversible.</p>
                <div className="flex gap-3">
                  <button type="button" onClick={() => setPendingDelete(null)} className="flex-1 border border-[var(--border-subtle)] text-[var(--text-secondary)] rounded-xl py-2.5 text-sm font-medium">Annuler</button>
                  <button type="button" onClick={() => void confirmDelete()} disabled={deleteLoading} className="flex-1 bg-red-600 text-white rounded-xl py-2.5 text-sm font-semibold hover:bg-red-500 disabled:opacity-50">{deleteLoading ? "Suppression..." : "Supprimer définitivement"}</button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
