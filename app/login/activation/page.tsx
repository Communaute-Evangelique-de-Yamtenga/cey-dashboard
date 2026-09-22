"use client";
import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { EmailOtpType } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";

export default function ActivationPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pendingTokenHash, setPendingTokenHash] = useState("");
  const [pendingTokenType, setPendingTokenType] = useState<EmailOtpType | null>(null);
  const activationCheckStarted = useRef(false);

  useEffect(() => {
    if (activationCheckStarted.current) return;
    activationCheckStarted.current = true;

    async function loadSession() {
      const supabase = createClient();
      const params = new URLSearchParams(window.location.search);
      const tokenHash = params.get("token_hash");
      const type = params.get("type");
      const code = params.get("code");
      const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
      const accessToken = hashParams.get("access_token");
      const refreshToken = hashParams.get("refresh_token");
      let verificationError = "";
      let verificationSucceeded = false;
      const hasVerificationParams = Boolean(tokenHash || code || (accessToken && refreshToken));

      if (tokenHash && type) {
        await supabase.auth.signOut({ scope: "local" });
        setPendingTokenHash(tokenHash);
        setPendingTokenType(type as EmailOtpType);
        window.history.replaceState({}, document.title, window.location.pathname);
        setLoading(false);
        return;
      } else if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        verificationError = error?.message ?? "";
        verificationSucceeded = !error;
        window.history.replaceState({}, document.title, window.location.pathname);
      } else if (accessToken && refreshToken) {
        const { error } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });
        verificationError = error?.message ?? "";
        verificationSucceeded = !error;
        window.history.replaceState({}, document.title, window.location.pathname);
      }

      const { data: { session } } = await supabase.auth.getSession();
      const deferredTokenIsValid = Boolean(tokenHash && type && verificationSucceeded);
      const sessionIsValid = deferredTokenIsValid || (Boolean(session?.user) && (!hasVerificationParams || verificationSucceeded));
      if (!sessionIsValid) {
        setError(verificationError || "Ce lien d’invitation est invalide ou a expiré. Demandez une nouvelle invitation.");
      } else if (session) {
        await supabase.auth.updateUser({
          data: {
            ...session.user.user_metadata,
            activation_started: true,
          },
        });
        setEmail(session.user.email ?? "");
      }
      setLoading(false);
    }

    void loadSession();
  }, []);

  async function handleActivation(event: React.FormEvent) {
    event.preventDefault();
    setError("");

    if (password.length < 6) {
      setError("Le mot de passe doit contenir au moins 6 caractères.");
      return;
    }
    if (password !== confirmation) {
      setError("Les mots de passe ne correspondent pas.");
      return;
    }

    setSaving(true);
    const supabase = createClient();
    if (pendingTokenHash && pendingTokenType) {
      const { error: verificationError } = await supabase.auth.verifyOtp({
        token_hash: pendingTokenHash,
        type: pendingTokenType,
      });
      if (verificationError) {
        setError("Ce lien d’invitation est invalide ou a expiré. Demandez une nouvelle invitation.");
        setSaving(false);
        return;
      }
      setPendingTokenHash("");
      setPendingTokenType(null);
    }
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.access_token) {
      setError("La session d’activation est introuvable. Ouvrez le dernier lien reçu.");
      setSaving(false);
      return;
    }
    const activatedEmail = session.user.email ?? email;
    setEmail(activatedEmail);
    const activationResponse = await fetch(
      `${process.env.NEXT_PUBLIC_CEY_WEBSITE_URL ?? "http://localhost:3000"}/api/admin/activation`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}),
        },
        body: JSON.stringify({ password }),
      }
    );
    const activationData = await activationResponse.json().catch(() => null);
    if (!activationResponse.ok) {
      setError("Le mot de passe a été défini, mais l'activation du compte n'a pas pu être enregistrée.");
      setSaving(false);
      return;
    }

    if (typeof activationData?.activatedAccountContext !== "string") {
      setError("Le contexte de récupération n'a pas pu être préparé. Réessayez.");
      setSaving(false);
      return;
    }
    sessionStorage.setItem("cey-activated-account-context", activationData.activatedAccountContext);
    sessionStorage.setItem("cey-activated-email", activatedEmail);
    await supabase.auth.signOut({ scope: "local" });
    router.replace("/login");
  }

  return (
    <div className="min-h-screen bg-[var(--bg-body)] flex items-center justify-center animate-fade-in px-4">
      <div className="content-card w-full max-w-sm relative z-10 shadow-2xl">
        <div className="text-center mb-8">
          <div className="w-14 h-14 bg-[#262626] border border-[var(--border-subtle)] rounded-xl mx-auto mb-4 flex items-center justify-center">
            <img
              src="/icones/CEY.jpg"
              alt="Logo de la Communauté Évangélique de Yamtenga"
              className="h-11 w-11 rounded-full object-cover"
            />
          </div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight">Activer votre compte</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-2">
            {loading ? "Vérification de l’invitation..." : email || "Invitation reçue"}
          </p>
        </div>

        {loading ? (
          <p className="text-sm text-[var(--text-muted)] text-center">Veuillez patienter...</p>
        ) : (
          <form onSubmit={handleActivation} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5 ml-1">Nouveau mot de passe</label>
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                minLength={6}
                autoComplete="new-password"
                className="w-full bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-[var(--accent-purple)]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5 ml-1">Confirmer le mot de passe</label>
              <input
                type="password"
                value={confirmation}
                onChange={(event) => setConfirmation(event.target.value)}
                required
                minLength={6}
                autoComplete="new-password"
                className="w-full bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-[var(--accent-purple)]"
              />
            </div>
            {error && <p className="text-sm text-[#f87171] bg-[#f87171]/10 px-3 py-2 rounded-lg border border-[#f87171]/20">{error}</p>}
            <button
              type="submit"
              disabled={
                saving ||
                loading ||
                password.length < 6 ||
                confirmation.length < 6 ||
                password !== confirmation
              }
              className="w-full bg-[var(--accent-purple)] text-[#111] rounded-xl py-2.5 text-sm font-semibold hover:bg-[var(--accent-hover)] transition-all disabled:opacity-50"
            >
              {saving ? "Activation..." : "Activer le compte"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
