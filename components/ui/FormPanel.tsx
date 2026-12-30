import type { ReactNode } from "react";
import { Button } from "./Button";
import { Dialog } from "./Dialog";
import { FormError } from "./Field";

/** Volet latéral d'ajout ou de modification. */
export function FormPanel({ open, title, submitLabel, busy, error, onSubmit, onClose, children }: {
  open: boolean; title: string; submitLabel: string; busy: boolean; error: string; onSubmit: () => void; onClose: () => void; children: ReactNode;
}) {
  return (
    <Dialog side="panel" open={open} title={title} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); onSubmit(); }} className="space-y-5">
        {children}
        <FormError>{error}</FormError>
        <div className="flex flex-wrap gap-3 pt-1">
          <Button type="submit" busy={busy}>{busy ? "Enregistrement…" : submitLabel}</Button>
          <Button variant="secondary" onClick={onClose}>Annuler</Button>
        </div>
      </form>
    </Dialog>
  );
}
