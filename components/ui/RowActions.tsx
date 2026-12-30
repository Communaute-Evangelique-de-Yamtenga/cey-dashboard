"use client";
import type { ReactNode } from "react";
import { useAccess } from "@/lib/access";
import { Button } from "./Button";

/** Modifier / Supprimer, selon les droits du compte. */
export function RowActions({ subject, onEdit, onDelete, children, className = "" }: {
  /** Élément concerné, lu par les lecteurs d'écran. */
  subject: string; onEdit?: () => void; onDelete?: () => void; children?: ReactNode; className?: string;
}) {
  const { canWrite, canDeleteContent } = useAccess();
  if (!canWrite && !canDeleteContent) return null;
  return (
    <div className={`-ml-2.5 flex flex-none flex-wrap sm:-ml-3.5 lg:ml-0 ${className}`}>
      {canWrite ? children : null}
      {canWrite && onEdit ? <Button variant="ghost" size="sm" icon="edit" aria-label={`Modifier : ${subject}`} onClick={onEdit}>Modifier</Button> : null}
      {canDeleteContent && onDelete ? <Button variant="dangerGhost" size="sm" icon="trash" aria-label={`Supprimer : ${subject}`} onClick={onDelete}>Supprimer</Button> : null}
    </div>
  );
}
