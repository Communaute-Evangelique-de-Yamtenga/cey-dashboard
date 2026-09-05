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
  const [{ count: annonces }, { count: evenements }, { count: pasteurs }] = await Promise.all([
    supabase.from("annonces").select("*", { count: "exact", head: true }),
    supabase.from("evenements").select("*", { count: "exact", head: true }),
    supabase.from("pasteurs").select("*", { count: "exact", head: true }),
  ]);

  const stats = [
    {
      label: "Annonces actives",
      value: annonces ?? 0,
      icon: "📢",
      iconColor: "purple" as const,
      href: "/annonces",
      sparkline: <SparklinePurple />,
      animDelay: "animate-fade-in",
    },
    {
      label: "Événements à venir",
      value: evenements ?? 0,
      icon: "📅",
      iconColor: "orange" as const,
      href: "/evenements",
      sparkline: <SparklineOrange />,
      animDelay: "animate-fade-in-delay-1",
    },
    {
      label: "Pasteurs",
      value: pasteurs ?? 0,
      icon: "👤",
      iconColor: "blue" as const,
      href: "/pasteurs",
      sparkline: <SparklineMixed />,
      animDelay: "animate-fade-in-delay-2",
    },
  ];

  const quickAccess = [
    { href: "/hero-image", label: "Image à la une", icon: "🖼️", iconColor: "green" },
    { href: "/annonces", label: "Nouvelle annonce", icon: "📢", iconColor: "orange" },
    { href: "/evenements", label: "Nouvel événement", icon: "📅", iconColor: "purple" },
    { href: "/pasteurs", label: "Ajouter un pasteur", icon: "👤", iconColor: "blue" },
    { href: "/construction", label: "Mise à jour chantier", icon: "🏗️", iconColor: "pink" },
    { href: "/utilisateurs", label: "Gérer les admins", icon: "👥", iconColor: "purple" },
  ];

  return (
    <div>
      <h1 className="dashboard-title">Tableau de bord</h1>
      <p className="dashboard-subtitle">Bienvenue dans l&apos;espace d&apos;administration CEY</p>

      {/* ── Stat Cards ── */}
      <div className="stat-cards">
        {stats.map((s) => (
          <a key={s.label} href={s.href} className={`stat-card ${s.animDelay}`}>
            <div className={`stat-card-icon ${s.iconColor}`}>{s.icon}</div>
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

      {/* ── Quick Access ── */}
      <div className="quick-access-container animate-fade-in-delay-3">
        <h2 className="quick-access-title">Accès rapides</h2>
        <div className="quick-access-grid">
          {quickAccess.map((item) => (
            <a key={item.href + item.label} href={item.href} className="quick-access-card">
              <div className={`quick-access-card-icon ${item.iconColor}`}>{item.icon}</div>
              <span className="quick-access-card-label">{item.label}</span>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
