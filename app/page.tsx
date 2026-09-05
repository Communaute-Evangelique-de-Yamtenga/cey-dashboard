import { createClient } from "@/lib/supabase/server";

/* ── Sparkline SVG components ── */
function SparklinePurple() {
  return (
    <svg className="stat-card-sparkline" viewBox="0 0 100 40" fill="none" preserveAspectRatio="none">
      <defs>
        <linearGradient id="sparkPurple" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#a78bfa" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#a78bfa" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        d="M0 32 Q10 28, 15 25 T30 22 T45 18 T55 20 T65 15 T75 12 T85 14 T100 8"
        stroke="#a78bfa"
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M0 32 Q10 28, 15 25 T30 22 T45 18 T55 20 T65 15 T75 12 T85 14 T100 8 L100 40 L0 40 Z"
        fill="url(#sparkPurple)"
      />
    </svg>
  );
}

function SparklineOrange() {
  return (
    <svg className="stat-card-sparkline" viewBox="0 0 100 40" fill="none" preserveAspectRatio="none">
      <defs>
        <linearGradient id="sparkOrange" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fdba74" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#fdba74" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        d="M0 30 Q12 32, 20 26 T35 20 T50 24 T60 16 T72 18 T85 10 T100 12"
        stroke="#fdba74"
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M0 30 Q12 32, 20 26 T35 20 T50 24 T60 16 T72 18 T85 10 T100 12 L100 40 L0 40 Z"
        fill="url(#sparkOrange)"
      />
    </svg>
  );
}

function SparklineMixed() {
  return (
    <svg className="stat-card-sparkline" viewBox="0 0 100 40" fill="none" preserveAspectRatio="none">
      <defs>
        <linearGradient id="sparkMixed" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#c4b5fd" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#c4b5fd" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        d="M0 28 Q8 26, 18 30 T32 22 T48 20 T58 24 T70 16 T82 18 T100 10"
        stroke="#c4b5fd"
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M0 28 Q8 26, 18 30 T32 22 T48 20 T58 24 T70 16 T82 18 T100 10 L100 40 L0 40 Z"
        fill="url(#sparkMixed)"
      />
    </svg>
  );
}

/* ── Dashboard Page ── */
export default async function DashboardPage() {
  const supabase = await createClient();
  const [{ count: annonces }, { count: evenements }, { count: unreadMessages }] = await Promise.all([
    supabase.from("annonces").select("*", { count: "exact", head: true }),
    supabase.from("evenements").select("*", { count: "exact", head: true }),
    supabase.from("messages_contact").select("*", { count: "exact", head: true }).eq("lu", false),
  ]);

  const stats = [
    {
      label: "Annonces actives",
      value: annonces ?? 0,
      icon: "/icones/annonces.png",
      iconColor: "purple" as const,
      href: "/annonces",
      sparkline: <SparklinePurple />,
      animDelay: "animate-fade-in",
    },
    {
      label: "Événements à venir",
      value: evenements ?? 0,
      icon: "/icones/évènement.png",
      iconColor: "orange" as const,
      href: "/evenements",
      sparkline: <SparklineOrange />,
      animDelay: "animate-fade-in-delay-1",
    },
    {
      label: "Messages non lus",
      value: unreadMessages ?? 0,
      icon: "/icones/message.png",
      iconColor: "blue" as const,
      href: "/messages",
      sparkline: <SparklineMixed />,
      animDelay: "animate-fade-in-delay-2",
    },
  ];

  const quickAccess = [
    {
      href: "/hero-image",
      label: "Image à la une",
      description: "Gérer la bannière principale du site",
      icon: "/icones/image_a_la_une.png",
      gradient: "from-emerald-500/20 to-teal-500/10",
      border: "hover:border-emerald-500/30",
      glow: "group-hover:shadow-[0_0_30px_rgba(16,185,129,0.15)]",
    },
    {
      href: "/annonces",
      label: "Nouvelle annonce",
      description: "Publier une annonce pour la communauté",
      icon: "/icones/annonces.png",
      gradient: "from-orange-500/20 to-amber-500/10",
      border: "hover:border-orange-500/30",
      glow: "group-hover:shadow-[0_0_30px_rgba(249,115,22,0.15)]",
    },
    {
      href: "/evenements",
      label: "Nouvel événement",
      description: "Créer un événement à venir",
      icon: "/icones/évènement.png",
      gradient: "from-purple-500/20 to-violet-500/10",
      border: "hover:border-purple-500/30",
      glow: "group-hover:shadow-[0_0_30px_rgba(139,92,246,0.15)]",
    },
    {
      href: "/pasteurs",
      label: "Ajouter un pasteur",
      description: "Enregistrer un nouveau membre du clergé",
      icon: "/icones/pasteurs.png",
      gradient: "from-blue-500/20 to-sky-500/10",
      border: "hover:border-blue-500/30",
      glow: "group-hover:shadow-[0_0_30px_rgba(59,130,246,0.15)]",
    },
    {
      href: "/construction",
      label: "Mise à jour chantier",
      description: "Suivre l&apos;avancement des travaux",
      icon: "/icones/construction.png",
      gradient: "from-pink-500/20 to-rose-500/10",
      border: "hover:border-pink-500/30",
      glow: "group-hover:shadow-[0_0_30px_rgba(236,72,153,0.15)]",
    },
    {
      href: "/utilisateurs",
      label: "Gérer les admins",
      description: "Administrer les comptes et les rôles",
      icon: "/icones/utilisateurs.png",
      gradient: "from-violet-500/20 to-purple-500/10",
      border: "hover:border-violet-500/30",
      glow: "group-hover:shadow-[0_0_30px_rgba(124,58,237,0.15)]",
    },
  ];

  return (
    <div>
      {/* ── Welcome Banner ── */}
      <div className="relative overflow-hidden rounded-2xl mb-8 animate-fade-in"
        style={{
          background: "linear-gradient(135deg, rgba(124,58,237,0.15) 0%, rgba(139,92,246,0.08) 50%, rgba(59,130,246,0.1) 100%)",
          border: "1px solid rgba(139,92,246,0.15)",
        }}
      >
        {/* Decorative orbs */}
        <div className="absolute -top-20 -right-20 w-60 h-60 rounded-full opacity-20"
          style={{ background: "radial-gradient(circle, rgba(124,58,237,0.4), transparent 70%)" }} />
        <div className="absolute -bottom-16 -left-16 w-48 h-48 rounded-full opacity-15"
          style={{ background: "radial-gradient(circle, rgba(59,130,246,0.4), transparent 70%)" }} />

        <div className="relative z-10 px-8 py-7 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight">
              Bienvenue sur CEY Admin
            </h1>
            <p className="text-sm text-[var(--text-secondary)] mt-1.5 max-w-md">
              Gérez votre contenu, suivez vos statistiques et administrez votre communauté depuis votre espace centralisé.
            </p>
          </div>
          <div className="hidden md:flex items-center gap-3">
            <div className="text-right">
              <p className="text-xs text-[var(--text-muted)] uppercase tracking-wider font-medium">Aujourd&apos;hui</p>
              <p className="text-sm text-[var(--text-secondary)] font-medium mt-0.5">
                {new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
              </p>
            </div>
            <div className="w-px h-10 bg-[var(--border-subtle)]" />
            <img src="/icones/CEY.jpg" alt="CEY" className="w-12 h-12 rounded-xl object-cover border border-[var(--border-subtle)]" />
          </div>
        </div>
      </div>

      {/* ── Stat Cards ── */}
      <div className="stat-cards">
        {stats.map((s) => (
          <a key={s.label} href={s.href} className={`stat-card ${s.animDelay}`}>
            <div className={`stat-card-icon ${s.iconColor}`}>
              <img src={s.icon} alt="" className="w-5 h-5 object-contain" />
            </div>
            <div className="stat-card-top">
              <div className="stat-card-info">
                <div className="stat-card-value">{s.value}</div>
                <div className="stat-card-label">{s.label}</div>
              </div>
              {s.sparkline}
            </div>
          </a>
        ))}
      </div>

      {/* ── Quick Access — Premium Grid ── */}
      <div className="animate-fade-in-delay-3">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-lg font-semibold text-[var(--text-primary)] tracking-tight">Accès rapides</h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">Raccourcis vers les actions les plus fréquentes</p>
          </div>
          <div className="h-px flex-1 mx-6 bg-gradient-to-r from-transparent via-[var(--border-subtle)] to-transparent" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {quickAccess.map((item) => (
            <a
              key={item.href + item.label}
              href={item.href}
              className={`group relative overflow-hidden rounded-2xl border border-[var(--bg-card-border)] ${item.border} transition-all duration-300 hover:-translate-y-1 ${item.glow}`}
              style={{ background: "var(--bg-card)", backdropFilter: "blur(16px)" }}
            >
              {/* Top gradient accent line */}
              <div
                className={`absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r ${item.gradient} opacity-0 group-hover:opacity-100 transition-opacity duration-300`}
              />

              <div className="relative z-10 p-5 flex items-start gap-4">
                {/* Icon container */}
                <div
                  className={`flex-shrink-0 w-12 h-12 rounded-xl bg-gradient-to-br ${item.gradient} flex items-center justify-center border border-white/5 transition-transform duration-300 group-hover:scale-110`}
                >
                  <img src={item.icon} alt="" className="w-7 h-7 object-contain" />
                </div>

                {/* Text */}
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-semibold text-[var(--text-primary)] group-hover:text-white transition-colors">
                    {item.label}
                  </h3>
                  <p className="text-xs text-[var(--text-muted)] mt-1 leading-relaxed">
                    {item.description}
                  </p>
                </div>

                {/* Arrow */}
                <span className="text-[var(--text-muted)] group-hover:text-[var(--accent-purple-light)] transition-all duration-300 group-hover:translate-x-1 mt-1 text-lg flex-shrink-0">
                  →
                </span>
              </div>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
