import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";

const CONTROL =
  "w-full rounded-2xl border border-[var(--border-medium)] bg-white px-4 py-3 text-[15px] text-[var(--text-primary)] transition-colors placeholder:text-[var(--text-muted)] hover:border-[var(--text-muted)] focus:border-[var(--accent-purple)] focus:outline-2 focus:outline-offset-0 focus:outline-[var(--accent-purple)] read-only:bg-[var(--bg-body)]";

type Shared = { label: string; hint?: ReactNode; className?: string };

function Shell({ id, label, hint, className = "", children }: Shared & { id: string; children: ReactNode }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-2 block text-sm font-medium text-[var(--text-primary)]">{label}</label>
      {children}
      {hint ? <p id={`${id}-hint`} className="mt-2 text-sm text-[var(--text-muted)]">{hint}</p> : null}
    </div>
  );
}

export function Input({ label, hint, className, ...rest }: Shared & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return <Shell {...{ id, label, hint, className }}><input id={id} aria-describedby={hint ? `${id}-hint` : undefined} className={CONTROL} {...rest} /></Shell>;
}

export function Textarea({ label, hint, className, ...rest }: Shared & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  return <Shell {...{ id, label, hint, className }}><textarea id={id} aria-describedby={hint ? `${id}-hint` : undefined} className={`${CONTROL} resize-y`} {...rest} /></Shell>;
}

export function Select({ label, hint, className, ...rest }: Shared & SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId();
  return <Shell {...{ id, label, hint, className }}><select id={id} aria-describedby={hint ? `${id}-hint` : undefined} className={CONTROL} {...rest} /></Shell>;
}

export function FormError({ children }: { children: ReactNode }) {
  return children ? <p role="alert" className="rounded-2xl bg-[var(--danger-tint)] px-4 py-3 text-sm font-medium text-[var(--danger)]">{children}</p> : null;
}
