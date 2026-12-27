import type { ButtonHTMLAttributes } from "react";
import { Icon, type IconName } from "./Icon";

const VARIANTS = {
  primary: "bg-[var(--brand)] text-white hover:bg-[var(--brand-dark)]",
  secondary: "border border-[var(--border-medium)] bg-white text-[var(--text-primary)] hover:border-[var(--text-primary)]",
  ghost: "text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)]",
  danger: "bg-[var(--danger)] text-white hover:bg-[var(--danger-hover)]",
  dangerGhost: "text-[var(--text-secondary)] hover:bg-[var(--danger-tint)] hover:text-[var(--danger)]",
};

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof VARIANTS; icon?: IconName; size?: "md" | "sm"; busy?: boolean };

export function Button({ variant = "primary", icon, size = "md", busy = false, className = "", children, disabled, type = "button", ...rest }: Props) {
  return (
    <button
      type={type}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      className={`inline-flex flex-none items-center justify-center gap-2 whitespace-nowrap rounded-full font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${size === "sm" ? "min-h-10 px-3.5 text-sm max-sm:gap-1.5 max-sm:px-2.5" : "min-h-11 px-5 text-[15px]"} ${VARIANTS[variant]} ${className}`}
      {...rest}
    >
      {icon ? <Icon name={icon} size={size === "sm" ? 17 : 19} /> : null}
      {children}
    </button>
  );
}
