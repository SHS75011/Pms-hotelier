// Données de démonstration : un boutique hôtel fictif de 60 chambres à Paris 14e.
// Lancer avec : npm run db:seed (efface et recrée toutes les données).
import { PrismaClient, type BedType, type RoomView, type SpaceKind } from "@prisma/client";

const prisma = new PrismaClient();
const d = (s: string) => new Date(`${s}T00:00:00Z`);
const eur = (n: number) => Math.round(n * 100);

async function main() {
  await prisma.space.deleteMany();
  await prisma.floor.deleteMany();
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
  // Disposition le long du couloir : rangée du haut côté rue, rangée du bas côté cour,
  // de gauche à droite. Les chambres communicantes sont voisines sur le même côté.
  // « ASC » marque l'emplacement de l'ascenseur dans la rangée du bas.
  const layout: Record<number, { top: string[]; bottom: string[] }> = {
    1: { top: ["01", "02", "03", "04", "05", "06"], bottom: ["07", "08", "09", "ASC", "10", "11", "12"] },
    2: { top: ["01", "02", "03", "04", "05", "06"], bottom: ["07", "08", "09", "ASC", "10", "11", "12"] },
    3: { top: ["01", "02", "03", "04", "05", "06"], bottom: ["07", "08", "09", "ASC", "10", "11", "12"] },
    4: { top: ["01", "02", "03", "04", "05", "06"], bottom: ["07", "ASC", "08", "09"] },
    5: { top: ["01", "02", "03", "04", "05", "06"], bottom: ["07", "ASC", "08"] },
    6: { top: ["05", "06", "07"], bottom: ["01", "02", "ASC", "03", "04"] },
  };
  for (const [floorStr, codes] of Object.entries(floorPlan)) {
    const floor = Number(floorStr);
    const position = (suffix: string) => {
      const top = layout[floor].top.indexOf(suffix);
      if (top >= 0) return { planSide: "TOP" as const, planOrder: (top + 1) * 10 };
      return { planSide: "BOTTOM" as const, planOrder: (layout[floor].bottom.indexOf(suffix) + 1) * 10 };
    };
    for (const [i, code] of codes.entries()) {
      const suffix = String(i + 1).padStart(2, "0");
      const number = `${floor}${suffix}`;
      const sp = specifics[number] ?? {};
      const pos = position(suffix);
      // Les Classiques font 18 ou 19 m² selon leur position.
      const size = sp.sizeM2 ?? (code === "CLA" ? (i % 2 === 0 ? 19 : 18) : null);
      await prisma.room.create({
        data: {
          number, floor, roomTypeId: typeByCode[code].id,
          view: sp.view ?? (pos.planSide === "TOP" ? "RUE" : "COUR"),
          sizeM2: size, ...pos,
          accessible: sp.accessible ?? false, connectingRoom: connectedTo[number] ?? null,
          features: sp.features ?? [], notes: sp.notes ?? "", active: sp.active ?? true,
        },
      });
    }
  }

  // Espaces communs et locaux de service. Au centre de chaque niveau : l'escalier
  // (issue d'évacuation), l'ascenseur clients (6 personnes) et le petit ascenseur de service.
  // Au bout gauche du couloir : un placard technique. Au bout droit : un escalier de secours
  // (seconde issue, qui débouche directement sur la rue au rez-de-chaussée) et un rangement.
  type SpaceSeed = {
    floor: number; name: string; kind: SpaceKind; planSide: "TOP" | "BOTTOM" | "LEFT" | "RIGHT";
    planOrder: number; planWidth?: number; isExit?: boolean; notes?: string; passageWidthCm?: number;
  };
  const spaces: SpaceSeed[] = [];
  for (let floor = -1; floor <= 6; floor++) {
    spaces.push(
      { floor, name: "Placard technique", kind: "TECHNIQUE", planSide: "LEFT", planOrder: 10, planWidth: 12 },
      {
        floor, name: floor === 0 ? "Escalier de secours · sortie rue" : "Escalier de secours", kind: "ESCALIER",
        planSide: "RIGHT", planOrder: 10, planWidth: 28, isExit: true, passageWidthCm: 90,
        notes: "Petit escalier encloisonné. Au rez-de-chaussée, il donne directement sur la rue.",
      },
      { floor, name: floor >= 1 ? "Office d'étage" : "Rangement", kind: "RANGEMENT", planSide: "RIGHT", planOrder: 20, planWidth: 12 },
    );
  }
  const centralCore = (floor: number, order: number): SpaceSeed[] => [
    { floor, name: "Escalier central", kind: "ESCALIER", planSide: "BOTTOM", planOrder: order - 2, planWidth: 20, isExit: true, passageWidthCm: 140 },
    { floor, name: "Ascenseur (6 pers.)", kind: "ASCENSEUR", planSide: "BOTTOM", planOrder: order, planWidth: 13 },
    { floor, name: "Ascenseur de service", kind: "ASCENSEUR", planSide: "BOTTOM", planOrder: order + 2, planWidth: 10, notes: "Réservé principalement au personnel." },
  ];
  for (const [floorStr, l] of Object.entries(layout)) {
    spaces.push(...centralCore(Number(floorStr), (l.bottom.indexOf("ASC") + 1) * 10));
  }
  // Rez-de-chaussée
  spaces.push(
    { floor: 0, name: "Entrée principale", kind: "SORTIE", planSide: "TOP", planOrder: 5, planWidth: 16, isExit: true, passageWidthCm: 160 },
    { floor: 0, name: "Lobby", kind: "ACCUEIL", planSide: "TOP", planOrder: 10, planWidth: 60 },
    { floor: 0, name: "Réception", kind: "ACCUEIL", planSide: "TOP", planOrder: 20, planWidth: 25 },
    { floor: 0, name: "Back-office réception", kind: "BUREAU", planSide: "TOP", planOrder: 30, planWidth: 18 },
    { floor: 0, name: "Bureau du directeur", kind: "BUREAU", planSide: "TOP", planOrder: 40, planWidth: 16 },
    { floor: 0, name: "Bar", kind: "RESTAURATION", planSide: "BOTTOM", planOrder: 10, planWidth: 35 },
    { floor: 0, name: "Salle du petit-déjeuner", kind: "RESTAURATION", planSide: "BOTTOM", planOrder: 20, planWidth: 55 },
    ...centralCore(0, 25),
    { floor: 0, name: "Salle modulable", kind: "RESTAURATION", planSide: "BOTTOM", planOrder: 30, planWidth: 30, notes: "Extension de la salle du petit-déjeuner ou salle de réunion." },
    { floor: 0, name: "Cuisine petit-déjeuner", kind: "RESTAURATION", planSide: "BOTTOM", planOrder: 40, planWidth: 25 },
    { floor: 0, name: "Sortie cour", kind: "SORTIE", planSide: "BOTTOM", planOrder: 50, planWidth: 14, isExit: true, passageWidthCm: 90 },
  );
  // Sous-sol
  spaces.push(
    { floor: -1, name: "Piscine", kind: "BIEN_ETRE", planSide: "TOP", planOrder: 10, planWidth: 80 },
    { floor: -1, name: "Cabine de massage 1", kind: "BIEN_ETRE", planSide: "TOP", planOrder: 20, planWidth: 14 },
    { floor: -1, name: "Cabine de massage 2", kind: "BIEN_ETRE", planSide: "TOP", planOrder: 30, planWidth: 14 },
    { floor: -1, name: "Vestiaire du personnel 1", kind: "PERSONNEL", planSide: "TOP", planOrder: 40, planWidth: 14 },
    { floor: -1, name: "Vestiaire du personnel 2", kind: "PERSONNEL", planSide: "TOP", planOrder: 50, planWidth: 14 },
    { floor: -1, name: "Économat", kind: "RANGEMENT", planSide: "BOTTOM", planOrder: 10, planWidth: 18 },
    { floor: -1, name: "Réserve gouvernante", kind: "RANGEMENT", planSide: "BOTTOM", planOrder: 20, planWidth: 16 },
    { floor: -1, name: "Bureau de la gouvernante", kind: "BUREAU", planSide: "BOTTOM", planOrder: 30, planWidth: 14 },
    ...centralCore(-1, 35),
    { floor: -1, name: "Lingerie", kind: "PERSONNEL", planSide: "BOTTOM", planOrder: 40, planWidth: 22 },
    { floor: -1, name: "Salle de repos et repas du personnel", kind: "PERSONNEL", planSide: "BOTTOM", planOrder: 50, planWidth: 30 },
  );
  await prisma.space.createMany({
    data: spaces.map((sp) => ({ ...sp, planWidth: sp.planWidth ?? 20, isExit: sp.isExit ?? false, notes: sp.notes ?? "" })),
  });
  // Largeur utile des couloirs (1,40 m = 2 unités de passage) ; hall plus large au rez-de-chaussée.
  await prisma.floor.createMany({
    data: Array.from({ length: 8 }, (_, i) => i - 1).map((level) => ({ level, corridorWidthCm: level === 0 ? 180 : 140 })),
  });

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

  console.log(`Données de démonstration créées : Hôtel Le Quatorze, 5 types, 60 chambres, ${spaces.length} espaces, 10 saisons, 4 offres.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
