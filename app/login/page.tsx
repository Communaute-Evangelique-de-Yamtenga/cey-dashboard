"use client";
import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { fetchPasswordResetApi, getWebsiteApiBase } from "@/lib/password-reset-client";
import { useRouter, useSearchParams } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isResetRequest = searchParams.get("reset") === "1";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const activatedEmail = sessionStorage.getItem("cey-activated-email");
    if (activatedEmail) {
      setEmail(activatedEmail);
      sessionStorage.removeItem("cey-activated-email");
    }
  }, []);
  const [mode, setMode] = useState<"login" | "request" | "verify" | "reset">(
    isResetRequest ? "verify" : "login"
  );
  const [code, setCode] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [resetPassword, setResetPassword] = useState("");
  const [resetConfirmation, setResetConfirmation] = useState("");
  const [resendSeconds, setResendSeconds] = useState(0);
  const resetStartedRef = useRef(false);

  const api = getWebsiteApiBase();

  function postApi(endpoint: string, body: Record<string, string>) {
    return fetchPasswordResetApi(endpoint, body);
  }

  function cancelPasswordReset() {
    const hasSwitchReturnContext =
      sessionStorage.getItem("cey-password-reset-return") === "switch" ||
      Boolean(sessionStorage.getItem("cey-password-reset-email"));

    if (hasSwitchReturnContext) {
      window.location.href = "/?return=switch";
      return;
    }

    sessionStorage.removeItem("cey-password-reset-email");
    setMode("login");
    setCode("");
    setResetToken("");
    setResetPassword("");
    setResetConfirmation("");
    setResendSeconds(0);
    setError("");
  }

  useEffect(() => {
    if (!isResetRequest || resetStartedRef.current) return;
    resetStartedRef.current = true;

    let cancelled = false;
    async function startPasswordReset() {
      setLoading(true);
      setError("");
      const selectedEmail = sessionStorage.getItem("cey-password-reset-email");
      const sessionEmail = selectedEmail;
      if (sessionEmail) setEmail(sessionEmail);

      if (!sessionEmail) {
        if (!cancelled) {
          setError("Le compte à récupérer n'a pas été sélectionné.");
          setLoading(false);
        }
        return;
      }

      const response = await postApi("/api/admin/password-reset/request", { email: sessionEmail });

      if (!cancelled) {
        setEmail(sessionEmail);
        setMode("verify");
        setResendSeconds(60);
        if (!response.ok) {
          setError("La demande de récupération n'a pas pu être envoyée.");
        }
      }
      setLoading(false);
    }

    void startPasswordReset().catch((error) => {
      if (!cancelled) {
        setError(error instanceof DOMException && error.name === "AbortError"
          ? "Le serveur ne répond pas. Vérifiez que cey-website est démarré."
          : "La demande de récupération a échoué.");
      }
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [api, isResetRequest]);

  useEffect(() => {
    if (resendSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setResendSeconds((current) => Math.max(0, current - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendSeconds]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const response = await fetch(
      `${process.env.NEXT_PUBLIC_CEY_WEBSITE_URL ?? "http://localhost:3000"}/api/admin/login`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      }
    );

    const data = await response.json().catch(() => null);
    if (!response.ok || !data?.session) {
      setError(data?.error || "Email ou mot de passe incorrect.");
      setLoading(false);
    } else {
      const supabase = createClient();
      const { error: sessionError } = await supabase.auth.setSession(data.session);
      if (sessionError) {
        setError("La session n'a pas pu être ouverte. Réessayez.");
        setLoading(false);
      } else {
        router.push("/");
      }
    }
  }

  async function startStandardPasswordReset() {
    const normalizedEmail = email.trim().toLowerCase();
    const activatedAccountContext = sessionStorage.getItem("cey-activated-account-context");
    sessionStorage.removeItem("cey-password-reset-email");
    sessionStorage.removeItem("cey-password-reset-return");
    setError("");
    if (!normalizedEmail) {
      setError("Saisissez votre email avant de demander un nouveau mot de passe.");
      return;
    }

    setEmail(normalizedEmail);
    setLoading(true);
    try {
      const response = await postApi("/api/admin/password-reset/request", {
        email: normalizedEmail,
        ...(activatedAccountContext ? { activatedAccountContext } : {}),
      });
      if (!response.ok) {
        setError("La demande de récupération a échoué.");
        return;
      }
      setMode("verify");
      setResendSeconds(60);
      sessionStorage.removeItem("cey-activated-account-context");
    } catch {
      setError("Le serveur ne répond pas. Vérifiez que cey-website est démarré.");
    } finally {
      setLoading(false);
    }
  }

  async function requestReset(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const response = await postApi("/api/admin/password-reset/request", { email });
      if (!response.ok) setError("La demande de récupération a échoué.");
      else {
        setMode("verify");
        setResendSeconds(60);
      }
    } catch {
      setError("Le serveur ne répond pas. Vérifiez que cey-website est démarré.");
    } finally {
      setLoading(false);
    }
  }

  async function resendCode() {
    if (resendSeconds > 0) return;
    setCode("");
    setLoading(true);
    setError("");
    try {
      const response = await postApi("/api/admin/password-reset/request", { email });
      if (!response.ok) setError("Le renvoi du code a échoué.");
      else setResendSeconds(60);
    } catch {
      setError("Le serveur ne répond pas. Vérifiez que cey-website est démarré.");
    } finally {
      setLoading(false);
    }
  }

  async function verifyResetCode(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const response = await postApi("/api/admin/password-reset/verify", { email, code });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.resetToken) {
        setError(data?.error || "Code invalide ou expiré.");
      } else {
        setResetToken(data.resetToken);
        setMode("reset");
        setCode("");
      }
    } catch {
      setError("Le serveur ne répond pas. Vérifiez que cey-website est démarré.");
    } finally {
      setLoading(false);
    }
  }

  async function completeReset(e: React.FormEvent) {
    e.preventDefault();
    if (resetPassword.length < 6) {
      setError("Le mot de passe doit contenir au moins 6 caractères.");
      return;
    }
    if (resetPassword !== resetConfirmation) {
      setError("Les mots de passe ne correspondent pas.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const response = await postApi("/api/admin/password-reset/complete", {
        resetToken,
        password: resetPassword,
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        setError(data?.error || "La récupération a échoué.");
      } else {
        sessionStorage.removeItem("cey-password-reset-email");
        setMode("login");
        setPassword("");
        setResetPassword("");
        setResetConfirmation("");
        setError("Mot de passe modifié. Vous pouvez vous connecter.");
      }
    } catch {
      setError("Le serveur ne répond pas. Vérifiez que cey-website est démarré.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[var(--bg-body)] flex items-center justify-center animate-fade-in relative overflow-hidden">
      {/* Decorative background elements */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-[var(--accent-purple)] rounded-full mix-blend-screen filter blur-[120px] opacity-[0.07] pointer-events-none"></div>

      <div className="content-card w-full max-w-sm relative z-10 shadow-2xl">
        <div className="text-center mb-8">
          <div className="w-14 h-14 bg-[#262626] border border-[var(--border-subtle)] rounded-xl mx-auto mb-4 flex items-center justify-center">
            <img
              src="/icones/CEY.jpg"
              alt="Logo de la Communauté Évangélique de Yamtenga"
              className="h-11 w-11 rounded-full object-cover"
            />
          </div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight">CEY Admin</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-2">Connectez-vous pour continuer</p>
        </div>
        {mode === "login" && <form onSubmit={handleLogin} autoComplete="off" className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5 ml-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-[var(--accent-purple)] focus:ring-1 focus:ring-[var(--accent-purple)] transition-all"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5 ml-1">Mot de passe</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="new-password"
              className="w-full bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-[var(--accent-purple)] focus:ring-1 focus:ring-[var(--accent-purple)] transition-all"
            />
          </div>
          {error && <p className="text-sm text-[#f87171] bg-[#f87171]/10 px-3 py-2 rounded-lg border border-[#f87171]/20">{error}</p>}
          <button
            type="submit"
            disabled={loading || !email.trim() || !password}
            className="w-full bg-[var(--accent-purple)] text-[#111] rounded-xl py-2.5 text-sm font-semibold hover:bg-[var(--accent-hover)] transition-all disabled:opacity-50 mt-2"
          >
            {loading ? "Connexion en cours..." : "Se connecter"}
          </button>
          <button type="button" disabled={loading} onClick={() => void startStandardPasswordReset()} className="w-full text-sm text-[var(--accent-purple-light)] hover:underline disabled:opacity-50">
            Mot de passe oublié ?
          </button>
        </form>
        }
        {mode === "request" && <form onSubmit={requestReset} className="space-y-5">
          <p className="text-sm text-[var(--text-secondary)]">Saisissez l’adresse email de votre compte administrateur.</p>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="Email" className="w-full bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-xl px-4 py-2.5 text-sm" />
          <button type="submit" disabled={loading || !email.trim()} className="w-full bg-[var(--accent-purple)] text-[#111] rounded-xl py-2.5 text-sm font-semibold disabled:opacity-50">
            {loading ? "Envoi..." : "Recevoir le code"}
          </button>
          <button type="button" onClick={() => { sessionStorage.removeItem("cey-password-reset-email"); sessionStorage.removeItem("cey-password-reset-return"); setMode("login"); setError(""); }} className="w-full text-sm text-[var(--text-secondary)]">Retour à la connexion</button>
        </form>}
        {mode === "verify" && <form onSubmit={verifyResetCode} className="space-y-5">
          <p className="text-sm text-[var(--text-secondary)]">
            Un code à 6 chiffres a été envoyé à <strong className="text-[var(--text-primary)]">{email}</strong>. Il expire dans 10 minutes.
          </p>
          <input inputMode="numeric" pattern="[0-9]{6}" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} required placeholder="Code à 6 chiffres" className="w-full bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-xl px-4 py-2.5 text-sm tracking-[0.35em]" />
          {error && <p className="text-sm text-[#f87171] bg-[#f87171]/10 px-3 py-2 rounded-lg">{error}</p>}
          <button type="submit" disabled={loading || code.length !== 6} className="w-full bg-[var(--accent-purple)] text-[#111] rounded-xl py-2.5 text-sm font-semibold disabled:opacity-50">{loading ? "Vérification..." : "Vérifier le code"}</button>
          <button type="button" disabled={loading || resendSeconds > 0} onClick={() => void resendCode()} className="w-full text-sm text-[var(--accent-purple-light)] disabled:opacity-50">
            {resendSeconds > 0 ? `Renvoyer le code dans ${resendSeconds}s` : "Renvoyer le code"}
          </button>
          <button type="button" disabled={loading} onClick={cancelPasswordReset} className="w-full text-sm text-[var(--text-secondary)] disabled:opacity-50">Annuler</button>
        </form>}
        {mode === "reset" && <form onSubmit={completeReset} className="space-y-5">
          <p className="text-sm text-[var(--text-secondary)]">Définissez votre nouveau mot de passe.</p>
          <input type="password" value={resetPassword} onChange={(e) => setResetPassword(e.target.value)} required minLength={6} autoComplete="new-password" placeholder="Nouveau mot de passe" className="w-full bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-xl px-4 py-2.5 text-sm" />
          <input type="password" value={resetConfirmation} onChange={(e) => setResetConfirmation(e.target.value)} required minLength={6} autoComplete="new-password" placeholder="Confirmer le mot de passe" className="w-full bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-xl px-4 py-2.5 text-sm" />
          {error && <p className="text-sm text-[#f87171] bg-[#f87171]/10 px-3 py-2 rounded-lg">{error}</p>}
          <button type="submit" disabled={loading || resetPassword.length < 6 || resetPassword !== resetConfirmation} className="w-full bg-[var(--accent-purple)] text-[#111] rounded-xl py-2.5 text-sm font-semibold disabled:opacity-50">{loading ? "Enregistrement..." : "Définir le mot de passe"}</button>
          <button type="button" disabled={loading} onClick={cancelPasswordReset} className="w-full text-sm text-[var(--text-secondary)] disabled:opacity-50">Annuler</button>
        </form>}
      </div>
    </div>
  );
}
