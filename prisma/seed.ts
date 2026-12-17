// Données de démonstration : un boutique hôtel fictif à Marseille.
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
      name: "Maison Azur",
      stars: 4,
      description:
        "Boutique hôtel de 16 chambres installé dans une maison d'armateur du XIXe siècle, entre le Vieux-Port et la Corniche. Jardin méditerranéen, rooftop avec vue sur la mer.",
      address: "12 rue des Pêcheurs",
      postalCode: "13007",
      city: "Marseille",
      country: "France",
      phone: "+33 4 91 00 00 00",
      email: "bonjour@maison-azur.example",
      website: "https://maison-azur.example",
      checkInTime: "15:00",
      checkOutTime: "11:00",
      currency: "EUR",
      vatRate: 10,
      cityTaxCents: eur(2.88),
      breakfastPriceCents: eur(22),
    },
  });

  const types: {
    code: string; name: string; description: string; bedType: BedType; sizeM2: number;
    baseOccupancy: number; maxAdults: number; maxChildren: number; base: number; extra: number;
    amenities: string[];
  }[] = [
    {
      code: "CLA", name: "Chambre Classique", bedType: "QUEEN", sizeM2: 18, baseOccupancy: 2,
      maxAdults: 2, maxChildren: 0, base: 140, extra: 0,
      description: "Chambre cosy donnant sur la cour intérieure, calme et lumineuse.",
      amenities: ["Wi-Fi", "Climatisation", "Douche à l'italienne", "Coffre-fort", "Plateau de courtoisie"],
    },
    {
      code: "SUP", name: "Chambre Supérieure", bedType: "KING_OR_TWIN", sizeM2: 22, baseOccupancy: 2,
      maxAdults: 2, maxChildren: 1, base: 170, extra: 35,
      description: "Plus spacieuse, avec vue sur le jardin méditerranéen.",
      amenities: ["Wi-Fi", "Climatisation", "Douche à l'italienne", "Coffre-fort", "Machine à café", "Minibar"],
    },
    {
      code: "DLX", name: "Deluxe Vue Mer", bedType: "KING", sizeM2: 26, baseOccupancy: 2,
      maxAdults: 2, maxChildren: 1, base: 230, extra: 35,
      description: "Vue dégagée sur la mer et les îles du Frioul.",
      amenities: ["Wi-Fi", "Climatisation", "Baignoire", "Coffre-fort", "Machine à café", "Minibar", "Peignoirs"],
    },
    {
      code: "JSU", name: "Junior Suite Terrasse", bedType: "KING", sizeM2: 35, baseOccupancy: 2,
      maxAdults: 3, maxChildren: 1, base: 320, extra: 45,
      description: "Coin salon et terrasse privée meublée face à la mer.",
      amenities: ["Wi-Fi", "Climatisation", "Baignoire et douche", "Terrasse privée", "Machine à café", "Minibar", "Peignoirs", "Enceinte Bluetooth"],
    },
    {
      code: "SFA", name: "Suite Familiale", bedType: "KING", sizeM2: 48, baseOccupancy: 2,
      maxAdults: 2, maxChildren: 2, base: 410, extra: 40,
      description: "Deux espaces séparés : chambre parentale et coin enfants avec canapé-lit.",
      amenities: ["Wi-Fi", "Climatisation", "Baignoire et douche", "Canapé-lit", "Machine à café", "Minibar", "Peignoirs", "Lit bébé sur demande"],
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

  const rooms: {
    number: string; floor: number; type: string; view: RoomView; accessible?: boolean;
    connectingRoom?: string; features?: string[]; notes?: string; active?: boolean;
  }[] = [
    { number: "101", floor: 1, type: "CLA", view: "COUR", accessible: true, features: ["Douche accessible PMR", "Barres d'appui"] },
    { number: "102", floor: 1, type: "CLA", view: "COUR" },
    { number: "103", floor: 1, type: "SUP", view: "JARDIN", connectingRoom: "104", features: ["Accès direct au jardin"] },
    { number: "104", floor: 1, type: "SUP", view: "JARDIN", connectingRoom: "103" },
    { number: "201", floor: 2, type: "CLA", view: "COUR" },
    { number: "202", floor: 2, type: "CLA", view: "VILLE", features: ["Poutres apparentes"] },
    { number: "203", floor: 2, type: "SUP", view: "JARDIN", features: ["Balcon"] },
    { number: "204", floor: 2, type: "DLX", view: "MER" },
    { number: "205", floor: 2, type: "DLX", view: "MER", features: ["Baignoire îlot"] },
    { number: "301", floor: 3, type: "SUP", view: "VILLE", notes: "Rénovation de la salle de bain prévue en janvier.", active: false },
    { number: "302", floor: 3, type: "DLX", view: "MER", features: ["Balcon"] },
    { number: "303", floor: 3, type: "DLX", view: "MER", features: ["Balcon", "Cheminée décorative"] },
    { number: "304", floor: 3, type: "JSU", view: "MER", features: ["Terrasse 12 m²"] },
    { number: "401", floor: 4, type: "JSU", view: "MER", features: ["Terrasse 15 m²", "Baignoire îlot"] },
    { number: "402", floor: 4, type: "SFA", view: "MER", features: ["Deux salles d'eau"], notes: "Idéale pour les familles avec enfants." },
    { number: "403", floor: 4, type: "SFA", view: "JARDIN", accessible: true, features: ["Douche accessible PMR"] },
  ];
  for (const r of rooms) {
    await prisma.room.create({
      data: {
        number: r.number, floor: r.floor, roomTypeId: typeByCode[r.type].id, view: r.view,
        accessible: r.accessible ?? false, connectingRoom: r.connectingRoom ?? null,
        features: r.features ?? [], notes: r.notes ?? "", active: r.active ?? true,
      },
    });
  }

  // Saisons : un coefficient appliqué au tarif de base, arrondi à 5 €.
  const seasons: {
    name: string; start: string; end: string; color: string; priority: number;
    minStay: number; weekend: number; coef: number;
  }[] = [
    { name: "Basse saison hiver", start: "2026-11-02", end: "2026-12-17", color: "#0ea5e9", priority: 1, minStay: 1, weekend: 10, coef: 0.85 },
    { name: "Fêtes de fin d'année", start: "2026-12-18", end: "2027-01-03", color: "#dc2626", priority: 5, minStay: 2, weekend: 0, coef: 1.25 },
    { name: "Basse saison", start: "2027-01-04", end: "2027-03-31", color: "#0ea5e9", priority: 1, minStay: 1, weekend: 10, coef: 0.85 },
    { name: "Moyenne saison printemps", start: "2027-04-01", end: "2027-06-30", color: "#f59e0b", priority: 1, minStay: 1, weekend: 15, coef: 1 },
    { name: "Haute saison", start: "2027-07-01", end: "2027-08-31", color: "#e11d48", priority: 1, minStay: 2, weekend: 0, coef: 1.35 },
    { name: "Moyenne saison automne", start: "2027-09-01", end: "2027-10-31", color: "#f59e0b", priority: 1, minStay: 1, weekend: 15, coef: 1 },
    { name: "Salon nautique", start: "2027-10-14", end: "2027-10-17", color: "#7c3aed", priority: 10, minStay: 3, weekend: 0, coef: 1.5 },
    { name: "Basse saison hiver", start: "2027-11-01", end: "2027-12-19", color: "#0ea5e9", priority: 1, minStay: 1, weekend: 10, coef: 0.85 },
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

  console.log("Données de démonstration créées : Maison Azur, 5 types, 16 chambres, 8 saisons, 4 offres.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
