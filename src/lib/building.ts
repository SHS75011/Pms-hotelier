// Géométrie du bâtiment : un immeuble parisien en U autour d'une cour. Trois ailes
// (ouest, nord, est) entourent la cour ; le quatrième côté (sud) est le mur mitoyen
// avec l'immeuble voisin. Chaque aile a un couloir central : des chambres côté rue
// d'un côté, côté cour de l'autre. Tout est en mètres, à l'échelle.
import type { PlanRow, Wing } from "@prisma/client";

export const BUILDING = {
  /** Dimensions de la cour intérieure (est-ouest, nord-sud) */
  courtyardX: 10.6,
  courtyardY: 9.2,
  /** Profondeur des chambres, de la porte (couloir) à la fenêtre */
  roomDepth: 4.2,
};

/** Largeur minimale d'une porte donnant sur le couloir */
const MIN_DOOR = 0.9;

/** Ailes utilisées, dans l'ordre de la numérotation (le sud est le mur mitoyen). */
export const wingOrder: Wing[] = ["OUEST", "NORD", "EST"];

export type Pt = { x: number; y: number };
export type Rect = { x: number; y: number; w: number; h: number };
export type Frame = (u: number, v: number) => Pt;

export type ItemInput<T> = {
  key: string;
  wing: Wing;
  row: PlanRow;
  order: number;
  /** Longueur le long du couloir (m) */
  width: number;
  /** Profondeur (m), au plus la profondeur de l'aile */
  depth?: number;
  isExit?: boolean;
  /** Élément à centrer dans sa rangée (noyau escalier + ascenseurs) */
  centered?: boolean;
  label: string;
  data: T;
};

export type Placed<T> = ItemInput<T> & {
  rect: Rect;
  frame: Frame;
  u0: number;
  u1: number;
  /** Profondeur de l'élément dans son repère (de 0 = couloir à depth) */
  depthM: number;
  /** Rang de l'élément dans sa rangée (pour alterner les salles de bain en miroir) */
  index: number;
  /** Point d'accès sur le couloir */
  door: Pt;
  /** Portion (en u) de l'élément qui touche le couloir */
  access: [number, number];
  /** Portion (en u) où le mur du fond a des fenêtres (sur rue ou sur cour) */
  windows: [number, number] | null;
  /** Abscisse curviligne de la porte le long du couloir */
  s: number;
  scaled: boolean;
};

export type Filler = { key: string; rect: Rect; frame: Frame; u0: number; u1: number; label: string };

export type FloorGeometry<T> = {
  corridor: number;
  outer: Rect;
  courtyard: Rect;
  /** Bandes du couloir (aile ouest, nord, est) */
  corridorRects: Rect[];
  /** Ligne médiane du couloir, du bout ouest au bout est */
  path: { length: number; at: (s: number) => { p: Pt; t: Pt } };
  items: Placed<T>[];
  centre: Placed<T>[];
  fillers: Filler[];
  warnings: string[];
};

function rectFrom(frame: Frame, u0: number, u1: number, v0: number, v1: number): Rect {
  const a = frame(u0, v0);
  const b = frame(u1, v1);
  return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y) };
}

type RowDef = {
  frame: Frame;
  length: number;
  access: [number, number];
  windows: [number, number];
  /** Où mettre la place restante dans la rangée */
  slack: "start" | "middle" | "end" | "afterFirst" | "beforeLast";
};

export function buildingSize(corridor: number) {
  const D = BUILDING.roomDepth;
  const T = 2 * D + corridor;
  return { W: BUILDING.courtyardX + 2 * T, H: BUILDING.courtyardY + T, T };
}

export function computeFloor<T>(inputs: ItemInput<T>[], corridor: number): FloorGeometry<T> {
  const c = corridor;
  const D = BUILDING.roomDepth;
  const X = BUILDING.courtyardX;
  const { W, H, T } = buildingSize(c);
  const warnings: string[] = [];

  // Repères locaux : u le long du couloir (de l'ouest vers l'est en passant par le nord),
  // v depuis le couloir vers la fenêtre.
  const rows: Record<"OUEST" | "NORD" | "EST", Partial<Record<PlanRow, RowDef>>> = {
    OUEST: {
      FACADE: { frame: (u, v) => ({ x: D - v, y: H - u }), length: H - D, access: [0, H - D], windows: [0, H - D], slack: "afterFirst" },
      COUR: { frame: (u, v) => ({ x: D + c + v, y: H - u }), length: H - T, access: [0, H - T], windows: [0, H - T], slack: "end" },
    },
    NORD: {
      FACADE: { frame: (u, v) => ({ x: u, y: D - v }), length: W, access: [D, W - D], windows: [0, W], slack: "middle" },
      COUR: { frame: (u, v) => ({ x: D + c + u, y: D + c + v }), length: W - 2 * D - 2 * c, access: [0, W - 2 * D - 2 * c], windows: [D, D + X], slack: "middle" },
    },
    EST: {
      FACADE: { frame: (u, v) => ({ x: W - D + v, y: D + u }), length: H - D, access: [0, H - D], windows: [0, H - D], slack: "beforeLast" },
      COUR: { frame: (u, v) => ({ x: W - D - c - v, y: T + u }), length: H - T, access: [0, H - T], windows: [0, H - T], slack: "start" },
    },
  };

  // Couloir : ligne médiane en U, du bout de l'aile ouest au bout de l'aile est.
  const h = c / 2;
  const L1 = H - D - h;
  const L2 = W - 2 * D - c;
  const length = 2 * L1 + L2;
  const at = (sRaw: number) => {
    const s = Math.min(Math.max(sRaw, 0), length);
    if (s < L1) return { p: { x: D + h, y: H - s }, t: { x: 0, y: -1 } };
    if (s < L1 + L2) return { p: { x: D + h + (s - L1), y: D + h }, t: { x: 1, y: 0 } };
    return { p: { x: W - D - h, y: D + h + (s - L1 - L2) }, t: { x: 0, y: 1 } };
  };
  const sOf = (p: Pt): number => {
    const cands = [
      { s: Math.min(Math.max(H - p.y, 0), L1), d: Math.abs(p.x - D - h) + Math.max(0, D + h - p.y) },
      { s: L1 + Math.min(Math.max(p.x - D - h, 0), L2), d: Math.abs(p.y - D - h) },
      { s: L1 + L2 + Math.min(Math.max(p.y - D - h, 0), L1), d: Math.abs(p.x - (W - D - h)) + Math.max(0, D + h - p.y) },
    ];
    cands.sort((a, b) => a.d - b.d);
    return cands[0].s;
  };

  const items: Placed<T>[] = [];
  const centre: Placed<T>[] = [];
  const fillers: Filler[] = [];

  for (const item of inputs.filter((i) => i.row !== "CENTRE" && !wingOrder.includes(i.wing))) {
    warnings.push(`${item.label} est placé(e) côté sud, contre le mur mitoyen : choisissez l'aile ouest, nord ou est.`);
  }

  for (const wing of wingOrder) {
    for (const rowName of ["FACADE", "COUR"] as const) {
      const f = rows[wing as "OUEST" | "NORD" | "EST"][rowName]!;
      const row = inputs.filter((i) => i.wing === wing && i.row === rowName).sort((a, b) => a.order - b.order);
      const where = rowName === "FACADE" ? "côté rue" : "côté cour";
      const total = row.reduce((s, i) => s + i.width, 0);
      const k = total > f.length + 1e-6 ? f.length / total : 1;
      if (k < 1) warnings.push(`Aile ${wing.toLowerCase()} ${where} : ${total.toFixed(1)} m à placer pour ${f.length.toFixed(1)} m disponibles, éléments réduits.`);
      const slack = Math.max(0, f.length - total * k);
      const place = (item: ItemInput<T>, index: number, u0: number) => {
        const w = item.width * k;
        const u1 = u0 + w;
        const depth = Math.min(D, item.depth ?? D);
        const lo = Math.max(u0, f.access[0]);
        const hi = Math.min(u1, f.access[1]);
        if (hi - lo < MIN_DOOR - 1e-6) warnings.push(`${item.label} n'a pas d'accès au couloir (angle du bâtiment).`);
        const doorU = hi > lo ? (lo + hi) / 2 : (u0 + u1) / 2;
        const door = f.frame(doorU, 0);
        const wl = Math.max(u0, f.windows[0]);
        const wh = Math.min(u1, f.windows[1]);
        items.push({
          ...item,
          rect: rectFrom(f.frame, u0, u1, 0, depth),
          frame: f.frame,
          u0,
          u1,
          depthM: depth,
          index,
          door,
          access: [lo, hi],
          windows: wh - wl > 0.5 ? [wl, wh] : null,
          s: sOf(door),
          scaled: k < 1,
        });
        return u1;
      };
      const filler = (u0: number, u1: number, key: string) => {
        if (u1 - u0 <= 0.05) return;
        fillers.push({ key: `${wing}-${rowName}-${key}`, rect: rectFrom(f.frame, u0, u1, 0, D), frame: f.frame, u0, u1, label: u1 - u0 >= 1.2 ? "Libre" : "" });
      };
      const ci = row.findIndex((i) => i.centered);
      if (ci >= 0) {
        // Noyau centré : ce qui le précède part du début, ce qui le suit va jusqu'au bout.
        let cj = ci;
        while (cj + 1 < row.length && row[cj + 1].centered) cj++;
        const before = row.slice(0, ci);
        const block = row.slice(ci, cj + 1);
        const after = row.slice(cj + 1);
        const width = (list: ItemInput<T>[]) => list.reduce((s, i) => s + i.width * k, 0);
        let u = 0;
        before.forEach((item, i) => (u = place(item, i, u)));
        const start = Math.max(u, Math.min((f.length - width(block)) / 2, f.length - width(block) - width(after)));
        filler(u, start, "a");
        u = start;
        block.forEach((item, i) => (u = place(item, before.length + i, u)));
        const afterStart = f.length - width(after);
        filler(u, afterStart, "b");
        u = Math.max(u, afterStart);
        after.forEach((item, i) => (u = place(item, ci + block.length + i, u)));
      } else if (row.length === 0) {
        filler(0, f.length, "empty");
      } else {
        const gapAfter =
          f.slack === "start" ? -1
          : f.slack === "end" ? row.length - 1
          : f.slack === "afterFirst" ? 0
          : f.slack === "beforeLast" ? row.length - 2
          : Math.max(0, Math.ceil(row.length / 2) - 1);
        let u = 0;
        if (gapAfter === -1) {
          filler(u, u + slack, "gap");
          u += slack;
        }
        row.forEach((item, index) => {
          u = place(item, index, u);
          if (index === gapAfter) {
            filler(u, u + slack, "gap");
            u += slack;
          }
        });
      }
    }
  }

  // La cour (ou ce qui l'occupe : verrière, piscine en sous-sol…)
  for (const item of inputs.filter((i) => i.row === "CENTRE")) {
    const frame: Frame = (u, v) => ({ x: T + u, y: T + v });
    const door = { x: T + X / 2, y: T };
    centre.push({
      ...item,
      rect: { x: T, y: T, w: X, h: H - T },
      frame,
      u0: 0,
      u1: X,
      depthM: H - T,
      index: 0,
      door,
      access: [0, X],
      windows: null,
      s: sOf({ x: T + X / 2, y: D + h }),
      scaled: false,
    });
  }

  // Culs-de-sac : au-delà de 10 m, un seul sens de fuite possible (règle indicative).
  const exitS = [...items, ...centre].filter((i) => i.isExit).map((i) => i.s);
  for (const d of deadEnds(length, exitS)) {
    if (d.length > 10)
      warnings.push(
        `Cul-de-sac de ${d.length.toFixed(0)} m au bout de l'aile ${d.from} : au-delà de 10 m, à faire vérifier (un escalier de secours à ce bout du couloir le supprimerait).`,
      );
  }

  return {
    corridor: c,
    outer: { x: 0, y: 0, w: W, h: H },
    courtyard: { x: T, y: T, w: X, h: H - T },
    corridorRects: [
      { x: D, y: D, w: c, h: H - D },
      { x: D, y: D, w: W - 2 * D, h: c },
      { x: W - D - c, y: D, w: c, h: H - D },
    ],
    path: { length, at },
    items,
    centre,
    fillers,
    warnings,
  };
}

/** Flèches d'évacuation : positions le long du couloir et sens vers l'issue la plus proche. */
export function evacuationArrows(length: number, exitS: number[], step = 2.2): { s: number; dir: 1 | -1 }[] {
  if (exitS.length === 0) return [];
  const arrows: { s: number; dir: 1 | -1 }[] = [];
  for (let s = step / 2; s < length; s += step) {
    let best = Infinity;
    let dir: 1 | -1 = 1;
    for (const e of exitS) {
      const d = Math.abs(e - s);
      if (d < best) {
        best = d;
        dir = e >= s ? 1 : -1;
      }
    }
    if (best > 1.3) arrows.push({ s, dir });
  }
  return arrows;
}

/**
 * Cul-de-sac : longueur de couloir d'où l'on ne peut rejoindre qu'une seule issue
 * (avant la première issue et après la dernière, en partant des deux bouts).
 */
export function deadEnds(length: number, exitS: number[]): { from: "ouest" | "est"; length: number }[] {
  if (exitS.length === 0) return [];
  const first = Math.min(...exitS);
  const last = Math.max(...exitS);
  const out: { from: "ouest" | "est"; length: number }[] = [];
  if (first > 0.5) out.push({ from: "ouest", length: first });
  if (length - last > 0.5) out.push({ from: "est", length: length - last });
  return out;
}
