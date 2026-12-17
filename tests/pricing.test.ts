import { test } from "node:test";
import assert from "node:assert/strict";
import { quoteStay, seasonForDate, type SeasonInput } from "../src/lib/pricing";

const d = (s: string) => new Date(`${s}T00:00:00Z`);

const seasons: SeasonInput[] = [
  {
    id: 1, name: "Haute saison", startDate: d("2027-07-01"), endDate: d("2027-08-31"),
    priority: 1, minStay: 2, weekendSupplementPct: 10,
    rates: [{ roomTypeId: 1, priceCents: 20000 }],
  },
  {
    id: 2, name: "Festival", startDate: d("2027-07-10"), endDate: d("2027-07-12"),
    priority: 5, minStay: 3, weekendSupplementPct: 0,
    rates: [{ roomTypeId: 1, priceCents: 30000 }],
  },
];
const roomType = { id: 1, basePriceCents: 12000, baseOccupancy: 2, extraPersonCents: 3000 };
const flexible = { adjustmentPct: 0, breakfastIncluded: false, minStay: 1 };

test("hors saison : tarif de base", () => {
  const q = quoteStay({
    checkIn: d("2027-03-02"), checkOut: d("2027-03-04"), adults: 2, children: 0,
    roomType, ratePlan: flexible, seasons, breakfastPriceCents: 1800, cityTaxCents: 250,
  });
  assert.equal(q.nights.length, 2);
  assert.equal(q.accommodationCents, 24000);
  assert.equal(q.cityTaxCents, 1000);
  assert.equal(q.totalCents, 25000);
});

test("la saison la plus prioritaire l'emporte", () => {
  assert.equal(seasonForDate(d("2027-07-11"), seasons)?.name, "Festival");
  assert.equal(seasonForDate(d("2027-07-13"), seasons)?.name, "Haute saison");
  assert.equal(seasonForDate(d("2027-09-01"), seasons), null);
});

test("supplément week-end, offre non remboursable, petit-déjeuner et personne en plus", () => {
  // Vendredi 2 juillet 2027 : nuit de week-end en haute saison.
  const q = quoteStay({
    checkIn: d("2027-07-02"), checkOut: d("2027-07-03"), adults: 2, children: 1,
    roomType, ratePlan: { adjustmentPct: -10, breakfastIncluded: true, minStay: 1 },
    seasons, breakfastPriceCents: 1800, cityTaxCents: 250,
  });
  const n = q.nights[0];
  assert.equal(n.basePriceCents, 20000);
  assert.equal(n.weekendSupplementCents, 2000);
  assert.equal(n.adjustmentCents, -2200);
  assert.equal(n.extraPersonCents, 3000);
  assert.equal(n.breakfastCents, 5400);
  assert.equal(n.totalCents, 28200);
  assert.equal(q.cityTaxCents, 500); // enfants exonérés
  assert.equal(q.requiredMinStay, 2);
  assert.equal(q.minStayRespected, false);
});
