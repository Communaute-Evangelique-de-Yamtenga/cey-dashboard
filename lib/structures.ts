export interface Structure {
  slug: string; id_sigle: string; full_name: string; public_cible: string; rendez_vous: string;
  description: string; mission: string; photo_principale: string | null; photo_bureau: string | null;
}

const FIELDS = { full_name: "nom complet", public_cible: "public", rendez_vous: "rendez-vous", description: "description", mission: "mission", photo_principale: "photo" } as const;

/** Champs vides ou encore « à compléter » : le site public les masque. */
export function missingFields(structure: Partial<Record<keyof Structure, unknown>>) {
  return (Object.keys(FIELDS) as (keyof typeof FIELDS)[])
    .filter((key) => {
      const value = structure[key];
      return typeof value !== "string" || !value.trim() || /à (compléter|préciser)/i.test(value);
    })
    .map((key) => FIELDS[key]);
}
