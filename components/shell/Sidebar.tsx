"use client";
import { useEffect } from "react";
import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import type { NavItem } from "./nav";

const SITE = process.env.NEXT_PUBLIC_CEY_WEBSITE_URL ?? "http://localhost:3000";

/** Fixe sur grand écran, en tiroir sur téléphone et tablette. */
export function Sidebar({ items, pathname, unread, open, onClose, onLogout }: {
  items: NavItem[]; pathname: string; unread: number; open: boolean; onClose: () => void; onLogout: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const groups = [...new Set(items.map((item) => item.group))];
  const row = "flex min-h-11 items-center gap-3.5 rounded-2xl px-3.5 text-[15px] font-medium transition-colors";

  return (
    <>
      {open ? <div className="fixed inset-0 z-40 bg-[rgb(17_20_61/0.6)] lg:hidden" onClick={onClose} aria-hidden="true" /> : null}
      <aside
        className={`on-dark fixed inset-y-0 left-0 z-50 flex w-[284px] flex-none flex-col bg-[var(--navy)] text-white transition-[translate,visibility] duration-300 ease-[var(--ease-out-expo)] lg:visible lg:static lg:translate-x-0 ${open ? "translate-x-0" : "invisible -translate-x-full"}`}
      >
        <div className="flex h-18 flex-none items-center gap-3 px-5">
          <img src="/icones/CEY.jpg" alt="" className="h-11 w-11 rounded-full object-cover" />
          <span className="font-display text-xl font-semibold">CEY Admin</span>
          <button type="button" onClick={onClose} aria-label="Fermer le menu" className="-mr-2 ml-auto flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/10 lg:hidden">
            <Icon name="close" size={24} />
          </button>
        </div>

        <nav aria-label="Menu principal" className="flex-1 space-y-5 overflow-y-auto px-3 py-3 [scrollbar-color:rgb(255_255_255/0.25)_transparent] [scrollbar-width:thin]">
          {groups.map((group) => (
            <div key={group || "principal"}>
              {group ? <p className="mb-1.5 px-3.5 text-sm text-[#b4bbf0]">{group}</p> : null}
              <ul className="space-y-0.5">
                {items.filter((item) => item.group === group).map((item) => {
                  const active = item.href === "/" ? pathname === "/" : pathname === item.href || pathname.startsWith(`${item.href}/`);
                  return (
                    <li key={item.href}>
                      <Link href={item.href} onClick={onClose} aria-current={active ? "page" : undefined} className={`${row} ${active ? "bg-[var(--brand)] text-white" : "text-[#e3e5f7] hover:bg-white/10 hover:text-white"}`}>
                        <Icon name={item.icon} variant={active ? "Bold" : "Linear"} size={21} />
                        {item.label}
                        {item.href === "/messages" && unread > 0 ? (
                          <span className={`ml-auto flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-[13px] font-semibold ${active ? "bg-white text-[var(--brand)]" : "bg-[var(--brand)] text-white"}`}>{unread > 99 ? "99+" : unread}</span>
                        ) : null}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="flex-none space-y-0.5 border-t border-white/15 p-3">
          <a href={SITE} target="_blank" rel="noreferrer" className={`${row} text-[#e3e5f7] hover:bg-white/10 hover:text-white`}><Icon name="external" size={21} />Voir le site</a>
          <button type="button" onClick={onLogout} className={`${row} w-full text-[#e3e5f7] hover:bg-white/10 hover:text-white`}><Icon name="logout" size={21} />Déconnexion</button>
        </div>
      </aside>
    </>
  );
}
