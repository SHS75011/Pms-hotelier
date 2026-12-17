import { prisma } from "@/lib/db";
import type { SeasonInput } from "@/lib/pricing";

/** Saisons avec leurs prix, au format attendu par le moteur de calcul. */
export async function loadSeasons(): Promise<(SeasonInput & { color: string })[]> {
  return prisma.season.findMany({
    orderBy: [{ startDate: "asc" }, { priority: "desc" }],
    include: { rates: { select: { roomTypeId: true, priceCents: true } } },
  });
}
