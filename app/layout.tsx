"use client";
import { useState, useRef, useEffect, useCallback } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Session } from "@supabase/supabase-js";
import { adminFetch } from "@/lib/api";
import { AccessProvider, useAccess } from "@/lib/access";
import { Geist } from "next/font/google";
import "./globals.css";

const geist = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const SAVED_SESSIONS_KEY = "cey-admin-saved-sessions";
const SESSION_MAX_AGE = 7 * 24 * 60 * 60 * 1000;

type SavedSession = { email: string; expiresAt: number };
type ContactMessage = { lu: boolean };

const nav = [
  { href: "/", label: "Tableau de bord", icon: "/icones/tableau_de_bord.png", keywords: ["accueil", "home", "dashboard", "statistiques", "résumé"] },
  { href: "/annonces", label: "Annonces", icon: "/icones/annonces.png", keywords: ["publier", "publication", "news", "nouvelles", "communiqués", "actualités"] },
  { href: "/evenements", label: "Événements", icon: "/icones/évènement.png", keywords: ["calendrier", "event", "date", "réunion", "rencontre", "culte", "programme"] },
  { href: "/pasteurs", label: "Pasteurs", icon: "/icones/pasteurs.png", keywords: ["clergé", "responsable", "leader", "dirigeants", "équipe", "serviteurs", "ministres"] },
  { href: "/messages", label: "Messages", icon: "/icones/message.png", keywords: ["contact", "email", "courrier", "boîte de réception", "requêtes", "messages reçus"] },
  { href: "/infos-contact", label: "Infos contact", icon: "/icones/info_contact.png", keywords: ["téléphone", "adresse", "horaires", "mail", "contactez-nous", "coordonnées"] },
  { href: "/localisation", label: "Localisation", icon: "/icones/localisation.png", keywords: ["carte", "map", "adresse", "lieu", "gps", "itinéraire", "position", "annexe", "principale", "paroisse", "chapelle"] },
  { href: "/structures", label: "Structures", icon: "/icones/structures.png", keywords: ["département", "organisation", "groupe", "ministères", "départements", "groupes", "jeunesse", "femmes", "hommes", "asc", "jad", "denad", "mehb"] },
  { href: "/hero-image", label: "Image à la une", icon: "/icones/image_a_la_une.png", keywords: ["bannière", "photo", "header", "accueil image", "couverture", "carrousel", "slider"] },
  { href: "/construction", label: "Construction", icon: "/icones/construction.png", keywords: ["chantier", "travaux", "bâtiment", "temple", "projet", "futur", "évolution", "photos chantier"] },
  { href: "/programme", label: "Programme", icon: "/icones/programme.png", keywords: ["planning", "horaire", "semaine", "activités", "agenda", "récurrent"] },
  { href: "/utilisateurs", label: "Utilisateurs", icon: "/icones/utilisateurs.png", keywords: ["admin", "compte", "rôle", "gestion", "administrateurs", "membres", "accès", "sécurité", "mot de passe"] },
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  if (pathname === "/login" || pathname === "/login/activation") {
    return (
      <html lang="fr" className={geist.variable}>
        <body>{children}</body>
      </html>
    );
  }

  return (
    <html lang="fr" className={geist.variable}>
      <body>
        <AccessProvider>
          <AppShell>{children}</AppShell>
        </AccessProvider>
      </body>
    </html>
  );
}

function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const access = useAccess();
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

  useEffect(() => {
    const shouldRestoreSwitch =
      searchParams.get("return") === "switch" ||
      sessionStorage.getItem("cey-password-reset-return") === "switch";
    if (!shouldRestoreSwitch) return;

    const resetEmail = sessionStorage.getItem("cey-password-reset-email");
    sessionStorage.removeItem("cey-password-reset-return");
    if (!resetEmail) return;

    setAccountMode("switch");
    setAccountEmail(resetEmail);
    setAccountPassword("");
    setAccountError("");
    setShowAddAccountModal(true);
    sessionStorage.removeItem("cey-password-reset-email");
    router.replace("/");
  }, [router, searchParams]);

  function readSavedSessions(): SavedSession[] {
    if (typeof window === "undefined") return [];
    try {
      const saved = JSON.parse(localStorage.getItem(SAVED_SESSIONS_KEY) || "[]");
      if (!Array.isArray(saved)) return [];
      if (saved.some((item) => item?.session?.access_token || item?.session?.refresh_token)) {
        localStorage.removeItem(SAVED_SESSIONS_KEY);
        return [];
      }
      return saved.filter((item): item is SavedSession => Boolean(item?.email && item?.expiresAt));
    } catch {
      return [];
    }
  }

  function saveSession(session: Session, savedAt: number) {
    const email = session.user.email;
    if (!email) return;
    const next = [
      ...readSavedSessions().filter((item) => item.email !== email),
      { email, expiresAt: savedAt + SESSION_MAX_AGE },
    ];
    localStorage.setItem(SAVED_SESSIONS_KEY, JSON.stringify(next));
    setSavedSessions(next);
  }

  // Fetch unread messages
  useEffect(() => {
    async function fetchUnread() {
      try {
        const res = await adminFetch("/api/admin/messages-contact");
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data)) {
            const unread = data.filter((message: ContactMessage) => !message.lu).length;
            setUnreadCount(unread);
          }
        }
      } catch (e) {
        console.error("Failed to fetch unread messages", e);
      }
    }
    fetchUnread();
    
    const interval = setInterval(fetchUnread, 60000);
    return () => clearInterval(interval);
  }, [pathname]); // Refresh when navigating

  // Helper to apply theme colors
  function applyAccentColor(colorName: string) {
    const colors: Record<string, { main: string, light: string, glow: string }> = {
      purple: { main: '#7c3aed', light: '#a78bfa', glow: 'rgba(124, 58, 237, 0.25)' },
      blue: { main: '#3b82f6', light: '#93c5fd', glow: 'rgba(59, 130, 246, 0.25)' },
      green: { main: '#22c55e', light: '#86efac', glow: 'rgba(34, 197, 94, 0.25)' },
      orange: { main: '#f97316', light: '#fdba74', glow: 'rgba(249, 115, 22, 0.25)' },
      pink: { main: '#ec4899', light: '#f9a8d4', glow: 'rgba(236, 72, 153, 0.25)' },
    };
    const c = colors[colorName] || colors.purple;
    document.documentElement.style.setProperty('--accent-purple', c.main);
    document.documentElement.style.setProperty('--accent-purple-light', c.light);
    document.documentElement.style.setProperty('--accent-purple-glow', c.glow);
  }

  // Fetch current user details
  useEffect(() => {
    async function fetchUser() {
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();
      const user = session?.user;
      if (user?.email) {
        setUserEmail(user.email);
        
        if (user.user_metadata?.display_name) {
          setUserName(user.user_metadata.display_name);
        } else {
          // Fallback if not set, and show modal
          const namePart = user.email.split("@")[0];
          setUserName(namePart.charAt(0).toUpperCase() + namePart.slice(1));
          setShowNameModal(true);
        }

        // Apply visual theme
        if (user.user_metadata?.accent_color) {
          applyAccentColor(user.user_metadata.accent_color);
        }

        // Apply notification settings
        if (user.user_metadata?.notif_new_message !== undefined) {
          setShowBadge(user.user_metadata.notif_new_message);
        }
      }
    }
    fetchUser();
  }, []);

  // Listen for settings page updates
  useEffect(() => {
    function handleUserUpdated() {
      async function refetch() {
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();
        if (user?.email) {
          setUserEmail(user.email);
          if (user.user_metadata?.display_name) {
            setUserName(user.user_metadata.display_name);
          }
          if (user.user_metadata?.accent_color) {
            applyAccentColor(user.user_metadata.accent_color);
          }
          if (user.user_metadata?.notif_new_message !== undefined) {
            setShowBadge(user.user_metadata.notif_new_message);
          }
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
      const { error } = await supabase.auth.updateUser({
        data: { display_name: newNameInput.trim() }
      });
      if (error) throw error;
      setUserName(newNameInput.trim());
      setShowNameModal(false);
    } catch (e) {
      console.error("Error saving username:", e);
      alert("Erreur lors de l'enregistrement du nom.");
    } finally {
      setIsSavingName(false);
    }
  }

  // Close user menu on click outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const visibleNav = nav.filter((item) => item.href !== "/utilisateurs" || access.canManageUsers);

  useEffect(() => {
    if (access.ready && !access.canManageUsers && pathname === "/utilisateurs") {
      router.replace("/");
    }
  }, [access.ready, access.canManageUsers, pathname, router]);

  // Filter nav items based on search query
  const filteredNav = searchQuery.trim()
    ? visibleNav.filter((item) => {
        const q = searchQuery.toLowerCase();
        return (
          item.label.toLowerCase().includes(q) ||
          item.href.toLowerCase().includes(q) ||
          item.keywords.some((kw) => kw.toLowerCase().includes(q))
        );
      })
    : [];

  const showResults = searchFocused && searchQuery.trim().length > 0;

  // Close on click outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Keyboard shortcut: Ctrl+K to focus search
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  const navigateToResult = useCallback((href: string) => {
    router.push(href);
    setSearchQuery("");
    setSearchFocused(false);
    inputRef.current?.blur();
  }, [router]);

  function handleSearchKeyDown(e: React.KeyboardEvent) {
    if (!showResults || filteredNav.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % filteredNav.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + filteredNav.length) % filteredNav.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      navigateToResult(filteredNav[selectedIndex].href);
    } else if (e.key === "Escape") {
      setSearchFocused(false);
      inputRef.current?.blur();
    }
  }

  async function handleLogout() {
    const supabase = createClient();
    setAccountEmail("");
    setAccountPassword("");
    await supabase.auth.signOut({ scope: "local" });
    localStorage.removeItem(SAVED_SESSIONS_KEY);
    sessionStorage.removeItem("cey-admin-role");
    router.push("/login");
  }

  async function handleAddAccount(e: React.FormEvent) {
    e.preventDefault();
    setIsSigningInAccount(true);
    setAccountError("");

    const supabase = createClient();
    const { data: { session: currentSession } } = await supabase.auth.getSession();
    // eslint-disable-next-line react-hooks/purity
    if (currentSession) saveSession(currentSession, Date.now());
    const response = await fetch(
      `${process.env.NEXT_PUBLIC_CEY_WEBSITE_URL ?? "http://localhost:3000"}/api/admin/login`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: accountEmail, password: accountPassword }),
      }
    );
    const data = await response.json().catch(() => null);
    if (!response.ok || !data?.session) {
      setAccountError(data?.error || "Email ou mot de passe incorrect.");
      setIsSigningInAccount(false);
      return;
    }

    const { error: sessionError } = await supabase.auth.setSession(data.session);
    if (sessionError) {
      setAccountError("La session n'a pas pu être ouverte. Réessayez.");
      setIsSigningInAccount(false);
      return;
    }

    const { data: { session: newSession } } = await supabase.auth.getSession();
    // eslint-disable-next-line react-hooks/purity
    if (newSession) saveSession(newSession, Date.now());
    setShowAddAccountModal(false);
    window.location.reload();
  }

  async function handleSwitchAccount(saved: SavedSession) {
    const supabase = createClient();
    const { data: { session: currentSession } } = await supabase.auth.getSession();
    // eslint-disable-next-line react-hooks/purity
    if (currentSession) saveSession(currentSession, Date.now());

    setAccountMode("switch");
    setAccountEmail(saved.email);
    setAccountPassword("");
    setAccountError("");
    setShowAddAccountModal(true);
  }

  return (
    <>
        <div className="layout-shell">
          {/* ── Sidebar ── */}
          <aside className="sidebar">
            <div className="sidebar-header">
              <img src="/icones/CEY.jpg" alt="Logo CEY" className="sidebar-logo w-12 h-12 rounded-full object-cover p-0" />
              <span className="sidebar-title">CEY Admin</span>
            </div>
            <nav className="sidebar-nav">
              {visibleNav.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`sidebar-link ${pathname === item.href ? "active" : ""}`}
                >
                  <span className="sidebar-link-icon flex items-center justify-center">
                    <img src={item.icon} alt="" className="w-9 h-9 object-contain" />
                  </span>
                  <span>{item.label}</span>
                </Link>
              ))}
            </nav>
            <div className="sidebar-footer">
              <button onClick={handleLogout} className="sidebar-logout">
                <span className="sidebar-link-icon flex items-center justify-center">
                  <img src="/icones/déconnexion.png" alt="" className="w-9 h-9 object-contain" />
                </span>
                <span>Déconnexion</span>
              </button>
            </div>
          </aside>

          {/* ── Main Area ── */}
          <div className="main-content">
            {/* ── Top Bar ── */}
            <header className="topbar">
              {/* ── Smart Search ── */}
              <div className="topbar-search" ref={searchRef}>
                <span className="topbar-search-icon flex items-center justify-center">
                  <img src="/icones/recherche.png" alt="" className="w-5 h-5 object-contain opacity-50" />
                </span>
                <input
                  ref={inputRef}
                  type="text"
                  placeholder="Rechercher une page… (Ctrl+K)"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSelectedIndex(0);
                  }}
                  onFocus={() => setSearchFocused(true)}
                  onKeyDown={handleSearchKeyDown}
                />
                {/* Shortcut badge */}
                {!searchFocused && (
                  <span className="search-shortcut-badge">Ctrl+K</span>
                )}

                {/* ── Search Results Dropdown ── */}
                {showResults && (
                  <div className="search-dropdown">
                    {filteredNav.length === 0 ? (
                      <div className="search-no-results">
                        <span className="text-[var(--text-muted)]">Aucun résultat pour</span>
                        <span className="text-[var(--accent-purple-light)] font-medium ml-1">&quot;{searchQuery}&quot;</span>
                      </div>
                    ) : (
                      <>
                        <div className="search-results-header">
                          <span>Pages</span>
                          <span className="search-results-count">{filteredNav.length} résultat{filteredNav.length > 1 ? "s" : ""}</span>
                        </div>
                        {filteredNav.map((item, index) => (
                          <button
                            key={item.href}
                            className={`search-result-item ${index === selectedIndex ? "selected" : ""}`}
                            onClick={() => navigateToResult(item.href)}
                            onMouseEnter={() => setSelectedIndex(index)}
                          >
                            <div className="search-result-icon">
                              <img src={item.icon} alt="" className="w-5 h-5 object-contain" />
                            </div>
                            <div className="search-result-text">
                              <span className="search-result-label">{item.label}</span>
                              <span className="search-result-path">{item.href}</span>
                            </div>
                            {index === selectedIndex && (
                              <span className="search-result-enter">Entrée ↵</span>
                            )}
                          </button>
                        ))}
                      </>
                    )}
                  </div>
                )}
              </div>

              <div className="topbar-right">
                <button className="topbar-notification" title="Notifications" onClick={() => router.push("/messages")}>
                  <div className="relative inline-flex">
                    <img src="/icones/notification.png" alt="Notifications" className="w-8 h-8 object-contain" />
                    {showBadge && unreadCount > 0 && (
                      <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white shadow-sm ring-2 ring-[var(--bg-surface)]">
                        {unreadCount > 99 ? '99+' : unreadCount}
                      </span>
                    )}
                  </div>
                </button>
                <div className="topbar-user-container relative" ref={userMenuRef}>
                  <button 
                    className="topbar-user flex items-center gap-2 cursor-pointer border-none bg-transparent"
                    onClick={() => setUserMenuOpen(!userMenuOpen)}
                  >
                    <img src="/icones/utilisateur.png" alt="" className="w-8 h-8 object-contain" />
                    <span className="topbar-user-name">{userName}</span>
                    <span className={`topbar-user-chevron transition-transform duration-200 ${userMenuOpen ? "rotate-180" : "rotate-0"}`}>▾</span>
                  </button>

                  {/* ── User Dropdown ── */}
                  {userMenuOpen && (
                    <div className="absolute right-0 top-full mt-2 w-56 bg-[var(--bg-surface)] border border-[var(--border-medium)] rounded-xl shadow-xl overflow-hidden z-50 animate-fade-in backdrop-blur-xl">
                      <div className="p-4 border-b border-[var(--border-subtle)] bg-[var(--bg-card)]">
                        <p className="text-sm font-semibold text-[var(--text-primary)]">{userName}</p>
                        <p className="text-xs text-[var(--text-muted)] truncate mt-0.5">{userEmail || "admin@cey.com"}</p>
                        <p className="text-[11px] text-[var(--text-secondary)] mt-1">{access.label}</p>
                      </div>
                      <div className="p-2">
                        {savedSessions
                          .filter((saved) => saved.email !== userEmail)
                          .map((saved) => (
                            <button
                              key={saved.email}
                              onClick={() => {
                                setUserMenuOpen(false);
                                void handleSwitchAccount(saved);
                              }}
                              className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] rounded-lg transition-colors cursor-pointer border-none bg-transparent text-left"
                            >
                              <img src="/icones/utilisateur.png" alt="" className="w-5 h-5 object-contain" />
                              <span className="truncate">{saved.email}</span>
                            </button>
                          ))}
                        <button
                          onClick={() => {
                            setUserMenuOpen(false);
                            setAccountMode("add");
                            setAccountEmail("");
                            setAccountPassword("");
                            setAccountError("");
                            setShowAddAccountModal(true);
                          }}
                          className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] rounded-lg transition-colors cursor-pointer border-none bg-transparent text-left font-medium"
                        >
                          <span className="w-5 h-5 flex items-center justify-center text-lg leading-none">+</span>
                          <span>Ajouter un compte</span>
                        </button>
                        <button 
                          onClick={handleLogout} 
                          className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-red-500 hover:bg-red-500/10 rounded-lg transition-colors cursor-pointer border-none bg-transparent text-left font-medium"
                        >
                          <img src="/icones/déconnexion.png" alt="" className="w-5 h-5 object-contain" />
                          <span>Se déconnecter</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
                <button className="topbar-settings" title="Paramètres" onClick={() => pathname === "/parametres" ? router.back() : router.push("/parametres")}>
                  <img src="/icones/parametre.png" alt="Paramètres" className="w-8 h-8 object-contain" />
                </button>
              </div>
            </header>

            {/* ── Page Content ── */}
            <div className="main-content-inner">
              {access.ready && access.role === "lecteur" && (
                <p className="text-xs text-[var(--text-muted)] mb-4">Mode lecture : vous pouvez consulter le contenu, sans le modifier.</p>
              )}
              {access.ready && access.role === "editeur" && (
                <p className="text-xs text-[var(--text-muted)] mb-4">Mode éditeur : vous pouvez écrire et mettre à jour, sans supprimer ni gérer les comptes.</p>
              )}
              {children}
            </div>
          </div>
        </div>

        {/* ── Initial Username Modal ── */}
        {showNameModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-md">
            <div className="bg-[var(--bg-surface)] p-8 rounded-2xl shadow-2xl max-w-sm w-full border border-[var(--border-medium)]">
              <h3 className="text-xl font-bold text-[var(--text-primary)] mb-2">Bienvenue !</h3>
              <p className="text-sm text-[var(--text-muted)] mb-6">
                Veuillez choisir un nom d&apos;utilisateur qui sera affiché sur votre profil d&apos;administration.
              </p>
              <div className="mb-6">
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-2 uppercase tracking-wider">
                  Nom d&apos;utilisateur
                </label>
                <input
                  type="text"
                  value={newNameInput}
                  onChange={(e) => setNewNameInput(e.target.value)}
                  placeholder="Ex: Pasteur Jean..."
                  className="w-full px-4 py-3 rounded-xl bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-purple)] transition-colors"
                  autoFocus
                  onKeyDown={(e) => e.key === 'Enter' && handleSaveName()}
                />
              </div>
              <button
                onClick={handleSaveName}
                disabled={isSavingName || !newNameInput.trim()}
                className="w-full bg-[var(--accent-purple)] hover:bg-[var(--accent-hover)] text-[#111] font-semibold py-3 rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSavingName ? "Enregistrement..." : "Enregistrer et continuer"}
              </button>
            </div>
          </div>
        )}

        {showAddAccountModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-md">
            <div className="bg-[var(--bg-surface)] p-8 rounded-2xl shadow-2xl max-w-sm w-full border border-[var(--border-medium)]">
              <h3 className="text-xl font-bold text-[var(--text-primary)] mb-2">{accountMode === "switch" ? "Changer de compte" : "Ajouter un compte"}</h3>
              <p className="text-sm text-[var(--text-muted)] mb-6">
                {accountMode === "switch" ? "Confirmez le mot de passe de ce compte pour continuer." : "Connectez-vous avec l'email et le mot de passe d'un compte existant."}
              </p>
              <form onSubmit={handleAddAccount} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">Email</label>
                  <input
                    type="email"
                    value={accountEmail}
                    onChange={(e) => setAccountEmail(e.target.value)}
                    required
                    readOnly={accountMode === "switch"}
                    autoComplete="email"
                    className="w-full bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-[var(--accent-purple)]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">Mot de passe</label>
                  <input
                    type="password"
                    value={accountPassword}
                    onChange={(e) => setAccountPassword(e.target.value)}
                    required
                    autoComplete="current-password"
                    className="w-full bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-[var(--accent-purple)]"
                  />
                </div>
                {accountError && <p className="text-sm text-[#f87171] bg-[#f87171]/10 px-3 py-2 rounded-lg">{accountError}</p>}
                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddAccountModal(false)}
                    className="flex-1 border border-[var(--border-subtle)] text-[var(--text-secondary)] rounded-xl py-2.5 text-sm font-medium hover:bg-[var(--bg-surface-hover)] transition-colors"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={isSigningInAccount || !accountEmail.trim() || !accountPassword}
                    className="flex-1 bg-[var(--accent-purple)] text-white rounded-xl py-2.5 text-sm font-semibold hover:bg-[var(--accent-hover)] transition-colors disabled:opacity-50"
                  >
                    {isSigningInAccount ? "Connexion..." : accountMode === "switch" ? "Changer de compte" : "Se connecter"}
                  </button>
                </div>
                {accountMode === "switch" && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddAccountModal(false);
                      sessionStorage.setItem("cey-password-reset-email", accountEmail.trim().toLowerCase());
                      sessionStorage.setItem("cey-password-reset-return", "switch");
                      window.location.href = "/login?reset=1&return=switch";
                    }}
                    className="w-full text-center text-sm text-[var(--accent-purple-light)] hover:underline"
                  >
                    Mot de passe oublié ?
                  </button>
                )}
              </form>
            </div>
          </div>
        )}
    </>
  );
}
