"use client";
import { useEffect, useRef, useState } from "react";
import { AuthLayout } from "@/components/shell/AuthLayout";
import { Button } from "@/components/ui/Button";
import { FormError, Input } from "@/components/ui/Field";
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
    <AuthLayout title="Activer votre compte" description={loading ? "Vérification de l’invitation…" : email || "Choisissez votre mot de passe pour commencer."}>
      {loading ? (
        <p role="status" className="text-[15px] text-[var(--text-secondary)]">Veuillez patienter…</p>
      ) : (
        <form onSubmit={handleActivation} className="space-y-5">
          <Input label="Nouveau mot de passe" hint="6 caractères au minimum" type="password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={6} autoComplete="new-password" />
          <Input label="Confirmer le mot de passe" type="password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} required minLength={6} autoComplete="new-password" />
          <FormError>{error}</FormError>
          <Button type="submit" busy={saving} disabled={loading || password.length < 6 || confirmation.length < 6 || password !== confirmation} className="w-full">
            {saving ? "Activation…" : "Activer le compte"}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
