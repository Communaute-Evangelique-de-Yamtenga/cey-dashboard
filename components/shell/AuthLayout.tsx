import type { ReactNode } from "react";

/** Écrans hors connexion : photo de l'église d'un côté, formulaire de l'autre. */
export function AuthLayout({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <div className="grid min-h-dvh bg-white lg:grid-cols-[1.1fr_1fr]">
      <div className="relative isolate hidden overflow-hidden bg-[var(--navy)] p-12 text-white lg:flex lg:flex-col lg:justify-end">
        <img src="/icones/connexion.webp" alt="" className="absolute inset-0 -z-20 h-full w-full object-cover" />
        <div className="absolute inset-0 -z-10 bg-linear-to-t from-[var(--brand)] from-15% via-[rgb(180_50_42/0.6)] to-[rgb(180_50_42/0.12)]" />
        <p className="max-w-[14em] font-display text-[44px] leading-[1.08] tracking-[-0.02em] xl:text-[54px]">
          <span className="block font-light">Au service de la</span>
          <span className="block font-bold">Communauté Évangélique de Yamtenga</span>
        </p>
      </div>
      <div className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-[400px] animate-fade-in">
          <img src="/icones/CEY.jpg" alt="Logo de la Communauté Évangélique de Yamtenga" className="h-16 w-16 rounded-full object-cover" />
          <h1 className="mt-7 font-display text-[38px] font-bold leading-tight tracking-[-0.02em]">{title}</h1>
          {description ? <p className="mt-2 text-[15px] text-[var(--text-secondary)]">{description}</p> : null}
          <div className="mt-8">{children}</div>
        </div>
      </div>
    </div>
  );
}
