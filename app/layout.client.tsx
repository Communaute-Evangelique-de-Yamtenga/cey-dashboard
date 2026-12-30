"use client";
import { useState, useRef, useEffect, useCallback } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Session } from "@supabase/supabase-js";
import { adminFetch } from "@/lib/api";
import { AccessProvider, useAccess } from "@/lib/access";
import { applyAccentColor } from "@/lib/accent";
import { nav } from "@/components/shell/nav";
import { Sidebar } from "@/components/shell/Sidebar";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { FormError, Input } from "@/components/ui/Field";
import { Icon } from "@/components/ui/Icon";
import { ToastProvider, useToast } from "@/components/ui/Toast";

const SAVED_SESSIONS_KEY = "cey-admin-saved-sessions";
const SESSION_MAX_AGE = 7 * 24 * 60 * 60 * 1000;

type SavedSession = { email: string; expiresAt: number };
type ContactMessage = { lu: boolean };


export default function ClientLayout({ children, nonce }: { children: React.ReactNode; nonce: string }) {
  const pathname = usePathname();

  if (pathname === "/login" || pathname === "/login/activation") {
    return <>{children}</>;
  }

  return (
    <AccessProvider>
      <ToastProvider>
        <AppShell nonce={nonce}>{children}</AppShell>
      </ToastProvider>
    </AccessProvider>
  );
}

function AppShell({ children, nonce }: { children: React.ReactNode; nonce: string }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const access = useAccess();
  const toast = useToast();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);
  const [userName, setUserName] = useState("Admin");
  const [userEmail, setUserEmail] = useState("");
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [showBadge, setShowBadge] = useState(true);
  const [showNameModal, setShowNameModal] = useState(false);
  const [newNameInput, setNewNameInput] = useState("");
  const [isSavingName, setIsSavingName] = useState(false);
  const [showAddAccountModal, setShowAddAccountModal] = useState(false);
  const [accountEmail, setAccountEmail] = useState("");
  const [accountPassword, setAccountPassword] = useState("");
  const [accountError, setAccountError] = useState("");
  const [isSigningInAccount, setIsSigningInAccount] = useState(false);
  const [accountMode, setAccountMode] = useState<"add" | "switch">("add");
  const [savedSessions, setSavedSessions] = useState<SavedSession[]>(readSavedSessions);
  const searchRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  void nonce;

  useEffect(() => {
    const shouldRestoreSwitch = searchParams.get("return") === "switch" || sessionStorage.getItem("cey-password-reset-return") === "switch";
    if (!shouldRestoreSwitch) return;
    const resetEmail = sessionStorage.getItem("cey-password-reset-email");
    sessionStorage.removeItem("cey-password-reset-return");
    if (!resetEmail) return;
    setAccountMode("switch"); setAccountEmail(resetEmail); setAccountPassword(""); setAccountError(""); setShowAddAccountModal(true);
    sessionStorage.removeItem("cey-password-reset-email");
    router.replace("/");
  }, [router, searchParams]);

  function readSavedSessions(): SavedSession[] {
    if (typeof window === "undefined") return [];
    try {
      const saved = JSON.parse(localStorage.getItem(SAVED_SESSIONS_KEY) || "[]");
      if (!Array.isArray(saved)) return [];
      if (saved.some((item) => item?.session?.access_token || item?.session?.refresh_token)) { localStorage.removeItem(SAVED_SESSIONS_KEY); return []; }
      return saved.filter((item): item is SavedSession => Boolean(item?.email && item?.expiresAt));
    } catch { return []; }
  }

  function saveSession(session: Session, savedAt: number) {
    const email = session.user.email;
    if (!email) return;
    const next = [...readSavedSessions().filter((item) => item.email !== email), { email, expiresAt: savedAt + SESSION_MAX_AGE }];
    localStorage.setItem(SAVED_SESSIONS_KEY, JSON.stringify(next));
    setSavedSessions(next);
  }

  useEffect(() => {
    async function fetchUnread() {
      try {
        const res = await adminFetch("/api/admin/messages-contact");
        if (res.ok) { const data = await res.json(); if (Array.isArray(data)) setUnreadCount(data.filter((m: ContactMessage) => !m.lu).length); }
      } catch (e) { console.error("Failed to fetch unread messages", e); }
    }
    fetchUnread();
    const interval = setInterval(fetchUnread, 60000);
    return () => clearInterval(interval);
  }, [pathname]);

  useEffect(() => {
    function handleMessageRead(e: Event) {
      const { lu } = (e as CustomEvent<{ lu: boolean }>).detail;
      setUnreadCount((prev) => lu ? Math.max(0, prev - 1) : prev + 1);
    }
    window.addEventListener("message-read", handleMessageRead);
    return () => window.removeEventListener("message-read", handleMessageRead);
  }, []);

  useEffect(() => {
    async function fetchUser() {
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();
      const user = session?.user;
      if (user?.email) {
        setUserEmail(user.email);
        if (user.user_metadata?.display_name) { setUserName(user.user_metadata.display_name); }
        else { const n = user.email.split("@")[0]; setUserName(n.charAt(0).toUpperCase() + n.slice(1)); setShowNameModal(true); }
        if (user.user_metadata?.accent_color) applyAccentColor(user.user_metadata.accent_color);
        if (user.user_metadata?.notif_new_message !== undefined) setShowBadge(user.user_metadata.notif_new_message);
      }
    }
    fetchUser();
  }, []);

  useEffect(() => {
    function handleUserUpdated() {
      async function refetch() {
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();
        if (user?.email) {
          setUserEmail(user.email);
          if (user.user_metadata?.display_name) setUserName(user.user_metadata.display_name);
          if (user.user_metadata?.accent_color) applyAccentColor(user.user_metadata.accent_color);
          if (user.user_metadata?.notif_new_message !== undefined) setShowBadge(user.user_metadata.notif_new_message);
        }
      }
      refetch();
    }
    window.addEventListener("user-updated", handleUserUpdated);
    return () => window.removeEventListener("user-updated", handleUserUpdated);
  }, []);

  async function handleSaveName() {
    if (!newNameInput.trim()) return;
    setIsSavingName(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ data: { display_name: newNameInput.trim() } });
      if (error) throw error;
      setUserName(newNameInput.trim()); setShowNameModal(false);
    } catch (e) { console.error("Error saving username:", e); toast("Le nom n'a pas pu être enregistré. Réessayez.", "error"); }
    finally { setIsSavingName(false); }
  }

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) { if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) setUserMenuOpen(false); }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const visibleNav = nav.filter((item) => item.href !== "/utilisateurs" || access.canManageUsers);

  useEffect(() => {
    if (access.ready && !access.canManageUsers && pathname === "/utilisateurs") router.replace("/");
  }, [access.ready, access.canManageUsers, pathname, router]);

  const filteredNav = searchQuery.trim()
    ? visibleNav.filter((item) => { const q = searchQuery.toLowerCase(); return item.label.toLowerCase().includes(q) || item.href.toLowerCase().includes(q) || item.keywords.some((kw) => kw.toLowerCase().includes(q)); })
    : [];

  const showResults = searchFocused && searchQuery.trim().length > 0;

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) { if (searchRef.current && !searchRef.current.contains(e.target as Node)) setSearchFocused(false); }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) { if ((e.ctrlKey || e.metaKey) && e.key === "k") { e.preventDefault(); inputRef.current?.focus(); } }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  const navigateToResult = useCallback((href: string) => {
    router.push(href); setSearchQuery(""); setSearchFocused(false); inputRef.current?.blur();
  }, [router]);

  function handleSearchKeyDown(e: React.KeyboardEvent) {
    if (!showResults || filteredNav.length === 0) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setSelectedIndex((prev) => (prev + 1) % filteredNav.length); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setSelectedIndex((prev) => (prev - 1 + filteredNav.length) % filteredNav.length); }
    else if (e.key === "Enter") { e.preventDefault(); navigateToResult(filteredNav[selectedIndex].href); }
    else if (e.key === "Escape") { setSearchFocused(false); inputRef.current?.blur(); }
  }

  async function handleLogout() {
    const supabase = createClient();
    setAccountEmail(""); setAccountPassword("");
    await supabase.auth.signOut({ scope: "local" });
    localStorage.removeItem(SAVED_SESSIONS_KEY);
    sessionStorage.removeItem("cey-admin-role");
    router.push("/login");
  }

  async function handleAddAccount(e: React.FormEvent) {
    e.preventDefault(); setIsSigningInAccount(true); setAccountError("");
    const supabase = createClient();
    const { data: { session: currentSession } } = await supabase.auth.getSession();
    if (currentSession) saveSession(currentSession, Date.now());
    const response = await fetch(`${process.env.NEXT_PUBLIC_CEY_WEBSITE_URL ?? "http://localhost:3000"}/api/admin/login`,
      { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: accountEmail, password: accountPassword }) });
    const data = await response.json().catch(() => null);
    if (!response.ok || !data?.session) { setAccountError(data?.error || "Email ou mot de passe incorrect."); setIsSigningInAccount(false); return; }
    const { error: sessionError } = await supabase.auth.setSession(data.session);
    if (sessionError) { setAccountError("La session n'a pas pu être ouverte. Réessayez."); setIsSigningInAccount(false); return; }
    const { data: { session: newSession } } = await supabase.auth.getSession();
    if (newSession) saveSession(newSession, Date.now());
    setShowAddAccountModal(false); window.location.reload();
  }

  async function handleSwitchAccount(saved: SavedSession) {
    const supabase = createClient();
    const { data: { session: currentSession } } = await supabase.auth.getSession();
    if (currentSession) saveSession(currentSession, Date.now());
    setAccountMode("switch"); setAccountEmail(saved.email); setAccountPassword(""); setAccountError(""); setShowAddAccountModal(true);
  }

  const menuItem = "flex min-h-11 w-full items-center gap-3 rounded-2xl px-3 text-left text-[15px] font-medium hover:bg-[var(--bg-surface-hover)]";
  const initial = userName.trim().charAt(0).toUpperCase() || "A";

  return (
    <>
      <div className="flex h-dvh overflow-hidden">
        <Sidebar
          items={visibleNav}
          pathname={pathname}
          unread={showBadge ? unreadCount : 0}
          open={menuOpen}
          onClose={() => setMenuOpen(false)}
          onLogout={handleLogout}
        />

        <div className="main-content">
          <header className="sticky top-0 z-30 flex h-18 items-center gap-3 border-b border-[var(--border-subtle)] bg-white px-4 sm:px-6 lg:px-12">
            <button type="button" onClick={() => setMenuOpen(true)} aria-label="Ouvrir le menu" className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-[var(--brand)] text-white lg:hidden">
              <Icon name="menu" />
            </button>

            <div className="relative min-w-0 max-w-[420px] flex-1" ref={searchRef}>
              <Icon name="search" size={19} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                ref={inputRef}
                type="search"
                role="combobox"
                aria-label="Rechercher une page"
                aria-expanded={showResults}
                aria-controls="search-results"
                placeholder="Rechercher une page"
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setSelectedIndex(0); }}
                onFocus={() => setSearchFocused(true)}
                onKeyDown={handleSearchKeyDown}
                className="h-11 w-full rounded-full bg-[var(--bg-body)] pl-11 pr-4 text-[15px] placeholder:text-[var(--text-muted)]"
              />
              {!searchFocused && !searchQuery ? <kbd className="pointer-events-none absolute right-4 top-1/2 hidden -translate-y-1/2 font-sans text-[13px] text-[var(--text-muted)] md:block">Ctrl K</kbd> : null}
              {showResults && (
                <div id="search-results" role="listbox" className="absolute inset-x-0 top-full mt-2 animate-fade-in rounded-3xl bg-white p-2 shadow-[0_24px_60px_-12px_rgba(17,20,61,0.3)] max-sm:-left-14 max-sm:-right-14">
                  {filteredNav.length === 0 ? (
                    <p className="px-4 py-5 text-[15px] text-[var(--text-secondary)]">Aucune page pour « {searchQuery} »</p>
                  ) : filteredNav.map((item, index) => (
                    <button
                      key={item.href}
                      type="button"
                      role="option"
                      aria-selected={index === selectedIndex}
                      onClick={() => navigateToResult(item.href)}
                      onMouseEnter={() => setSelectedIndex(index)}
                      className={`flex min-h-12 w-full items-center gap-3 rounded-2xl px-4 text-left text-[15px] font-medium ${index === selectedIndex ? "bg-[var(--bg-surface-hover)]" : ""}`}
                    >
                      <Icon name={item.icon} size={21} className="text-[var(--accent-purple)]" />
                      {item.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="ml-auto flex flex-none items-center gap-2">
              <Link href="/messages" aria-label={unreadCount > 0 ? `Messages : ${unreadCount} non lu${unreadCount > 1 ? "s" : ""}` : "Messages"} className="relative flex h-11 w-11 items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)]">
                <Icon name="bell" size={23} />
                {showBadge && unreadCount > 0 && (
                  <span className="absolute right-0.5 top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--danger)] px-1 text-[11px] font-bold text-white ring-2 ring-white">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </Link>

              <div className="relative" ref={userMenuRef} onKeyDown={(e) => { if (e.key === "Escape") setUserMenuOpen(false); }}>
                <button type="button" aria-expanded={userMenuOpen} aria-label={`Compte de ${userName}`} onClick={() => setUserMenuOpen(!userMenuOpen)} className="flex min-h-11 items-center gap-2.5 rounded-full py-1 pl-1 pr-1 hover:bg-[var(--bg-surface-hover)] md:pr-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--accent-purple)] font-display text-base font-semibold text-white">{initial}</span>
                  <span className="hidden max-w-[160px] truncate text-[15px] font-medium md:block">{userName}</span>
                  <Icon name="chevron" size={16} className={`hidden transition-transform md:block ${userMenuOpen ? "rotate-180" : ""}`} />
                </button>
                {userMenuOpen && (
                  <div className="absolute right-0 top-full z-50 mt-2 w-[290px] animate-fade-in rounded-3xl bg-white p-2.5 shadow-[0_24px_60px_-12px_rgba(17,20,61,0.3)]">
                    <div className="border-b border-[var(--border-subtle)] px-3 pb-4 pt-2">
                      <p className="font-display text-lg font-semibold">{userName}</p>
                      <p className="truncate text-sm text-[var(--text-secondary)]">{userEmail}</p>
                      <p className="mt-2 inline-block rounded-full bg-[var(--bg-surface-hover)] px-3 py-1 text-[13px] font-medium text-[var(--accent-purple)]">{access.label}</p>
                    </div>
                    <div className="pt-2">
                      {savedSessions.filter((saved) => saved.email !== userEmail).map((saved) => (
                        <button key={saved.email} type="button" onClick={() => { setUserMenuOpen(false); void handleSwitchAccount(saved); }} className={menuItem}>
                          <Icon name="user" /><span className="truncate">{saved.email}</span>
                        </button>
                      ))}
                      <button type="button" onClick={() => { setUserMenuOpen(false); setAccountMode("add"); setAccountEmail(""); setAccountPassword(""); setAccountError(""); setShowAddAccountModal(true); }} className={menuItem}>
                        <Icon name="userAdd" />Ajouter un compte
                      </button>
                      <Link href="/parametres" onClick={() => setUserMenuOpen(false)} className={menuItem}><Icon name="settings" />Paramètres</Link>
                      <button type="button" onClick={handleLogout} className={`${menuItem} text-[var(--danger)]`}><Icon name="logout" />Se déconnecter</button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </header>

          <main className="main-content-inner">
            {access.ready && (access.role === "lecteur" || access.role === "editeur") && (
              <p className="mb-7 flex items-center gap-3 rounded-2xl bg-[var(--bg-surface-hover)] px-5 py-3.5 text-[15px] text-[var(--text-secondary)]">
                <Icon name="shield" size={21} className="text-[var(--accent-purple)]" />
                {access.role === "lecteur"
                  ? "Mode lecture : vous pouvez consulter le contenu, sans le modifier."
                  : "Mode éditeur : vous pouvez écrire et mettre à jour, sans supprimer ni gérer les comptes."}
              </p>
            )}
            {children}
          </main>
        </div>
      </div>

      <Dialog open={showNameModal} title="Bienvenue !" onClose={() => setShowNameModal(false)} dismissible={false}>
        <p className="mb-6 text-[15px] leading-relaxed text-[var(--text-secondary)]">Choisissez le nom qui sera affiché sur votre profil d&apos;administration.</p>
        <Input label="Nom d'utilisateur" value={newNameInput} onChange={(e) => setNewNameInput(e.target.value)} placeholder="Ex : Pasteur Jean" autoFocus onKeyDown={(e) => { if (e.key === "Enter") void handleSaveName(); }} />
        <Button onClick={handleSaveName} busy={isSavingName} disabled={!newNameInput.trim()} className="mt-6 w-full">{isSavingName ? "Enregistrement…" : "Enregistrer et continuer"}</Button>
      </Dialog>

      <Dialog open={showAddAccountModal} title={accountMode === "switch" ? "Changer de compte" : "Ajouter un compte"} onClose={() => setShowAddAccountModal(false)}>
        <p className="mb-6 text-[15px] leading-relaxed text-[var(--text-secondary)]">{accountMode === "switch" ? "Confirmez le mot de passe de ce compte pour continuer." : "Connectez-vous avec l'e-mail et le mot de passe d'un compte existant."}</p>
        <form onSubmit={handleAddAccount} className="space-y-5">
          <Input label="E-mail" type="email" value={accountEmail} onChange={(e) => setAccountEmail(e.target.value)} required readOnly={accountMode === "switch"} autoComplete="email" />
          <Input label="Mot de passe" type="password" value={accountPassword} onChange={(e) => setAccountPassword(e.target.value)} required autoComplete="current-password" />
          <FormError>{accountError}</FormError>
          <Button type="submit" busy={isSigningInAccount} disabled={!accountEmail.trim() || !accountPassword} className="w-full">
            {isSigningInAccount ? "Connexion…" : accountMode === "switch" ? "Changer de compte" : "Se connecter"}
          </Button>
          {accountMode === "switch" && (
            <button type="button" onClick={() => { setShowAddAccountModal(false); sessionStorage.setItem("cey-password-reset-email", accountEmail.trim().toLowerCase()); sessionStorage.setItem("cey-password-reset-return", "switch"); window.location.href = "/login?reset=1&return=switch"; }}
              className="min-h-11 w-full text-center text-[15px] font-medium text-[var(--accent-purple)] hover:underline">Mot de passe oublié ?</button>
          )}
        </form>
      </Dialog>
    </>
  );
}
