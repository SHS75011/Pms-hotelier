// Calcul des tarifs : logique pure, sans accès à la base, pour être testable.

export type SeasonInput = {
  id: number;
  name: string;
  startDate: Date; // première nuit incluse
  endDate: Date; // dernière nuit incluse
  priority: number;
  minStay: number;
  weekendSupplementPct: number;
  rates: { roomTypeId: number; priceCents: number }[];
};

export type RoomTypeInput = {
  id: number;
  basePriceCents: number;
  baseOccupancy: number;
  extraPersonCents: number;
};

export type RatePlanInput = {
  adjustmentPct: number;
  breakfastIncluded: boolean;
  minStay: number;
};

export type QuoteInput = {
  checkIn: Date;
  checkOut: Date;
  adults: number;
  children: number;
  roomType: RoomTypeInput;
  ratePlan: RatePlanInput;
  seasons: SeasonInput[];
  breakfastPriceCents: number;
  cityTaxCents: number;
};

export type NightQuote = {
  date: Date;
  seasonName: string | null;
  basePriceCents: number;
  weekendSupplementCents: number;
  adjustmentCents: number;
  extraPersonCents: number;
  breakfastCents: number;
  totalCents: number;
};

export type Quote = {
  nights: NightQuote[];
  accommodationCents: number;
  cityTaxCents: number;
  totalCents: number;
  requiredMinStay: number;
  minStayRespected: boolean;
};

const DAY_MS = 24 * 60 * 60 * 1000;

/** Normalise une date à minuit UTC (les dates de séjour n'ont pas d'heure). */
export function toDay(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

export function nightsBetween(checkIn: Date, checkOut: Date): Date[] {
  const nights: Date[] = [];
  for (let t = toDay(checkIn).getTime(); t < toDay(checkOut).getTime(); t += DAY_MS) {
    nights.push(new Date(t));
  }
  return nights;
}

/** Saison applicable à une nuit : la plus prioritaire parmi celles qui la couvrent. */
export function seasonForDate<S extends SeasonInput>(date: Date, seasons: S[]): S | null {
  const t = toDay(date).getTime();
  let best: S | null = null;
  for (const s of seasons) {
    if (toDay(s.startDate).getTime() <= t && t <= toDay(s.endDate).getTime()) {
      if (!best || s.priority > best.priority) best = s;
    }
  }
  return best;
}

/** Nuits du vendredi et du samedi. */
export function isWeekendNight(date: Date): boolean {
  const day = toDay(date).getUTCDay();
  return day === 5 || day === 6;
}

/** Prix de la chambre pour une nuit, avant offre commerciale. */
export function nightlyRoomPrice(date: Date, roomType: RoomTypeInput, seasons: SeasonInput[]) {
  const season = seasonForDate(date, seasons);
  const seasonal = season?.rates.find((r) => r.roomTypeId === roomType.id);
  const base = seasonal?.priceCents ?? roomType.basePriceCents;
  const weekend =
    season && isWeekendNight(date) ? Math.round((base * season.weekendSupplementPct) / 100) : 0;
  return { season, base, weekend };
}

export function quoteStay(input: QuoteInput): Quote {
  const persons = input.adults + input.children;
  const extraPersons = Math.max(0, persons - input.roomType.baseOccupancy);
  const nights = nightsBetween(input.checkIn, input.checkOut).map((date): NightQuote => {
    const { season, base, weekend } = nightlyRoomPrice(date, input.roomType, input.seasons);
    const adjustment = Math.round(((base + weekend) * input.ratePlan.adjustmentPct) / 100);
    const extra = extraPersons * input.roomType.extraPersonCents;
    const breakfast = input.ratePlan.breakfastIncluded ? persons * input.breakfastPriceCents : 0;
    return {
      date,
      seasonName: season?.name ?? null,
      basePriceCents: base,
      weekendSupplementCents: weekend,
      adjustmentCents: adjustment,
      extraPersonCents: extra,
      breakfastCents: breakfast,
      totalCents: base + weekend + adjustment + extra + breakfast,
    };
  });

  const accommodationCents = nights.reduce((sum, n) => sum + n.totalCents, 0);
  // La taxe de séjour ne s'applique qu'aux adultes (les mineurs en sont exonérés).
  const cityTaxCents = input.adults * nights.length * input.cityTaxCents;
  const requiredMinStay = Math.max(
    input.ratePlan.minStay,
    ...nights.map((n) => seasonForDate(n.date, input.seasons)?.minStay ?? 1),
  );

  return {
    nights,
    accommodationCents,
    cityTaxCents,
    totalCents: accommodationCents + cityTaxCents,
    requiredMinStay,
    minStayRespected: nights.length >= requiredMinStay,
  };
}
