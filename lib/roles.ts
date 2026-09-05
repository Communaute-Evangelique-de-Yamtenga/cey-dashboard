export type AdminRole = "super_admin" | "admin" | "editeur" | "lecteur";

export const ROLE_LABELS: Record<AdminRole, string> = {
  super_admin: "Super Admin",
  admin: "Admin",
  editeur: "Éditeur",
  lecteur: "Lecteur",
};

export const ROLE_DESCRIPTIONS: Record<AdminRole, string> = {
  super_admin: "Accès total, y compris créer et supprimer des administrateurs.",
  admin: "Accès total et peut nommer un administrateur, mais ne peut pas en supprimer.",
  editeur: "Peut écrire, envoyer et mettre à jour le contenu, sans le supprimer.",
  lecteur: "Peut seulement consulter le contenu, sans aucune modification.",
};

export const ALL_ROLES: AdminRole[] = ["super_admin", "admin", "editeur", "lecteur"];

export function normalizeRole(role: string | null | undefined): AdminRole {
  if (role === "super_admin" || role === "admin" || role === "editeur" || role === "lecteur") {
    return role;
  }
  if (role === "annonces" || role === "evenements" || role === "pasteurs" || role === "construction") {
    return "editeur";
  }
  return "lecteur";
}

export function permissionsFor(role: AdminRole) {
  const canWrite = role !== "lecteur";
  const isFullAccess = role === "super_admin" || role === "admin";
  return {
    role,
    label: ROLE_LABELS[role],
    canWrite,
    canDeleteContent: isFullAccess,
    canManageUsers: isFullAccess,
    canCreateUsers: isFullAccess,
    canDeleteUsers: role === "super_admin",
    canAssignSuperAdmin: role === "super_admin",
  };
}

export function creatableRoles(actor: AdminRole): AdminRole[] {
  if (actor === "super_admin") return ALL_ROLES;
  if (actor === "admin") return ["admin", "editeur", "lecteur"];
  return [];
}

let currentRole: AdminRole | null = null;

export function setCurrentRole(role: AdminRole | null) {
  currentRole = role;
  if (typeof window !== "undefined" && role) {
    sessionStorage.setItem("cey-admin-role", role);
  }
}

export function getCurrentRole(): AdminRole | null {
  if (currentRole) return currentRole;
  if (typeof window === "undefined") return null;
  const stored = sessionStorage.getItem("cey-admin-role");
  return stored ? normalizeRole(stored) : null;
}
