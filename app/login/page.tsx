"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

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

  return (
    <div className="min-h-screen bg-[var(--bg-body)] flex items-center justify-center animate-fade-in relative overflow-hidden">
      {/* Decorative background elements */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-[var(--accent-purple)] rounded-full mix-blend-screen filter blur-[120px] opacity-[0.07] pointer-events-none"></div>

      <div className="content-card w-full max-w-sm relative z-10 shadow-2xl">
        <div className="text-center mb-8">
          <div className="w-14 h-14 bg-[#262626] border border-[var(--border-subtle)] rounded-xl mx-auto mb-4 flex items-center justify-center">
            <span className="text-2xl text-white">✦</span>
          </div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight">CEY Admin</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-2">Connectez-vous pour continuer</p>
        </div>
        <form onSubmit={handleLogin} autoComplete="off" className="space-y-5">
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
            disabled={loading}
            className="w-full bg-[var(--accent-purple)] text-[#111] rounded-xl py-2.5 text-sm font-semibold hover:bg-[var(--accent-hover)] transition-all disabled:opacity-50 mt-2"
          >
            {loading ? "Connexion en cours..." : "Se connecter"}
          </button>
        </form>
      </div>
    </div>
  );
}
