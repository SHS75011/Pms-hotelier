import type { PlanRow, SpaceKind, Wing } from "@prisma/client";

/** Couleurs par type de chambre (dans l'ordre d'affichage des types). */
export const typePalette = [
  { fill: "#e0f2fe", stroke: "#38bdf8", text: "#0c4a6e", dot: "bg-sky-400", tile: "bg-sky-50 ring-sky-300 text-sky-900" },
  { fill: "#d1fae5", stroke: "#34d399", text: "#064e3b", dot: "bg-emerald-400", tile: "bg-emerald-50 ring-emerald-300 text-emerald-900" },
  { fill: "#fef3c7", stroke: "#fbbf24", text: "#78350f", dot: "bg-amber-400", tile: "bg-amber-50 ring-amber-300 text-amber-900" },
  { fill: "#ede9fe", stroke: "#a78bfa", text: "#4c1d95", dot: "bg-violet-400", tile: "bg-violet-50 ring-violet-300 text-violet-900" },
  { fill: "#ffe4e6", stroke: "#fb7185", text: "#881337", dot: "bg-rose-400", tile: "bg-rose-50 ring-rose-300 text-rose-900" },
  { fill: "#ccfbf1", stroke: "#2dd4bf", text: "#134e4a", dot: "bg-teal-400", tile: "bg-teal-50 ring-teal-300 text-teal-900" },
];

export const spaceKindLabels: Record<SpaceKind, string> = {
  ESCALIER: "Escalier",
  ASCENSEUR: "Ascenseur",
  SORTIE: "Sortie",
  TECHNIQUE: "Local technique",
  RANGEMENT: "Rangement",
  ACCUEIL: "Accueil",
  RESTAURATION: "Restauration",
  BIEN_ETRE: "Bien-être",
  PERSONNEL: "Personnel",
  BUREAU: "Bureau",
  EXTERIEUR: "Extérieur",
};

export const spaceKindColors: Record<SpaceKind, { fill: string; stroke: string; text: string }> = {
  ESCALIER: { fill: "#f5f5f4", stroke: "#78716c", text: "#292524" },
  ASCENSEUR: { fill: "#e7e5e4", stroke: "#78716c", text: "#292524" },
  SORTIE: { fill: "#dcfce7", stroke: "#16a34a", text: "#14532d" },
  TECHNIQUE: { fill: "#fafaf9", stroke: "#a8a29e", text: "#57534e" },
  RANGEMENT: { fill: "#fafaf9", stroke: "#a8a29e", text: "#57534e" },
  ACCUEIL: { fill: "#ccfbf1", stroke: "#14b8a6", text: "#134e4a" },
  RESTAURATION: { fill: "#ffedd5", stroke: "#fb923c", text: "#7c2d12" },
  BIEN_ETRE: { fill: "#cffafe", stroke: "#22d3ee", text: "#164e63" },
  PERSONNEL: { fill: "#f1f5f9", stroke: "#94a3b8", text: "#334155" },
  BUREAU: { fill: "#f1f5f9", stroke: "#94a3b8", text: "#334155" },
  EXTERIEUR: { fill: "#ecfccb", stroke: "#a3e635", text: "#365314" },
};

export const wingLabels: Record<Wing, string> = {
  NORD: "Aile nord",
  EST: "Aile est",
  SUD: "Aile sud",
  OUEST: "Aile ouest",
};

export const rowLabels: Record<PlanRow, string> = {
  FACADE: "Côté façade (sur rue)",
  COUR: "Côté cour (en saillie dans la cour)",
  CENTRE: "Dans la cour (occupe toute la cour)",
};

export function floorName(floor: number): string {
  if (floor < 0) return floor === -1 ? "Sous-sol (-1)" : `Sous-sol (${floor})`;
  if (floor === 0) return "Rez-de-chaussée";
  return `${floor}${floor === 1 ? "er" : "e"} étage`;
}

/** « 18 rue des Artistes » → « Rue des Artistes » */
export function streetOf(address: string): string {
  const street = address.replace(/^\s*\d+\s*(bis|ter)?\s*,?\s*/i, "").trim();
  return street ? street.charAt(0).toUpperCase() + street.slice(1) : "Rue";
}
