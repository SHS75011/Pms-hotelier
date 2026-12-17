import type { BedType, PenaltyType, RoomView } from "@prisma/client";

export const bedTypeLabels: Record<BedType, string> = {
  DOUBLE: "Lit double (140)",
  QUEEN: "Lit queen size (160)",
  KING: "Lit king size (180)",
  TWIN: "Lits jumeaux",
  KING_OR_TWIN: "King size ou lits jumeaux",
  SINGLE: "Lit simple",
};

export const viewLabels: Record<RoomView, string> = {
  RUE: "Côté rue",
  COUR: "Côté cour",
  JARDIN: "Vue jardin",
  PATIO: "Vue patio",
  TOITS: "Vue sur les toits",
  MONUMENT: "Vue monument",
};

export const penaltyLabels: Record<PenaltyType, string> = {
  NONE: "Aucune pénalité",
  FIRST_NIGHT: "Première nuit facturée",
  PERCENT: "Pourcentage du séjour",
  FULL_STAY: "Totalité du séjour",
};

const euroFormatter = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });
const euroRound = new Intl.NumberFormat("fr-FR", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});

/** Montant en centimes → « 140,00 € » (ou « 140 € » si rond). */
export function euros(cents: number): string {
  return cents % 100 === 0 ? euroRound.format(cents / 100) : euroFormatter.format(cents / 100);
}

/** Saisie utilisateur en euros (« 140 », « 140,50 ») → centimes. */
export function parseEuros(value: string): number | null {
  const normalized = value.replace(/\s|€/g, "").replace(",", ".");
  if (normalized === "") return null;
  const n = Number(normalized);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : null;
}

/** Centimes → valeur de champ de formulaire (« 140 » ou « 140,5 »). */
export function centsToInput(cents: number): string {
  return (cents / 100).toString().replace(".", ",");
}

const dateFormatter = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const shortDateFormatter = new Intl.DateTimeFormat("fr-FR", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

export function formatDate(d: Date): string {
  return dateFormatter.format(d);
}

export function formatShortDate(d: Date): string {
  return shortDateFormatter.format(d);
}

/** Date → « 2027-07-01 » pour les champs <input type="date">. */
export function dateToInput(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/** Date du jour à Paris, à minuit UTC. */
export function todayInParis(): Date {
  const s = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());
  return new Date(`${s}T00:00:00Z`);
}

export function formatHours(h: number): string {
  if (h === 0) return "jamais gratuite";
  if (h % 24 === 0) {
    const days = h / 24;
    return `${days} jour${days > 1 ? "s" : ""} avant l'arrivée`;
  }
  return `${h} h avant l'arrivée`;
}

/** Texte libre « a, b ; c » ou une ligne par élément → liste propre. */
export function parseList(value: string): string[] {
  return value
    .split(/[\n,;]/)
    .map((s) => s.trim())
    .filter(Boolean);
}
