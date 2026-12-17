// Données de démonstration : un boutique hôtel fictif de 65 chambres à Paris 14e.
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
        "Boutique hôtel de 65 chambres sur 6 étages, au cœur du 14e arrondissement, entre Montparnasse et Denfert-Rochereau. Bar à cocktails, salle du petit-déjeuner sous verrière et suites avec vue sur les toits de Paris.",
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

  // Plan des étages. Immeuble parisien en U autour d'une cour : ailes ouest, nord et est,
  // le côté sud est le mur mitoyen. Couloir central : chambres côté rue (FACADE) et côté
  // cour (COUR). Chaque rangée suit le couloir, du bout de l'aile ouest (contre le mur
  // mitoyen) jusqu'au bout de l'aile est. Un code de type = une chambre, numérotée dans
  // l'ordre de passage (ou « CODE#numéro ») ; sinon c'est un local.
  type Slot = string;
  type RowKey = "OUEST_COUR" | "OUEST_FACADE" | "NORD_FACADE" | "EST_FACADE" | "EST_COUR";
  const walk: RowKey[] = ["OUEST_COUR", "OUEST_FACADE", "NORD_FACADE", "EST_FACADE", "EST_COUR"];
  const floors: Record<number, Partial<Record<RowKey, Slot[]>>> = {
    1: {
      OUEST_COUR: ["CLA", "SUP", "office"],
      OUEST_FACADE: ["secours", "CLA", "CLA", "CLA"],
      NORD_FACADE: ["SUP", "CLA", "SUP", "CLA", "SUP"],
      EST_FACADE: ["SUP", "CLA", "secours"],
      EST_COUR: ["lingerie", "CLA", "SUP"],
    },
    3: {
      OUEST_COUR: ["CLA", "SUP", "office"],
      OUEST_FACADE: ["secours", "CLA", "CLA", "CLA"],
      NORD_FACADE: ["SUP", "CLA", "CLA", "CLA", "SUP"],
      EST_FACADE: ["lingerie", "SUI", "secours"],
      EST_COUR: ["CLA", "SUP"],
    },
    4: {
      OUEST_COUR: ["SUP", "SUP"],
      OUEST_FACADE: ["secours", "DLX", "DLX"],
      NORD_FACADE: ["DLX", "SUP", "SUP", "DLX"],
      EST_FACADE: ["SUP", "office", "secours"],
      EST_COUR: ["lingerie"],
    },
    5: {
      OUEST_COUR: ["EXE"],
      OUEST_FACADE: ["secours", "DLX", "DLX"],
      NORD_FACADE: ["EXE", "office", "DLX", "EXE"],
      EST_FACADE: ["DLX", "lingerie", "secours"],
      EST_COUR: ["DLX"],
    },
    6: {
      OUEST_COUR: ["EXE#601"],
      OUEST_FACADE: ["secours", "rangement", "SUI#607"],
      NORD_FACADE: ["SUI#606", "office", "SUI#605"],
      EST_FACADE: ["EXE#602", "EXE#603", "secours"],
      EST_COUR: ["EXE#604"],
    },
  };
  floors[2] = floors[1];
  // Paires de chambres communicantes.
  const connecting: [string, string][] = [
    ["101", "102"], ["113", "114"],
    ["201", "202"], ["213", "214"],
    ["301", "302"], ["312", "313"],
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
    "104": { accessible: true, features: ["Douche accessible PMR", "Barres d'appui"] },
    "105": { accessible: true, features: ["Douche accessible PMR", "Barres d'appui"] },
    "311": { sizeM2: 50, features: ["Grande verrière d'atelier sur toute la façade"], notes: "Suite signature du 3e : verrière de style atelier, très lumineuse." },
    "208": { notes: "Rénovation de la salle de bain jusqu'à fin janvier.", active: false },
    "503": { features: ["Balcon filant"], view: "MONUMENT" },
    "505": { features: ["Balcon filant"], view: "MONUMENT" },
    "602": { view: "TOITS" },
    "603": { view: "TOITS" },
    "604": { accessible: true, features: ["Douche accessible PMR"] },
    "605": { view: "MONUMENT", features: ["Terrasse 14 m²"], sizeM2: 51, notes: "Suite signature." },
    "606": { view: "TOITS", features: ["Terrasse 10 m²"], sizeM2: 47 },
    "607": { view: "TOITS", features: ["Terrasse 12 m²"], sizeM2: 49, notes: "Peut former un appartement familial avec la 606." },
  };
  const typeSizes: Record<string, number> = { CLA: 18, SUP: 23, DLX: 29, EXE: 35, SUI: 47 };

  type SpaceSeed = {
    floor: number; name: string; kind: SpaceKind; planWing: "NORD" | "EST" | "SUD" | "OUEST";
    planRow?: "FACADE" | "COUR" | "CENTRE"; planOrder: number; planWidthCm: number; planDepthCm?: number;
    isExit?: boolean; notes?: string; passageWidthCm?: number;
  };
  const spaces: SpaceSeed[] = [];
  const localSpace = (floor: number, slot: string, wing: SpaceSeed["planWing"], row: "FACADE" | "COUR", order: number): SpaceSeed => {
    const base = { floor, planWing: wing, planRow: row, planOrder: order };
    if (slot === "secours")
      return {
        ...base, name: `Escalier de secours ${wing === "EST" ? "est" : "ouest"}`, kind: "ESCALIER", planWidthCm: 260, isExit: true, passageWidthCm: 90,
        notes: "Petit escalier encloisonné au bout du couloir. Au rez-de-chaussée, il donne directement sur la rue.",
      };
    if (slot === "office") return { ...base, name: "Office d'étage", kind: "RANGEMENT", planWidthCm: 300 };
    if (slot === "lingerie") return { ...base, name: "Lingerie d'étage", kind: "RANGEMENT", planWidthCm: 300 };
    if (slot === "rangement") return { ...base, name: "Rangement", kind: "RANGEMENT", planWidthCm: 513 };
    return { ...base, name: "Placard technique", kind: "TECHNIQUE", planWidthCm: 120 };
  };

  for (const [floorStr, rows] of Object.entries(floors)) {
    const floor = Number(floorStr);
    let n = 0;
    for (const key of walk) {
      const [wing, row] = key.split("_") as ["OUEST" | "NORD" | "EST", "FACADE" | "COUR"];
      for (const [i, slotRaw] of (rows[key] ?? []).entries()) {
        const order = (i + 1) * 10;
        const [slot, forced] = slotRaw.split("#");
        if (!(slot in typeByCode)) {
          spaces.push(localSpace(floor, slot, wing, row, order));
          continue;
        }
        n += 1;
        const number = forced ?? `${floor}${String(n).padStart(2, "0")}`;
        const sp = specifics[number] ?? {};
        // Les Classiques font 18 ou 19 m² selon leur position.
        const size = sp.sizeM2 ?? (slot === "CLA" ? (n % 2 === 0 ? 18 : 19) : typeSizes[slot]);
        await prisma.room.create({
          data: {
            number, floor, roomTypeId: typeByCode[slot].id,
            view: sp.view ?? (row === "COUR" ? "COUR" : floor === 6 ? "TOITS" : "RUE"),
            sizeM2: size, planWing: wing, planRow: row, planOrder: order,
            accessible: sp.accessible ?? false, connectingRoom: connectedTo[number] ?? null,
            features: sp.features ?? [], notes: sp.notes ?? "", active: sp.active ?? true,
          },
        });
      }
    }
  }

  // Noyau central, côté cour de l'aile nord, sur chaque niveau : escalier central,
  // ascenseur clients (6 personnes) et petit ascenseur de service. Les deux angles
  // intérieurs, sans fenêtre, accueillent des locaux.
  const corners: Record<number, [string, SpaceKind, string, SpaceKind]> = {
    [-1]: ["Placard technique", "TECHNIQUE", "Rangement", "RANGEMENT"],
    0: ["Toilettes clients", "ACCUEIL", "Rangement", "RANGEMENT"],
  };
  for (let floor = -1; floor <= 6; floor++) {
    const [left, leftKind, right, rightKind] = corners[floor] ?? ["Réserve linge et produits", "RANGEMENT", "Placard technique et rangement", "TECHNIQUE"];
    spaces.push(
      { floor, name: left, kind: leftKind, planWing: "NORD", planRow: "COUR", planOrder: 10, planWidthCm: 425 },
      { floor, name: "Escalier central", kind: "ESCALIER", planWing: "NORD", planRow: "COUR", planOrder: 20, planWidthCm: 320, planDepthCm: 360, isExit: floor !== 0, passageWidthCm: 140, notes: floor === 0 ? "Au rez-de-chaussée, on sort par le hall et l'entrée principale." : "" },
      { floor, name: "Ascenseur (6 pers.)", kind: "ASCENSEUR", planWing: "NORD", planRow: "COUR", planOrder: 30, planWidthCm: 220, planDepthCm: 240 },
      { floor, name: "Ascenseur de service", kind: "ASCENSEUR", planWing: "NORD", planRow: "COUR", planOrder: 40, planWidthCm: 170, planDepthCm: 200, notes: "Réservé principalement au personnel." },
      { floor, name: right, kind: rightKind, planWing: "NORD", planRow: "COUR", planOrder: 50, planWidthCm: 425 },
    );
  }
  // Rez-de-chaussée : la cour est couverte d'une verrière rétractable et accueille la
  // salle du petit-déjeuner ; la salle modulable et la cuisine donnent dessus.
  spaces.push(
    { floor: 0, name: "Back-office réception", kind: "BUREAU", planWing: "NORD", planOrder: 10, planWidthCm: 520 },
    { floor: 0, name: "Réception", kind: "ACCUEIL", planWing: "NORD", planOrder: 20, planWidthCm: 500 },
    { floor: 0, name: "Entrée principale", kind: "SORTIE", planWing: "NORD", planOrder: 30, planWidthCm: 300, isExit: true, passageWidthCm: 160 },
    { floor: 0, name: "Lobby", kind: "ACCUEIL", planWing: "NORD", planOrder: 40, planWidthCm: 1360 },
    { floor: 0, name: "Escalier de secours ouest · sortie rue", kind: "ESCALIER", planWing: "OUEST", planOrder: 10, planWidthCm: 260, isExit: true, passageWidthCm: 90, notes: "Donne directement sur la rue." },
    { floor: 0, name: "Bagagerie", kind: "RANGEMENT", planWing: "OUEST", planOrder: 15, planWidthCm: 400 },
    { floor: 0, name: "Rangement", kind: "RANGEMENT", planWing: "OUEST", planOrder: 20, planWidthCm: 700 },
    { floor: 0, name: "Placard technique", kind: "TECHNIQUE", planWing: "OUEST", planOrder: 30, planWidthCm: 120 },
    { floor: 0, name: "Bureau du directeur", kind: "BUREAU", planWing: "OUEST", planOrder: 40, planWidthCm: 460 },
    { floor: 0, name: "Salle modulable", kind: "RESTAURATION", planWing: "OUEST", planRow: "COUR", planOrder: 10, planWidthCm: 1380, notes: "S'ouvre sur la salle du petit-déjeuner pour l'agrandir, ou sert de salle de réunion." },
    { floor: 0, name: "Bar", kind: "RESTAURATION", planWing: "EST", planOrder: 10, planWidthCm: 900 },
    { floor: 0, name: "Réserve du bar", kind: "RANGEMENT", planWing: "EST", planOrder: 20, planWidthCm: 300 },
    { floor: 0, name: "Rangement", kind: "RANGEMENT", planWing: "EST", planOrder: 30, planWidthCm: 480 },
    { floor: 0, name: "Cuisine petit-déjeuner", kind: "RESTAURATION", planWing: "EST", planRow: "COUR", planOrder: 10, planWidthCm: 800, notes: "Donne directement sur la salle du petit-déjeuner." },
    { floor: 0, name: "Réserve cuisine", kind: "RANGEMENT", planWing: "EST", planRow: "COUR", planOrder: 20, planWidthCm: 320 },
    { floor: 0, name: "Plonge", kind: "RESTAURATION", planWing: "EST", planRow: "COUR", planOrder: 30, planWidthCm: 260 },
    { floor: 0, name: "Escalier de secours est · sortie rue", kind: "ESCALIER", planWing: "EST", planOrder: 40, planWidthCm: 260, isExit: true, passageWidthCm: 90, notes: "Donne directement sur la rue." },
    { floor: 0, name: "Salle du petit-déjeuner (sous verrière rétractable)", kind: "RESTAURATION", planWing: "NORD", planRow: "CENTRE", planOrder: 0, planWidthCm: 0, notes: "Ancienne cour intérieure, couverte d'une verrière rétractable." },
  );
  // Sous-sol : la piscine est sous la cour, les cabines de massage à côté.
  spaces.push(
    { floor: -1, name: "Vestiaire du personnel 1", kind: "PERSONNEL", planWing: "NORD", planOrder: 10, planWidthCm: 520 },
    { floor: -1, name: "Vestiaire du personnel 2", kind: "PERSONNEL", planWing: "NORD", planOrder: 20, planWidthCm: 450 },
    { floor: -1, name: "Salle de repos et repas du personnel", kind: "PERSONNEL", planWing: "NORD", planOrder: 30, planWidthCm: 800 },
    { floor: -1, name: "Bureau de la gouvernante", kind: "BUREAU", planWing: "NORD", planOrder: 40, planWidthCm: 400 },
    { floor: -1, name: "Réserve gouvernante", kind: "RANGEMENT", planWing: "NORD", planOrder: 50, planWidthCm: 510 },
    { floor: -1, name: "Escalier de secours ouest", kind: "ESCALIER", planWing: "OUEST", planOrder: 10, planWidthCm: 260, isExit: true, passageWidthCm: 90 },
    { floor: -1, name: "Économat", kind: "RANGEMENT", planWing: "OUEST", planOrder: 20, planWidthCm: 600 },
    { floor: -1, name: "Rangement", kind: "RANGEMENT", planWing: "OUEST", planOrder: 30, planWidthCm: 1080 },
    { floor: -1, name: "Cabine de massage 1", kind: "BIEN_ETRE", planWing: "OUEST", planRow: "COUR", planOrder: 10, planWidthCm: 560 },
    { floor: -1, name: "Cabine de massage 2", kind: "BIEN_ETRE", planWing: "OUEST", planRow: "COUR", planOrder: 20, planWidthCm: 560 },
    { floor: -1, name: "Vestiaire piscine", kind: "BIEN_ETRE", planWing: "OUEST", planRow: "COUR", planOrder: 30, planWidthCm: 260 },
    { floor: -1, name: "Local technique (chaufferie, ventilation)", kind: "TECHNIQUE", planWing: "EST", planOrder: 10, planWidthCm: 600 },
    { floor: -1, name: "Réserve", kind: "RANGEMENT", planWing: "EST", planOrder: 20, planWidthCm: 400 },
    { floor: -1, name: "Rangement", kind: "RANGEMENT", planWing: "EST", planOrder: 30, planWidthCm: 680 },
    { floor: -1, name: "Escalier de secours est", kind: "ESCALIER", planWing: "EST", planOrder: 40, planWidthCm: 260, isExit: true, passageWidthCm: 90 },
    { floor: -1, name: "Local technique piscine", kind: "TECHNIQUE", planWing: "EST", planRow: "COUR", planOrder: 10, planWidthCm: 450 },
    { floor: -1, name: "Lingerie", kind: "PERSONNEL", planWing: "EST", planRow: "COUR", planOrder: 20, planWidthCm: 670 },
    { floor: -1, name: "Rangement", kind: "RANGEMENT", planWing: "EST", planRow: "COUR", planOrder: 30, planWidthCm: 260 },
    { floor: -1, name: "Piscine", kind: "BIEN_ETRE", planWing: "NORD", planRow: "CENTRE", planOrder: 0, planWidthCm: 0, notes: "Sous la cour intérieure." },
  );
  await prisma.space.createMany({
    data: spaces.map((sp) => ({ ...sp, planRow: sp.planRow ?? "FACADE", isExit: sp.isExit ?? false, notes: sp.notes ?? "" })),
  });
  // Largeur utile des couloirs (1,40 m = 2 unités de passage).
  await prisma.floor.createMany({
    data: Array.from({ length: 8 }, (_, i) => i - 1).map((level) => ({ level, corridorWidthCm: 140 })),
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

  console.log(`Données de démonstration créées : Hôtel Le Quatorze, 5 types, ${await prisma.room.count()} chambres, ${spaces.length} espaces, 10 saisons, 4 offres.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
