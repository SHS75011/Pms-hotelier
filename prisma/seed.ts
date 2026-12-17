// Données de démonstration : un boutique hôtel fictif de 60 chambres à Paris 14e.
// Lancer avec : npm run db:seed (efface et recrée toutes les données).
import { PrismaClient, type BedType, type RoomView } from "@prisma/client";

const prisma = new PrismaClient();
const d = (s: string) => new Date(`${s}T00:00:00Z`);
const eur = (n: number) => Math.round(n * 100);

async function main() {
  await prisma.ratePlan.deleteMany();
  await prisma.cancellationPolicy.deleteMany();
  await prisma.seasonRate.deleteMany();
  await prisma.season.deleteMany();
  await prisma.room.deleteMany();
  await prisma.roomType.deleteMany();
  await prisma.hotel.deleteMany();

  await prisma.hotel.create({
    data: {
      name: "Hôtel Le Quatorze",
      stars: 4,
      description:
        "Boutique hôtel de 60 chambres sur 6 étages, au cœur du 14e arrondissement, entre Montparnasse et Denfert-Rochereau. Bar à cocktails, patio végétalisé et suites avec vue sur les toits de Paris.",
      address: "18 rue des Artistes",
      postalCode: "75014",
      city: "Paris",
      country: "France",
      phone: "+33 1 40 00 00 00",
      email: "bonjour@le-quatorze.example",
      website: "https://le-quatorze.example",
      checkInTime: "15:00",
      checkOutTime: "12:00",
      currency: "EUR",
      vatRate: 10,
      cityTaxCents: eur(5.2),
      breakfastPriceCents: eur(26),
    },
  });

  const types: {
    code: string; name: string; description: string; bedType: BedType; sizeM2: number;
    baseOccupancy: number; maxAdults: number; maxChildren: number; base: number; extra: number;
    amenities: string[];
  }[] = [
    {
      code: "CLA", name: "Chambre Classique", bedType: "QUEEN", sizeM2: 18, baseOccupancy: 2,
      maxAdults: 2, maxChildren: 0, base: 190, extra: 0,
      description: "Chambre cosy et fonctionnelle, idéale pour un séjour en solo ou en couple.",
      amenities: ["Wi-Fi", "Climatisation", "Douche à l'italienne", "Coffre-fort", "Plateau de courtoisie", "Télévision"],
    },
    {
      code: "SUP", name: "Chambre Supérieure", bedType: "KING_OR_TWIN", sizeM2: 23, baseOccupancy: 2,
      maxAdults: 2, maxChildren: 1, base: 230, extra: 40,
      description: "Plus spacieuse, lit king size ou lits jumeaux, coin bureau.",
      amenities: ["Wi-Fi", "Climatisation", "Douche à l'italienne", "Coffre-fort", "Machine à café", "Minibar", "Télévision"],
    },
    {
      code: "DLX", name: "Chambre Deluxe", bedType: "KING", sizeM2: 29, baseOccupancy: 2,
      maxAdults: 2, maxChildren: 1, base: 290, extra: 40,
      description: "Étages élevés, salle de bain avec baignoire, décoration Art déco.",
      amenities: ["Wi-Fi", "Climatisation", "Baignoire", "Coffre-fort", "Machine à café", "Minibar", "Peignoirs", "Télévision"],
    },
    {
      code: "EXE", name: "Chambre Exécutive", bedType: "KING", sizeM2: 35, baseOccupancy: 2,
      maxAdults: 3, maxChildren: 1, base: 360, extra: 50,
      description: "Coin salon, grand bureau et accès au salon exécutif (petit-déjeuner et rafraîchissements).",
      amenities: ["Wi-Fi", "Climatisation", "Baignoire et douche", "Coin salon", "Accès salon exécutif", "Machine à café", "Minibar", "Peignoirs", "Enceinte Bluetooth"],
    },
    {
      code: "SUI", name: "Suite", bedType: "KING", sizeM2: 47, baseOccupancy: 2,
      maxAdults: 3, maxChildren: 2, base: 520, extra: 50,
      description: "Chambre et salon séparés, au dernier étage, avec terrasse privée et vue sur les toits de Paris.",
      amenities: ["Wi-Fi", "Climatisation", "Baignoire et douche", "Salon séparé", "Terrasse privée", "Canapé-lit", "Accès salon exécutif", "Machine à café", "Minibar", "Peignoirs", "Enceinte Bluetooth"],
    },
  ];

  const typeByCode: Record<string, { id: number; base: number }> = {};
  for (const [i, t] of types.entries()) {
    const created = await prisma.roomType.create({
      data: {
        code: t.code, name: t.name, description: t.description, bedType: t.bedType, sizeM2: t.sizeM2,
        baseOccupancy: t.baseOccupancy, maxAdults: t.maxAdults, maxChildren: t.maxChildren,
        basePriceCents: eur(t.base), extraPersonCents: eur(t.extra), amenities: t.amenities, sortOrder: i,
      },
    });
    typeByCode[t.code] = { id: created.id, base: t.base };
  }

  // Plan des étages validé par la direction : 60 chambres sur 6 étages.
  // Aux 1er, 2e et 3e, une Supérieure et une Classique communicantes à chaque bout du couloir.
  const floorPlan: Record<number, string[]> = {
    1: ["SUP", "CLA", "CLA", "CLA", "CLA", "SUP", "SUP", "CLA", "CLA", "CLA", "CLA", "SUP"],
    2: ["SUP", "CLA", "CLA", "CLA", "CLA", "SUP", "SUP", "CLA", "CLA", "CLA", "CLA", "SUP"],
    3: ["SUP", "CLA", "CLA", "CLA", "CLA", "SUP", "SUP", "CLA", "CLA", "CLA", "CLA", "SUP"],
    4: ["SUP", "SUP", "SUP", "SUP", "SUP", "DLX", "DLX", "DLX", "DLX"],
    5: ["DLX", "DLX", "DLX", "DLX", "DLX", "EXE", "EXE", "EXE"],
    6: ["EXE", "EXE", "EXE", "EXE", "SUI", "SUI", "SUI"],
  };
  // Paires de chambres communicantes.
  const connecting: [string, string][] = [
    ["101", "102"], ["111", "112"],
    ["201", "202"], ["211", "212"],
    ["301", "302"], ["311", "312"],
    ["405", "406"],
    ["505", "506"],
    ["606", "607"],
  ];
  const connectedTo: Record<string, string> = {};
  for (const [x, y] of connecting) {
    connectedTo[x] = y;
    connectedTo[y] = x;
  }
  const specifics: Record<string, { accessible?: boolean; features?: string[]; notes?: string; active?: boolean; view?: RoomView; sizeM2?: number }> = {
    "103": { accessible: true, features: ["Douche accessible PMR", "Barres d'appui"], view: "PATIO" },
    "104": { accessible: true, features: ["Douche accessible PMR", "Barres d'appui"], view: "PATIO" },
    "208": { notes: "Rénovation de la salle de bain jusqu'à fin janvier.", active: false },
    "501": { features: ["Balcon filant"], view: "MONUMENT" },
    "503": { features: ["Balcon filant"], view: "MONUMENT" },
    "601": { view: "TOITS" },
    "602": { view: "TOITS" },
    "603": { view: "TOITS" },
    "604": { view: "TOITS", accessible: true, features: ["Douche accessible PMR"] },
    "605": { view: "MONUMENT", features: ["Terrasse 14 m²"], sizeM2: 51, notes: "Suite signature." },
    "606": { view: "TOITS", features: ["Terrasse 10 m²"], sizeM2: 47 },
    "607": { view: "TOITS", features: ["Terrasse 12 m²"], sizeM2: 49, notes: "Peut former un appartement familial avec la 606." },
  };
  for (const [floorStr, codes] of Object.entries(floorPlan)) {
    const floor = Number(floorStr);
    for (const [i, code] of codes.entries()) {
      const number = `${floor}${String(i + 1).padStart(2, "0")}`;
      const sp = specifics[number] ?? {};
      // Les Classiques font 18 ou 19 m² selon leur position.
      const size = sp.sizeM2 ?? (code === "CLA" ? (i % 2 === 0 ? 19 : 18) : null);
      await prisma.room.create({
        data: {
          number, floor, roomTypeId: typeByCode[code].id,
          view: sp.view ?? ((i + 1) % 2 === 1 ? "RUE" : "COUR"),
          sizeM2: size,
          accessible: sp.accessible ?? false, connectingRoom: connectedTo[number] ?? null,
          features: sp.features ?? [], notes: sp.notes ?? "", active: sp.active ?? true,
        },
      });
    }
  }

  // Saisons parisiennes : coefficient appliqué au tarif de base, arrondi à 5 €.
  // À Paris, le week-end est plutôt plus calme que la semaine (clientèle d'affaires).
  const seasons: {
    name: string; start: string; end: string; color: string; priority: number;
    minStay: number; weekend: number; coef: number;
  }[] = [
    { name: "Basse saison hiver", start: "2026-11-02", end: "2026-12-17", color: "#0ea5e9", priority: 1, minStay: 1, weekend: 0, coef: 0.85 },
    { name: "Fêtes de fin d'année", start: "2026-12-18", end: "2027-01-03", color: "#dc2626", priority: 5, minStay: 2, weekend: 0, coef: 1.2 },
    { name: "Basse saison", start: "2027-01-04", end: "2027-02-28", color: "#0ea5e9", priority: 1, minStay: 1, weekend: 0, coef: 0.85 },
    { name: "Fashion Week (mars)", start: "2027-03-01", end: "2027-03-09", color: "#7c3aed", priority: 10, minStay: 3, weekend: 0, coef: 1.5 },
    { name: "Moyenne saison", start: "2027-03-01", end: "2027-03-31", color: "#f59e0b", priority: 1, minStay: 1, weekend: 0, coef: 1 },
    { name: "Haute saison printemps", start: "2027-04-01", end: "2027-06-30", color: "#e11d48", priority: 1, minStay: 1, weekend: 10, coef: 1.2 },
    { name: "Été", start: "2027-07-01", end: "2027-08-31", color: "#f59e0b", priority: 1, minStay: 1, weekend: 10, coef: 0.95 },
    { name: "Haute saison automne", start: "2027-09-01", end: "2027-10-31", color: "#e11d48", priority: 1, minStay: 1, weekend: 0, coef: 1.2 },
    { name: "Fashion Week (automne)", start: "2027-09-27", end: "2027-10-05", color: "#7c3aed", priority: 10, minStay: 3, weekend: 0, coef: 1.5 },
    { name: "Basse saison hiver", start: "2027-11-01", end: "2027-12-19", color: "#0ea5e9", priority: 1, minStay: 1, weekend: 0, coef: 0.85 },
  ];
  for (const s of seasons) {
    await prisma.season.create({
      data: {
        name: s.name, startDate: d(s.start), endDate: d(s.end), color: s.color, priority: s.priority,
        minStay: s.minStay, weekendSupplementPct: s.weekend,
        rates: {
          create: Object.values(typeByCode).map((t) => ({
            roomTypeId: t.id,
            priceCents: eur(Math.round((t.base * s.coef) / 5) * 5),
          })),
        },
      },
    });
  }

  const flexible = await prisma.cancellationPolicy.create({
    data: {
      name: "Flexible 48 h",
      description: "Annulation gratuite jusqu'à 48 h avant l'arrivée. Au-delà, ou en cas de non-présentation, la première nuit est facturée.",
      freeUntilHours: 48, penaltyType: "FIRST_NIGHT", depositPercent: 0,
    },
  });
  const semiFlex = await prisma.cancellationPolicy.create({
    data: {
      name: "Semi-flexible 7 jours",
      description: "Annulation gratuite jusqu'à 7 jours avant l'arrivée. Au-delà, 50 % du séjour est retenu. Acompte de 30 % à la réservation.",
      freeUntilHours: 168, penaltyType: "PERCENT", penaltyPercent: 50, depositPercent: 30,
    },
  });
  const nonRefundable = await prisma.cancellationPolicy.create({
    data: {
      name: "Non remboursable",
      description: "Séjour payé intégralement à la réservation, non modifiable et non remboursable.",
      freeUntilHours: 0, penaltyType: "FULL_STAY", depositPercent: 100,
    },
  });

  await prisma.ratePlan.createMany({
    data: [
      { code: "FLEX", name: "Tarif flexible", description: "Meilleur tarif du jour, chambre seule.", adjustmentPct: 0, cancellationPolicyId: flexible.id },
      { code: "FLEX-BB", name: "Flexible petit-déjeuner inclus", description: "Tarif flexible avec petit-déjeuner pour tous les occupants.", adjustmentPct: 0, breakfastIncluded: true, cancellationPolicyId: flexible.id },
      { code: "NRF", name: "Non remboursable", description: "Prix réduit en échange d'un prépaiement total.", adjustmentPct: -12, cancellationPolicyId: nonRefundable.id },
      { code: "LONG", name: "Séjour long", description: "À partir de 5 nuits, 15 % de remise.", adjustmentPct: -15, minStay: 5, cancellationPolicyId: semiFlex.id },
    ],
  });

  console.log("Données de démonstration créées : Hôtel Le Quatorze, 5 types, 60 chambres, 10 saisons, 4 offres.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
