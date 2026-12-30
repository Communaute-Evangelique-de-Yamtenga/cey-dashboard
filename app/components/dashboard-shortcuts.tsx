"use client";
import Link from "next/link";
import { Icon, type IconName } from "@/components/ui/Icon";
import { useAccess } from "@/lib/access";

const SHORTCUTS: { href: string; label: string; icon: IconName }[] = [
  { href: "/annonces", label: "Publier une annonce", icon: "announce" },
  { href: "/evenements", label: "Créer un événement", icon: "calendar" },
  { href: "/hero-image", label: "Changer l'image à la une", icon: "image" },
  { href: "/construction", label: "Ajouter des photos du chantier", icon: "building" },
  { href: "/pasteurs", label: "Mettre à jour les pasteurs", icon: "pastors" },
  { href: "/utilisateurs", label: "Gérer les administrateurs", icon: "shield" },
];

export function DashboardShortcuts() {
  const { canManageUsers } = useAccess();
  const visible = SHORTCUTS.filter((item) => item.href !== "/utilisateurs" || canManageUsers);

  return (
    <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {visible.map((item) => (
        <li key={item.href}>
          <Link href={item.href} className="group flex min-h-18 items-center gap-4 rounded-[24px] border border-[var(--border-subtle)] bg-white px-5 py-4 transition-colors hover:border-[var(--accent-purple)]">
            <Icon name={item.icon} variant="Bold" size={24} className="text-[var(--accent-purple)]" />
            <span className="flex-1 font-semibold leading-snug">{item.label}</span>
            <Icon name="arrow" className="text-[var(--text-muted)] transition-transform group-hover:translate-x-1 group-hover:text-[var(--accent-purple)]" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
