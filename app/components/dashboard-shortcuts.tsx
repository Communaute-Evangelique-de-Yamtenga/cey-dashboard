"use client";
import { useAccess } from "@/lib/access";

type Shortcut = {
  href: string;
  label: string;
  description: string;
  icon: string;
  border: string;
  glow: string;
};

export function DashboardShortcuts({ items }: { items: Shortcut[] }) {
  const { canManageUsers } = useAccess();
  const visible = items.filter((item) => item.href !== "/utilisateurs" || canManageUsers);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {visible.map((item) => (
        <a
          key={item.href + item.label}
          href={item.href}
          className={`group relative overflow-hidden rounded-lg border border-[var(--bg-card-border)] ${item.border} transition-all duration-300 hover:-translate-y-0.5 ${item.glow}`}
          style={{ background: "var(--bg-card)", backdropFilter: "blur(16px)" }}
        >
          <div className="absolute inset-x-0 top-0 h-px bg-[var(--border-subtle)] opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          <div className="relative z-10 p-5 flex items-start gap-4">
            <div className="flex-shrink-0 w-12 h-12 rounded-lg bg-[rgba(255,255,255,0.04)] flex items-center justify-center border border-[var(--border-subtle)]">
              <img src={item.icon} alt="" className="w-7 h-7 object-contain" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-sm font-semibold text-[var(--text-primary)] group-hover:text-white transition-colors">
                {item.label}
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-1 leading-relaxed">
                {item.description}
              </p>
            </div>
            <span className="text-[var(--text-muted)] group-hover:text-[var(--text-primary)] transition-all duration-300 group-hover:translate-x-1 mt-1 text-lg flex-shrink-0">
              →
            </span>
          </div>
        </a>
      ))}
    </div>
  );
}
