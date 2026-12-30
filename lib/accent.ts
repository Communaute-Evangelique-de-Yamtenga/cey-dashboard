export type AccentColor = "purple" | "blue" | "green" | "orange" | "pink";

/**
 * « purple » est la valeur enregistrée par défaut dans les comptes existants :
 * elle désigne désormais le bleu de l'église, pour que chacun retrouve l'identité CEY.
 */
export const ACCENTS: { value: AccentColor; label: string; color: string }[] = [
  { value: "purple", label: "Bleu CEY", color: "#2e3192" },
  { value: "blue", label: "Bleu vif", color: "#1d4ed8" },
  { value: "green", label: "Vert", color: "#15803d" },
  { value: "orange", label: "Orange", color: "#c2410c" },
  { value: "pink", label: "Rose", color: "#be185d" },
];

export function applyAccentColor(value: string) {
  const accent = ACCENTS.find((a) => a.value === value) ?? ACCENTS[0];
  document.documentElement.style.setProperty("--accent-purple", accent.color);
}
