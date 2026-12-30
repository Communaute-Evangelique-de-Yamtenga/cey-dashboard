import type { IconName } from "@/components/ui/Icon";

export type NavItem = { href: string; label: string; icon: IconName; group: string; keywords: string[] };

/** Regroupé par usage ; l'ordre est celui du menu. */
export const nav: NavItem[] = [
  { group: "", href: "/", label: "Tableau de bord", icon: "home", keywords: ["accueil", "home", "dashboard", "statistiques", "résumé"] },
  { group: "", href: "/messages", label: "Messages", icon: "mail", keywords: ["contact", "email", "courrier", "boîte de réception", "requêtes", "messages reçus"] },
  { group: "Vie de l'église", href: "/annonces", label: "Annonces", icon: "announce", keywords: ["publier", "publication", "news", "nouvelles", "communiqués", "actualités"] },
  { group: "Vie de l'église", href: "/evenements", label: "Événements", icon: "calendar", keywords: ["calendrier", "event", "date", "réunion", "rencontre", "culte", "programme"] },
  { group: "Vie de l'église", href: "/programme", label: "Programme", icon: "clock", keywords: ["planning", "horaire", "semaine", "activités", "agenda", "récurrent"] },
  { group: "Qui nous sommes", href: "/structures", label: "Structures", icon: "people", keywords: ["département", "organisation", "groupe", "ministères", "départements", "groupes", "jeunesse", "femmes", "hommes", "enfants", "asc", "jad", "denad", "mheb"] },
  { group: "Qui nous sommes", href: "/pasteurs", label: "Pasteurs", icon: "pastors", keywords: ["clergé", "responsable", "leader", "dirigeants", "équipe", "serviteurs", "ministres"] },
  { group: "Le site", href: "/hero-image", label: "Image à la une", icon: "image", keywords: ["bannière", "photo", "header", "accueil image", "couverture", "carrousel", "slider"] },
  { group: "Le site", href: "/construction", label: "Construction", icon: "building", keywords: ["chantier", "travaux", "bâtiment", "temple", "projet", "futur", "évolution", "photos chantier"] },
  { group: "Le site", href: "/localisation", label: "Localisation", icon: "pin", keywords: ["carte", "map", "adresse", "lieu", "gps", "itinéraire", "position", "annexe", "principale", "paroisse", "chapelle"] },
  { group: "Le site", href: "/infos-contact", label: "Infos contact", icon: "phone", keywords: ["téléphone", "adresse", "horaires", "mail", "contactez-nous", "coordonnées", "réseaux"] },
  { group: "Administration", href: "/utilisateurs", label: "Utilisateurs", icon: "shield", keywords: ["admin", "compte", "rôle", "gestion", "administrateurs", "membres", "accès", "sécurité", "mot de passe"] },
  { group: "Administration", href: "/parametres", label: "Paramètres", icon: "settings", keywords: ["profil", "apparence", "couleur", "notifications", "langue", "mot de passe"] },
];
