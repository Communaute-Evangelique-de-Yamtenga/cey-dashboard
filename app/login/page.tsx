"use client";
import { useEffect, useRef, useState } from "react";
import { AuthLayout } from "@/components/shell/AuthLayout";
import { Button } from "@/components/ui/Button";
import { FormError, Input } from "@/components/ui/Field";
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
  const [notice, setNotice] = useState("");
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
        setNotice("Mot de passe modifié. Vous pouvez vous connecter.");
      }
    } catch {
      setError("Le serveur ne répond pas. Vérifiez que cey-website est démarré.");
    } finally {
      setLoading(false);
    }
  }

  const link = "min-h-11 w-full text-[15px] font-medium disabled:opacity-50";

  return (
    <AuthLayout
      title={mode === "login" ? "Connexion" : "Mot de passe oublié"}
      description={mode === "login" ? "Connectez-vous pour gérer le contenu du site." : undefined}
    >
      {mode === "login" && <form onSubmit={handleLogin} autoComplete="off" className="space-y-5">
        {notice && <p role="status" className="rounded-2xl bg-[var(--success-tint)] px-4 py-3 text-sm font-medium text-[var(--success)]">{notice}</p>}
        <Input label="E-mail" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <Input label="Mot de passe" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="new-password" />
        <FormError>{error}</FormError>
        <Button type="submit" busy={loading} disabled={!email.trim() || !password} className="w-full">{loading ? "Connexion en cours…" : "Se connecter"}</Button>
        <button type="button" disabled={loading} onClick={() => void startStandardPasswordReset()} className={`${link} text-[var(--accent-purple)] hover:underline`}>Mot de passe oublié ?</button>
      </form>}
      {mode === "request" && <form onSubmit={requestReset} className="space-y-5">
        <Input label="E-mail de votre compte administrateur" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <FormError>{error}</FormError>
        <Button type="submit" busy={loading} disabled={!email.trim()} className="w-full">{loading ? "Envoi…" : "Recevoir le code"}</Button>
        <button type="button" onClick={() => { sessionStorage.removeItem("cey-password-reset-email"); sessionStorage.removeItem("cey-password-reset-return"); setMode("login"); setError(""); }} className={`${link} text-[var(--text-secondary)]`}>Retour à la connexion</button>
      </form>}
      {mode === "verify" && <form onSubmit={verifyResetCode} className="space-y-5">
        <p className="text-[15px] leading-relaxed text-[var(--text-secondary)]">
          Un code à 6 chiffres a été envoyé à <strong className="font-semibold text-[var(--text-primary)]">{email}</strong>. Il expire dans 10 minutes.
        </p>
        <Input label="Code à 6 chiffres" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} required />
        <FormError>{error}</FormError>
        <Button type="submit" busy={loading} disabled={code.length !== 6} className="w-full">{loading ? "Vérification…" : "Vérifier le code"}</Button>
        <button type="button" disabled={loading || resendSeconds > 0} onClick={() => void resendCode()} className={`${link} text-[var(--accent-purple)]`}>
          {resendSeconds > 0 ? `Renvoyer le code dans ${resendSeconds} s` : "Renvoyer le code"}
        </button>
        <button type="button" disabled={loading} onClick={cancelPasswordReset} className={`${link} text-[var(--text-secondary)]`}>Annuler</button>
      </form>}
      {mode === "reset" && <form onSubmit={completeReset} className="space-y-5">
        <Input label="Nouveau mot de passe" hint="6 caractères au minimum" type="password" value={resetPassword} onChange={(e) => setResetPassword(e.target.value)} required minLength={6} autoComplete="new-password" />
        <Input label="Confirmer le mot de passe" type="password" value={resetConfirmation} onChange={(e) => setResetConfirmation(e.target.value)} required minLength={6} autoComplete="new-password" />
        <FormError>{error}</FormError>
        <Button type="submit" busy={loading} disabled={resetPassword.length < 6 || resetPassword !== resetConfirmation} className="w-full">{loading ? "Enregistrement…" : "Définir le mot de passe"}</Button>
        <button type="button" disabled={loading} onClick={cancelPasswordReset} className={`${link} text-[var(--text-secondary)]`}>Annuler</button>
      </form>}
    </AuthLayout>
  );
}
