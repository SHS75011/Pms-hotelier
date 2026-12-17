// Géométrie du bâtiment : un immeuble parisien qui fait le tour de l'îlot autour d'une
// cour intérieure. Le couloir forme un anneau côté cour ; les chambres et locaux sont
// côté façade (sur rue), à l'échelle de leur surface réelle. Tout est en mètres.
import type { PlanRow, Wing } from "@prisma/client";

export const BUILDING = {
  /** Dimensions de la cour intérieure (est-ouest, nord-sud) */
  courtyardX: 14,
  courtyardY: 9.6,
  /** Profondeur des chambres, de la porte (couloir) à la fenêtre (façade) */
  roomDepth: 4.2,
  /** Profondeur par défaut d'un espace en saillie dans la cour */
  courDepth: 3.6,
};

/** Largeur minimale d'une porte donnant sur le couloir */
const MIN_DOOR = 0.9;

export const wingOrder: Wing[] = ["NORD", "EST", "SUD", "OUEST"];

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
  /** Profondeur (m) pour un espace côté cour */
  depth?: number;
  isExit?: boolean;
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
  /** Abscisse curviligne de la porte sur l'anneau du couloir */
  s: number;
  scaled: boolean;
};

export type Filler = { key: string; rect: Rect; frame: Frame; u0: number; u1: number; label: string };

export type FloorGeometry<T> = {
  corridor: number;
  outer: Rect;
  courtyard: Rect;
  ring: { perimeter: number; at: (s: number) => { p: Pt; t: Pt } };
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

export function computeFloor<T>(inputs: ItemInput<T>[], corridor: number): FloorGeometry<T> {
  const c = corridor;
  const D = BUILDING.roomDepth;
  const X = BUILDING.courtyardX;
  const Y = BUILDING.courtyardY;
  const warnings: string[] = [];

  // Repères locaux : u le long du couloir (sens horaire), v depuis le couloir vers l'extérieur.
  const facade: Record<Wing, { frame: Frame; length: number; access: [number, number] }> = {
    NORD: { frame: (u, v) => ({ x: -c - D + u, y: -c - v }), length: X + 2 * c + 2 * D, access: [D, D + X + 2 * c] },
    EST: { frame: (u, v) => ({ x: X + c + v, y: -c + u }), length: Y + 2 * c, access: [0, Y + 2 * c] },
    SUD: { frame: (u, v) => ({ x: X + c + D - u, y: Y + c + v }), length: X + 2 * c + 2 * D, access: [D, D + X + 2 * c] },
    OUEST: { frame: (u, v) => ({ x: -c - v, y: Y + c - u }), length: Y + 2 * c, access: [0, Y + 2 * c] },
  };
  // Côté cour : v depuis le couloir vers l'intérieur de la cour.
  const cour: Record<Wing, { frame: Frame; length: number }> = {
    NORD: { frame: (u, v) => ({ x: u, y: v }), length: X },
    EST: { frame: (u, v) => ({ x: X - v, y: u }), length: Y },
    SUD: { frame: (u, v) => ({ x: X - u, y: Y - v }), length: X },
    OUEST: { frame: (u, v) => ({ x: v, y: Y - u }), length: Y },
  };

  // Anneau du couloir (ligne médiane), parcouru dans le sens horaire depuis le coin nord-ouest.
  const h = c / 2;
  const L1 = X + c; // nord et sud
  const L2 = Y + c; // est et ouest
  const perimeter = 2 * L1 + 2 * L2;
  const at = (sRaw: number) => {
    const s = ((sRaw % perimeter) + perimeter) % perimeter;
    if (s < L1) return { p: { x: -h + s, y: -h }, t: { x: 1, y: 0 } };
    if (s < L1 + L2) return { p: { x: X + h, y: -h + (s - L1) }, t: { x: 0, y: 1 } };
    if (s < 2 * L1 + L2) return { p: { x: X + h - (s - L1 - L2), y: Y + h }, t: { x: -1, y: 0 } };
    return { p: { x: -h, y: Y + h - (s - 2 * L1 - L2) }, t: { x: 0, y: -1 } };
  };
  const sOf = (p: Pt): number => {
    const cx = Math.min(Math.max(p.x, -h), X + h);
    const cy = Math.min(Math.max(p.y, -h), Y + h);
    const d = [Math.abs(cy + h), Math.abs(cx - X - h), Math.abs(cy - Y - h), Math.abs(cx + h)];
    const side = d.indexOf(Math.min(...d));
    if (side === 0) return cx + h;
    if (side === 1) return L1 + (cy + h);
    if (side === 2) return L1 + L2 + (X + h - cx);
    return 2 * L1 + L2 + (Y + h - cy);
  };

  const items: Placed<T>[] = [];
  const centre: Placed<T>[] = [];
  const fillers: Filler[] = [];

  for (const wing of wingOrder) {
    // Façade
    const row = inputs.filter((i) => i.wing === wing && i.row === "FACADE").sort((a, b) => a.order - b.order);
    const f = facade[wing];
    const total = row.reduce((s, i) => s + i.width, 0);
    const k = total > f.length ? f.length / total : 1;
    if (k < 1) warnings.push(`Aile ${wing.toLowerCase()} : ${total.toFixed(1)} m à placer pour ${f.length.toFixed(1)} m disponibles, éléments réduits.`);
    const slack = Math.max(0, f.length - total * k);
    // Aux ailes nord et sud, les angles doivent être occupés : le vide va au milieu.
    const gapAfter = wing === "NORD" || wing === "SUD" ? Math.max(0, Math.ceil(row.length / 2) - 1) : row.length - 1;
    let u = 0;
    row.forEach((item, index) => {
      const w = item.width * k;
      const u0 = u;
      const u1 = u + w;
      const lo = Math.max(u0, f.access[0]);
      const hi = Math.min(u1, f.access[1]);
      if (hi - lo < MIN_DOOR) warnings.push(`${item.label} n'a pas d'accès au couloir (angle du bâtiment).`);
      const doorU = hi > lo ? (lo + hi) / 2 : (u0 + u1) / 2;
      const door = f.frame(doorU, 0);
      items.push({
        ...item,
        rect: rectFrom(f.frame, u0, u1, 0, D),
        frame: f.frame,
        u0,
        u1,
        depthM: D,
        index,
        door,
        access: [lo, hi],
        s: sOf(door),
        scaled: k < 1,
      });
      u = u1;
      if (index === gapAfter && slack > 0.05) {
        fillers.push({
          key: `${wing}-gap`,
          rect: rectFrom(f.frame, u, u + slack, 0, D),
          frame: f.frame,
          u0: u,
          u1: u + slack,
          label: slack >= 1.2 ? "Rangement" : "",
        });
        u += slack;
      }
    });
    if (row.length === 0) {
      fillers.push({ key: `${wing}-empty`, rect: rectFrom(f.frame, 0, f.length, 0, D), frame: f.frame, u0: 0, u1: f.length, label: "" });
    }

    // Côté cour : éléments groupés au milieu de l'aile.
    const inner = inputs.filter((i) => i.wing === wing && i.row === "COUR").sort((a, b) => a.order - b.order);
    const cf = cour[wing];
    const innerTotal = inner.reduce((s, i) => s + i.width, 0);
    let ui = Math.max(0, (cf.length - innerTotal) / 2);
    inner.forEach((item, index) => {
      const depth = item.depth ?? BUILDING.courDepth;
      const door = cf.frame(ui + item.width / 2, 0);
      items.push({
        ...item,
        rect: rectFrom(cf.frame, ui, ui + item.width, 0, depth),
        frame: cf.frame,
        u0: ui,
        u1: ui + item.width,
        depthM: depth,
        index,
        door,
        access: [ui, ui + item.width],
        s: sOf(door),
        scaled: false,
      });
      ui += item.width;
    });
  }

  for (const item of inputs.filter((i) => i.row === "CENTRE")) {
    const frame: Frame = (u, v) => ({ x: u, y: v });
    const door = { x: X / 2, y: 0 };
    centre.push({
      ...item,
      rect: { x: 0, y: 0, w: X, h: Y },
      frame,
      u0: 0,
      u1: X,
      depthM: Y,
      index: 0,
      door,
      access: [0, X],
      s: sOf(door),
      scaled: false,
    });
  }

  return {
    corridor: c,
    outer: { x: -c - D, y: -c - D, w: X + 2 * c + 2 * D, h: Y + 2 * c + 2 * D },
    courtyard: { x: 0, y: 0, w: X, h: Y },
    ring: { perimeter, at },
    items,
    centre,
    fillers,
    warnings,
  };
}

/** Flèches d'évacuation : positions sur l'anneau et sens vers l'issue la plus proche (par le couloir). */
export function evacuationArrows(perimeter: number, exitS: number[], step = 2.2): { s: number; dir: 1 | -1 }[] {
  if (exitS.length === 0) return [];
  const arrows: { s: number; dir: 1 | -1 }[] = [];
  for (let s = step / 2; s < perimeter; s += step) {
    let best = Infinity;
    let dir: 1 | -1 = 1;
    for (const e of exitS) {
      const cw = (((e - s) % perimeter) + perimeter) % perimeter;
      const ccw = (((s - e) % perimeter) + perimeter) % perimeter;
      if (cw < best) {
        best = cw;
        dir = 1;
      }
      if (ccw < best) {
        best = ccw;
        dir = -1;
      }
    }
    if (best > 1.3) arrows.push({ s, dir });
  }
  return arrows;
}
