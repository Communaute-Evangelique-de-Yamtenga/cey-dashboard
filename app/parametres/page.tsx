"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

type AccentColor = "purple" | "blue" | "green" | "orange" | "pink";
type Lang = "fr" | "en";

const ACCENT_OPTIONS: { value: AccentColor; label: string; colorClass: string }[] = [
  { value: "purple", label: "Violet", colorClass: "bg-[#7c3aed]" },
  { value: "blue", label: "Bleu", colorClass: "bg-[#3b82f6]" },
  { value: "green", label: "Vert", colorClass: "bg-[#22c55e]" },
  { value: "orange", label: "Orange", colorClass: "bg-[#f97316]" },
  { value: "pink", label: "Rose", colorClass: "bg-[#ec4899]" },
];

const LANG_OPTIONS: { value: Lang; label: string }[] = [
  { value: "fr", label: "Français" },
  { value: "en", label: "English" },
];

export default function ParametresPage() {
  const supabase = createClient();
  const router = useRouter();

  /* ── States ── */
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Profile
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");

  // Security
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);

  // Appearance
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [accentColor, setAccentColor] = useState<AccentColor>("purple");

  // Notifications
  const [notifNewMessage, setNotifNewMessage] = useState(true);

  // Language
  const [language, setLanguage] = useState<Lang>("fr");

  /* ── Load user data ── */
  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setEmail(user.email || "");
        setDisplayName(user.user_metadata?.display_name || "");
        setTheme(user.user_metadata?.theme || "dark");
        setAccentColor(user.user_metadata?.accent_color || "purple");
        setNotifNewMessage(user.user_metadata?.notif_new_message !== false);
        setLanguage(user.user_metadata?.language || "fr");
      }
      setLoading(false);
    }
    load();
  }, []);

  function showSuccess(section: string) {
    setSuccess(section);
    setTimeout(() => setSuccess(null), 3000);
    // Notify layout to refresh user data
    window.dispatchEvent(new Event("user-updated"));
  }

  /* ── Save profile ── */
  async function saveProfile() {
    setSaving("profile");
    const { error } = await supabase.auth.updateUser({
      data: { display_name: displayName.trim() },
    });
    if (error) alert("Erreur : " + error.message);
    else showSuccess("profile");
    setSaving(null);
  }

  /* ── Change password ── */
  async function changePassword() {
    setPasswordError(null);
    if (!currentPassword) {
      setPasswordError("Veuillez saisir votre mot de passe actuel.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("Les mots de passe ne correspondent pas.");
      return;
    }
    if (newPassword.length < 6) {
      setPasswordError("Le mot de passe doit contenir au moins 6 caractères.");
      return;
    }
    setSaving("password");

    // 1. Verify current password by re-authenticating
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password: currentPassword,
    });
    if (signInError) {
      setPasswordError("Le mot de passe actuel est incorrect.");
      setSaving(null);
      return;
    }

    // 2. Update to new password
    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    });
    if (error) setPasswordError("Erreur : " + error.message);
    else {
      showSuccess("password");
      setPasswordError(null);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    }
    setSaving(null);
  }

  /* ── Save appearance ── */
  async function saveAppearance() {
    setSaving("appearance");
    const { error } = await supabase.auth.updateUser({
      data: { theme, accent_color: accentColor },
    });
    if (error) alert("Erreur : " + error.message);
    else showSuccess("appearance");
    setSaving(null);
  }

  /* ── Save notifications ── */
  async function saveNotifications() {
    setSaving("notifications");
    const { error } = await supabase.auth.updateUser({
      data: { notif_new_message: notifNewMessage },
    });
    if (error) alert("Erreur : " + error.message);
    else showSuccess("notifications");
    setSaving(null);
  }

  /* ── Save language ── */
  async function saveLanguage() {
    setSaving("language");
    const { error } = await supabase.auth.updateUser({
      data: { language },
    });
    if (error) alert("Erreur : " + error.message);
    else showSuccess("language");
    setSaving(null);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-[var(--accent-purple)] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto">
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mb-1">Paramètres</h1>
      <p className="text-sm text-[var(--text-muted)] mb-8">Gérez votre profil, la sécurité, l&apos;apparence et les préférences du tableau de bord.</p>

      {/* ── PROFIL ── */}
      <section className="settings-section">
        <div className="settings-section-header">
          <img src="/icones/utilisateur.png" alt="" className="w-6 h-6 object-contain" />
          <h2>Profil</h2>
        </div>
        <div className="settings-section-body">
          <div className="settings-field">
            <label>Adresse e-mail</label>
            <input type="email" value={email} disabled className="opacity-60 cursor-not-allowed" />
            <span className="settings-hint">L&apos;e-mail ne peut pas être modifié ici.</span>
          </div>
          <div className="settings-field">
            <label>Nom d&apos;utilisateur</label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Votre nom affiché..."
            />
          </div>
          <div className="settings-actions">
            <button onClick={saveProfile} disabled={saving === "profile"} className="settings-btn-primary">
              {saving === "profile" ? "Enregistrement..." : "Enregistrer le profil"}
            </button>
            {success === "profile" && <span className="settings-success">✓ Profil mis à jour</span>}
          </div>
        </div>
      </section>

      {/* ── SÉCURITÉ ── */}
      <section className="settings-section">
        <div className="settings-section-header">
          <img src="/icones/parametre.png" alt="" className="w-6 h-6 object-contain" />
          <h2>Sécurité</h2>
        </div>
        <div className="settings-section-body">
          <div className="settings-field">
            <label>Mot de passe actuel</label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>
          <div className="settings-field">
            <label>Nouveau mot de passe</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimum 6 caractères"
            />
          </div>
          <div className="settings-field">
            <label>Confirmer le nouveau mot de passe</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Retapez le nouveau mot de passe"
            />
          </div>
          {passwordError && (
            <p className="text-sm text-[#f87171]" role="alert">
              {passwordError}
            </p>
          )}
          <div className="settings-actions">
            <button onClick={changePassword} disabled={saving === "password"} className="settings-btn-primary">
              {saving === "password" ? "Modification..." : "Changer le mot de passe"}
            </button>
            {success === "password" && <span className="settings-success">✓ Mot de passe modifié</span>}
          </div>
        </div>
      </section>

      {/* ── APPARENCE ── */}
      <section className="settings-section">
        <div className="settings-section-header">
          <img src="/icones/apparence.png" alt="" className="w-6 h-6 object-contain" />
          <h2>Apparence</h2>
        </div>
        <div className="settings-section-body">
          <div className="settings-field">
            <label>Thème</label>
            <div className="flex gap-3 mt-1">
              <button
                className="settings-theme-btn active cursor-default pointer-events-none"
              >
                <span>🌙</span> Sombre
              </button>
            </div>
            <span className="settings-hint">Le thème sombre est défini par défaut pour cette interface.</span>
          </div>
          <div className="settings-field">
            <label>Couleur d&apos;accent</label>
            <div className="flex gap-3 mt-2">
              {ACCENT_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setAccentColor(opt.value)}
                  className={`settings-color-btn ${accentColor === opt.value ? "active" : ""}`}
                  title={opt.label}
                >
                  <span
                    className={`w-6 h-6 rounded-full inline-block border-2 ${opt.colorClass} ${
                      accentColor === opt.value ? "border-white" : "border-transparent"
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>
          <div className="settings-actions">
            <button onClick={saveAppearance} disabled={saving === "appearance"} className="settings-btn-primary">
              {saving === "appearance" ? "Enregistrement..." : "Enregistrer l'apparence"}
            </button>
            {success === "appearance" && <span className="settings-success">✓ Apparence mise à jour</span>}
          </div>
        </div>
      </section>

      {/* ── NOTIFICATIONS ── */}
      <section className="settings-section">
        <div className="settings-section-header">
          <img src="/icones/notification.png" alt="" className="w-6 h-6 object-contain" />
          <h2>Notifications</h2>
        </div>
        <div className="settings-section-body">
          <div className="settings-toggle-row">
            <div>
              <p className="text-sm font-medium text-[var(--text-primary)]">Nouveaux messages</p>
              <p className="text-xs text-[var(--text-muted)]">Recevoir une notification lorsqu&apos;un nouveau message arrive.</p>
            </div>
            <button
              onClick={() => setNotifNewMessage(!notifNewMessage)}
              className={`settings-toggle ${notifNewMessage ? "active" : ""}`}
            >
              <span className="settings-toggle-dot" />
            </button>
          </div>
          <div className="settings-actions">
            <button onClick={saveNotifications} disabled={saving === "notifications"} className="settings-btn-primary">
              {saving === "notifications" ? "Enregistrement..." : "Enregistrer les notifications"}
            </button>
            {success === "notifications" && <span className="settings-success">✓ Préférences mises à jour</span>}
          </div>
        </div>
      </section>

      {/* ── LANGUE ── */}
      <section className="settings-section">
        <div className="settings-section-header">
          <img src="/icones/langue.png" alt="" className="w-6 h-6 object-contain" />
          <h2>Langue</h2>
        </div>
        <div className="settings-section-body">
          <div className="settings-field">
            <label>Langue de l&apos;interface</label>
            <div className="flex gap-3 mt-1">
              {LANG_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => opt.value === "fr" && setLanguage(opt.value)}
                  disabled={opt.value === "en"}
                  className={`settings-theme-btn ${language === opt.value ? "active" : ""} ${opt.value === "en" ? "opacity-50 cursor-not-allowed" : ""}`}
                >
                  {opt.value === "fr" ? "🇫🇷" : "🇬🇧"} {opt.label}
                </button>
              ))}
            </div>
            <span className="settings-hint">La traduction complète sera disponible prochainement.</span>
          </div>
          <div className="settings-actions">
            <button onClick={saveLanguage} disabled={saving === "language"} className="settings-btn-primary">
              {saving === "language" ? "Enregistrement..." : "Enregistrer la langue"}
            </button>
            {success === "language" && <span className="settings-success">✓ Langue mise à jour</span>}
          </div>
        </div>
      </section>
    </div>
  );
}
