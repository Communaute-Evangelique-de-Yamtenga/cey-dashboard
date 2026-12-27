"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { Button } from "./Button";
import { Icon } from "./Icon";

/**
 * Fenêtre native : le focus y reste et Échap la ferme.
 * `panel` : volet latéral pour les formulaires ; `center` : petite fenêtre pour confirmer.
 */
export function Dialog({ open, title, onClose, side = "center", dismissible = true, children }: {
  open: boolean; title: string; onClose: () => void; side?: "center" | "panel"; dismissible?: boolean; children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      // Sans cela, le navigateur place le curseur sur « Fermer ».
      dialog.querySelector<HTMLElement>("[data-body] :is(input:not([readonly]), textarea, select, button)")?.focus();
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => { e.preventDefault(); if (dismissible) onClose(); }}
      onMouseDown={(e) => { if (dismissible && e.target === e.currentTarget) onClose(); }}
      className={`app-dialog bg-white text-[var(--text-primary)] ${side === "panel"
        ? "app-dialog-panel m-0 ml-auto h-dvh max-h-none w-full max-w-[520px] sm:rounded-l-[28px]"
        : "m-auto w-[calc(100%-32px)] max-w-[440px] rounded-[28px]"}`}
    >
      {open ? (
        <div className={side === "panel" ? "flex h-full flex-col" : ""}>
          <div className={`flex items-center justify-between gap-4 px-6 pt-6 sm:px-8 ${side === "panel" ? "border-b border-[var(--border-subtle)] pb-5" : ""}`}>
            <h2 className="font-display text-2xl font-semibold leading-tight">{title}</h2>
            {dismissible ? (
              <button type="button" onClick={onClose} aria-label="Fermer" className="-mr-2 flex h-11 w-11 flex-none items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)]">
                <Icon name="close" size={24} />
              </button>
            ) : null}
          </div>
          <div data-body className={`px-6 pb-7 sm:px-8 ${side === "panel" ? "flex-1 overflow-y-auto pt-6" : "pt-3"}`}>{children}</div>
        </div>
      ) : null}
    </dialog>
  );
}

export function ConfirmDialog({ open, title, children, confirmLabel = "Supprimer", busy, onConfirm, onClose }: {
  open: boolean; title: string; children: ReactNode; confirmLabel?: string; busy?: boolean; onConfirm: () => void; onClose: () => void;
}) {
  return (
    <Dialog open={open} title={title} onClose={onClose}>
      <div className="text-[15px] leading-relaxed text-[var(--text-secondary)]">{children}</div>
      <div className="mt-7 flex flex-wrap justify-end gap-3">
        <Button variant="secondary" onClick={onClose} autoFocus>Annuler</Button>
        <Button variant="danger" icon="trash" busy={busy} onClick={onConfirm}>{confirmLabel}</Button>
      </div>
    </Dialog>
  );
}
