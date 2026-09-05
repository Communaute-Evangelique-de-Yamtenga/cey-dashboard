"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Geist } from "next/font/google";
import "./globals.css";

const geist = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

const nav = [
  { href: "/", label: "Tableau de bord", icon: "/icones/tableau_de_bord.png" },
  { href: "/annonces", label: "Annonces", icon: "/icones/annonces.png" },
  { href: "/evenements", label: "Événements", icon: "/icones/évènement.png" },
  { href: "/pasteurs", label: "Pasteurs", icon: "/icones/pasteurs.png" },
  { href: "/messages", label: "Messages", icon: "/icones/message.png" },
  { href: "/infos-contact", label: "Infos contact", icon: "/icones/info_contact.png" },
  { href: "/localisation", label: "Localisation", icon: "/icones/localisation.png" },
  { href: "/structures", label: "Structures", icon: "/icones/structures.png" },
  { href: "/hero-image", label: "Image à la une", icon: "/icones/image_a_la_une.png" },
  { href: "/construction", label: "Construction", icon: "/icones/construction.png" },
  { href: "/programme", label: "Programme", icon: "/icones/programme.png" },
  { href: "/utilisateurs", label: "Utilisateurs", icon: "/icones/utilisateurs.png" },
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");

  if (pathname === "/login") {
    return (
      <html lang="fr" className={geist.variable}>
        <body>{children}</body>
      </html>
    );
  }

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
  }

  return (
    <html lang="fr" className={geist.variable}>
      <body>
        <div className="layout-shell">
          {/* ── Sidebar ── */}
          <aside className="sidebar">
            <div className="sidebar-header">
              <img src="/icones/CEY.jpg" alt="Logo CEY" className="sidebar-logo w-12 h-12 rounded-full object-cover p-0" />
              <span className="sidebar-title">CEY Admin</span>
            </div>
            <nav className="sidebar-nav">
              {nav.map((item) => (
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
              <div className="topbar-search">
                <span className="topbar-search-icon flex items-center justify-center">
                  <img src="/icones/recherche.png" alt="" className="w-5 h-5 object-contain opacity-50" />
                </span>
                <input
                  type="text"
                  placeholder="Recherche..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <div className="topbar-right">
                <button className="topbar-notification" title="Notifications">
                  <img src="/icones/notification.png" alt="Notifications" className="w-8 h-8 object-contain" />
                </button>
                <div className="topbar-user">
                  <img src="/icones/utilisateur.png" alt="" className="w-8 h-8 object-contain" />
                  <span className="topbar-user-name">User Name</span>
                  <span className="topbar-user-chevron">▾</span>
                </div>
                <button className="topbar-settings" title="Paramètres">
                  <img src="/icones/parametre.png" alt="Paramètres" className="w-8 h-8 object-contain" />
                </button>
              </div>
            </header>

            {/* ── Page Content ── */}
            <div className="main-content-inner">
              {children}
            </div>
          </div>
        </div>
      </body>
    </html>
  );
}
