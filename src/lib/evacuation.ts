// Règles simplifiées des dégagements en ERP (arrêté du 25 juin 1980, articles CO 36 et CO 38).
// Calcul indicatif : la vérification réglementaire reste du ressort d'un bureau de contrôle.

/** Nombre d'unités de passage (UP) offert par une largeur : 1 UP = 0,90 m, 2 UP = 1,40 m, puis +0,60 m par UP. */
export function unitsFromWidth(cm: number): number {
  if (cm < 90) return 0;
  if (cm < 140) return 1;
  return 2 + Math.floor((cm - 140) / 60);
}

/** Largeur minimale (cm) correspondant à un nombre d'UP. */
export function widthForUnits(up: number): number {
  if (up <= 0) return 0;
  if (up === 1) return 90;
  return 140 + (up - 2) * 60;
}

export type Requirement = { exits: number; totalUnits: number; corridorUnits: number };

/** Nombre d'issues et d'UP exigés selon l'effectif du niveau (règle générale CO 38, simplifiée). */
export function requirementFor(effectif: number): Requirement {
  if (effectif <= 0) return { exits: 0, totalUnits: 0, corridorUnits: 0 };
  if (effectif < 20) return { exits: 1, totalUnits: 1, corridorUnits: 1 };
  if (effectif <= 100) return { exits: 2, totalUnits: 2, corridorUnits: 2 };
  const totalUnits = Math.ceil(effectif / 100);
  const exits = effectif <= 500 ? 2 : 2 + Math.ceil((effectif - 500) / 500);
  return { exits, totalUnits, corridorUnits: Math.max(2, Math.ceil(totalUnits / exits)) };
}

export type ExitInput = { name: string; passageWidthCm: number | null };

export type FloorCheck = {
  effectif: number | null;
  required: Requirement | null;
  exits: { name: string; widthCm: number | null; units: number }[];
  totalUnits: number;
  corridorWidthCm: number;
  corridorUnits: number;
  exitsOk: boolean | null;
  unitsOk: boolean | null;
  corridorOk: boolean | null;
};

export function checkFloor(effectif: number | null, exits: ExitInput[], corridorWidthCm: number): FloorCheck {
  const ex = exits.map((e) => ({
    name: e.name,
    widthCm: e.passageWidthCm,
    units: e.passageWidthCm ? unitsFromWidth(e.passageWidthCm) : 0,
  }));
  const totalUnits = ex.reduce((s, e) => s + e.units, 0);
  const corridorUnits = unitsFromWidth(corridorWidthCm);
  const required = effectif !== null ? requirementFor(effectif) : null;
  return {
    effectif,
    required,
    exits: ex,
    totalUnits,
    corridorWidthCm,
    corridorUnits,
    exitsOk: required ? ex.filter((e) => e.units >= 1).length >= required.exits : null,
    unitsOk: required ? totalUnits >= required.totalUnits : null,
    corridorOk: required ? corridorUnits >= required.corridorUnits : null,
  };
}

export function formatMeters(cm: number): string {
  return `${(cm / 100).toFixed(2).replace(".", ",")} m`;
}
