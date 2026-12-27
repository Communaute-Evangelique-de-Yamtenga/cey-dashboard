import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Icon } from "@/components/ui/Icon";
import { DateTile } from "@/components/ui/Page";
import { missingFields } from "@/lib/structures";
import { DashboardShortcuts } from "./components/dashboard-shortcuts";

export default async function DashboardPage() {
  const supabase = await createClient();
  const today = new Date().toISOString().slice(0, 10);
  const [annonces, evenements, messages, structures] = await Promise.all([
    supabase.from("annonces").select("*", { count: "exact", head: true }).eq("active", true),
    supabase.from("evenements").select("id, title, date, tag", { count: "exact" }).gte("date", today).order("date").limit(4),
    supabase.from("messages_contact").select("id, nom, message, created_at", { count: "exact" }).eq("lu", false).order("created_at", { ascending: false }).limit(4),
    supabase.from("structures").select("slug, id_sigle, full_name, public_cible, rendez_vous, description, mission, photo_principale").order("id_sigle"),
  ]);

  const unread = messages.count ?? 0;
  const upcoming = evenements.count ?? 0;
  const active = annonces.count ?? 0;
  const incomplete = (structures.data ?? []).map((s) => ({ ...s, missing: missingFields(s) })).filter((s) => s.missing.length > 0);

  const figures = [
    { href: "/evenements", value: upcoming, label: upcoming > 1 ? "événements à venir" : "événement à venir" },
    { href: "/annonces", value: active, label: active > 1 ? "annonces en ligne" : "annonce en ligne" },
  ];

  return (
    <div className="animate-fade-in">
      <div className="on-dark grid gap-5 text-white xl:grid-cols-[1.7fr_1fr]">
        <section className="flex flex-col justify-between rounded-[28px] bg-[var(--navy)] p-7 sm:p-10">
          <div>
            <p className="text-[15px] text-[#d0d4f0] first-letter:uppercase">
              {new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
            </p>
            <h1 className="mt-2 font-display text-[34px] leading-[1.08] tracking-[-0.02em] sm:text-[46px]">
              <span className="block font-light">Bienvenue,</span>
              <span className="block font-bold">voici où en est le site</span>
            </h1>
          </div>
          <ul className="mt-8 grid border-t border-white/20 sm:grid-cols-2 sm:gap-x-8">
            {figures.map((f) => (
              <li key={f.href} className="max-sm:border-b max-sm:border-white/20 max-sm:last:border-0">
                <Link href={f.href} className="group flex items-center gap-4 rounded-lg py-5 sm:pb-0 sm:pt-7">
                  <span className="font-display text-[44px] font-bold leading-none tabular-nums sm:text-[56px]">{f.value}</span>
                  <span className="text-[15px] leading-snug text-[#d0d4f0] group-hover:text-white group-hover:underline sm:max-w-[9em]">{f.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <Link href="/messages" className="group flex flex-col justify-between gap-8 rounded-[28px] bg-[var(--brand)] p-7 transition-colors hover:bg-[var(--brand-dark)] sm:p-10">
          <span>
            <span className="block font-display text-[88px] font-bold leading-[0.85] tracking-[-0.04em] tabular-nums sm:text-[120px]">{unread}</span>
            <span className="mt-4 block font-display text-2xl font-light sm:text-[28px]">{unread === 0 ? "message en attente" : unread > 1 ? "messages non lus" : "message non lu"}</span>
          </span>
          <span className="flex items-center gap-2.5 font-semibold">
            {unread === 0 ? "Voir les messages" : "Lire maintenant"}
            <Icon name="arrow" className="transition-transform group-hover:translate-x-1" />
          </span>
        </Link>
      </div>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-2">
        <Panel title="À lire" href="/messages" link="Tous les messages" empty="Aucun message en attente.">
          {(messages.data ?? []).map((m) => (
            <li key={m.id}>
              <Link href="/messages" className="block px-6 py-4 hover:bg-[var(--bg-surface-hover)] sm:px-7">
                <span className="flex items-baseline justify-between gap-4">
                  <span className="truncate font-semibold">{m.nom}</span>
                  <span className="flex-none text-sm text-[var(--text-muted)]">{new Date(m.created_at).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}</span>
                </span>
                <span className="mt-1 line-clamp-1 text-[15px] text-[var(--text-secondary)]">{m.message}</span>
              </Link>
            </li>
          ))}
        </Panel>

        <Panel title="Prochains rendez-vous" href="/evenements" link="Tous les événements" empty="Aucun événement à venir.">
          {(evenements.data ?? []).map((e) => (
            <li key={e.id} className="flex items-center gap-5 px-6 py-4 sm:px-7">
              <DateTile date={e.date} />
              <span className="min-w-0">
                <span className="block truncate font-semibold">{e.title}</span>
                {e.tag ? <span className="mt-0.5 block text-[15px] text-[var(--text-secondary)]">{e.tag}</span> : null}
              </span>
            </li>
          ))}
        </Panel>
      </div>

      {incomplete.length > 0 ? (
        <section className="mt-6 rounded-[24px] border border-[var(--border-subtle)] bg-white py-6">
          <h2 className="px-6 font-display text-2xl font-semibold sm:px-7">À compléter</h2>
          <p className="mt-1 px-6 text-[15px] text-[var(--text-secondary)] sm:px-7">Ces informations manquent sur les pages Structures du site.</p>
          <ul className="mt-4 divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)]">
            {incomplete.map((s) => (
              <li key={s.slug}>
                <Link href={`/structures/${s.slug}`} className="flex items-center gap-5 px-6 py-4 hover:bg-[var(--bg-surface-hover)] sm:px-7">
                  <span className="w-20 flex-none font-display text-lg font-bold">{s.id_sigle}</span>
                  <span className="min-w-0 flex-1 text-[15px] text-[var(--text-secondary)] first-letter:uppercase">{s.missing.join(", ")}</span>
                  <Icon name="arrow" className="text-[var(--accent-purple)]" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <h2 className="mb-4 mt-12 font-display text-2xl font-semibold">Que voulez-vous faire ?</h2>
      <DashboardShortcuts />
    </div>
  );
}

function Panel({ title, href, link, empty, children }: { title: string; href: string; link: string; empty: string; children: React.ReactNode[] }) {
  return (
    <section className="overflow-hidden rounded-[24px] border border-[var(--border-subtle)] bg-white">
      <div className="flex flex-wrap items-center justify-between gap-x-4 px-6 pb-3 pt-5 sm:px-7">
        <h2 className="font-display text-2xl font-semibold">{title}</h2>
        <Link href={href} className="inline-flex min-h-11 items-center text-[15px] font-semibold text-[var(--accent-purple)] hover:underline">{link}</Link>
      </div>
      {children.length > 0 ? (
        <ul className="divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)]">{children}</ul>
      ) : (
        <p className="border-t border-[var(--border-subtle)] px-6 py-8 text-[15px] text-[var(--text-secondary)] sm:px-7">{empty}</p>
      )}
    </section>
  );
}
