// Plan d'étage à l'échelle : immeuble en U autour d'une cour (le 4e côté est le mur
// mitoyen), couloir central avec chambres côté rue et côté cour, dessinées à leur
// surface réelle avec lit et salle de bain.
// En mode « evacuation », les flèches suivent le couloir vers l'issue la plus proche.
import type { BedType, PlanRow, SpaceKind, Wing } from "@prisma/client";
import {
  BUILDING,
  computeFloor,
  evacuationArrows,
  type Frame,
  type ItemInput,
  type Placed,
  type Pt,
} from "@/lib/building";
import { spaceKindColors, typePalette } from "@/lib/plan";

export type PlanRoom = {
  id: number;
  number: string;
  planWing: Wing;
  planRow: PlanRow;
  planOrder: number;
  sizeM2: number | null;
  active: boolean;
  accessible: boolean;
  connectingRoom: string | null;
  features: string[];
  roomTypeId: number;
  roomType: { code: string; sizeM2: number | null; bedType: BedType };
};

export type PlanSpace = {
  id: number;
  name: string;
  kind: SpaceKind;
  planWing: Wing;
  planRow: PlanRow;
  planOrder: number;
  planWidthCm: number;
  planDepthCm: number | null;
  isExit: boolean;
  notes?: string | null;
};

type Data =
  | { type: "room"; room: PlanRoom; size: number; color: (typeof typePalette)[number] }
  | { type: "space"; space: PlanSpace };

type Mode = "pms" | "evacuation";

const S = 34; // pixels par mètre
const M = 2; // marge autour du bâtiment, en mètres (noms des rues)
const GREEN = "#15803d";
const WALL = "#44403c";

function wrap(text: string, maxPx: number, fontPx: number): string[] {
  const maxChars = Math.max(4, Math.floor(maxPx / (fontPx * 0.56)));
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    if (!line) line = word;
    else if ((line + " " + word).length <= maxChars) line += " " + word;
    else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function FloorPlanSvg({
  rooms,
  spaces,
  roomTypeIds,
  mode,
  corridorWidthCm,
  title,
  streetName,
  corridorLabel,
}: {
  rooms: PlanRoom[];
  spaces: PlanSpace[];
  roomTypeIds: number[];
  mode: Mode;
  corridorWidthCm: number;
  title: string;
  streetName?: string;
  corridorLabel?: string;
}) {
  const inputs: ItemInput<Data>[] = [
    ...rooms.map((r): ItemInput<Data> => {
      const size = r.sizeM2 ?? r.roomType.sizeM2 ?? 20;
      const idx = Math.max(0, roomTypeIds.indexOf(r.roomTypeId)) % typePalette.length;
      return {
        key: `r${r.id}`,
        wing: r.planWing,
        row: r.planRow,
        order: r.planOrder,
        width: size / BUILDING.roomDepth,
        label: `Chambre ${r.number}`,
        data: { type: "room", room: r, size, color: typePalette[idx] },
      };
    }),
    ...spaces.map(
      (s): ItemInput<Data> => ({
        key: `s${s.id}`,
        wing: s.planWing,
        row: s.planRow,
        order: s.planOrder,
        width: s.planWidthCm / 100,
        depth: s.planDepthCm ? s.planDepthCm / 100 : undefined,
        isExit: s.isExit,
        label: s.name,
        data: { type: "space", space: s },
      }),
    ),
  ];
  const g = computeFloor(inputs, corridorWidthCm / 100);
  const ox = g.outer.x - M;
  const oy = g.outer.y - M;
  const W = (g.outer.w + 2 * M) * S;
  const H = (g.outer.h + 2 * M) * S;
  const P = (p: Pt) => ({ x: (p.x - ox) * S, y: (p.y - oy) * S });
  const R = (r: { x: number; y: number; w: number; h: number }) => ({ x: (r.x - ox) * S, y: (r.y - oy) * S, width: r.w * S, height: r.h * S });
  const line = (frame: Frame, a: [number, number], b: [number, number]) => {
    const p = P(frame(a[0], a[1]));
    const q = P(frame(b[0], b[1]));
    return { x1: p.x, y1: p.y, x2: q.x, y2: q.y };
  };
  const poly = (frame: Frame, pts: [number, number][]) => pts.map(([u, v]) => { const p = P(frame(u, v)); return `${p.x},${p.y}`; }).join(" ");
  const rectLocal = (frame: Frame, u0: number, u1: number, v0: number, v1: number) =>
    poly(frame, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);

  const exits = [...g.items, ...g.centre].filter((i) => i.isExit);
  const arrows = mode === "evacuation" ? evacuationArrows(g.path.length, exits.map((e) => e.s)) : [];
  const court = R(g.courtyard);

  const renderRoom = (it: Placed<Data>, d: Extract<Data, { type: "room" }>) => {
    const { frame, u0, u1 } = it;
    const w = u1 - u0;
    const D = it.depthM;
    const suite = d.room.roomType.code === "SUI" || w >= 9;
    const bw = suite ? 2.6 : Math.min(2.2, Math.max(1.6, w * 0.42));
    const bd = 1.8;
    const leaf = 0.8;
    const [lo, hi] = it.access;
    // Salles de bain en miroir d'une chambre à l'autre ; pour une chambre d'angle,
    // l'entrée est forcément dans la partie qui touche le couloir.
    let bathLeft = it.index % 2 === 0;
    let b0 = bathLeft ? u0 : u1 - bw;
    let b1 = bathLeft ? u0 + bw : u1;
    let hinge = bathLeft ? b1 + 0.1 : b0 - 0.1;
    const doorOk = (h: number, left: boolean) => (left ? h >= lo && h + leaf <= hi : h - leaf >= lo && h <= hi);
    if (!doorOk(hinge, bathLeft)) {
      if (lo > u0 + 0.5) {
        bathLeft = true;
        b1 = lo;
        b0 = Math.max(u0, lo - bw);
        hinge = lo + 0.05;
      } else {
        bathLeft = false;
        b0 = hi;
        b1 = Math.min(u1, hi + bw);
        hinge = hi - 0.05;
      }
    }
    // Lit : tête contre le mur opposé à la salle de bain, côté fenêtre.
    const bedType = d.room.roomType.bedType;
    const bedW = bedType === "KING" || bedType === "KING_OR_TWIN" ? 1.8 : bedType === "QUEEN" ? 1.6 : bedType === "DOUBLE" ? 1.4 : bedType === "TWIN" ? 1.8 : 0.9;
    const bedL = 2.0;
    const zone0 = bd + 0.3;
    const zone1 = D - 0.2;
    const bv0 = zone0 + Math.max(0, (zone1 - zone0 - bedW) / 2);
    const bv1 = Math.min(zone1, bv0 + bedW);
    const headAtEnd = (b0 + b1) / 2 < (u0 + u1) / 2;
    const bedU0 = headAtEnd ? u1 - 0.08 - bedL : u0 + 0.08;
    const bedU1 = bedU0 + bedL;
    const pillowU0 = headAtEnd ? bedU1 - 0.45 : bedU0;
    const pillowU1 = pillowU0 + 0.45;
    const twin = bedType === "TWIN";
    // Porte : dans l'entrée, à côté de la salle de bain.
    const sgn = bathLeft ? 1 : -1;
    const arc: [number, number][] = Array.from({ length: 7 }, (_, i) => {
      const a = (Math.PI / 2) * (i / 6);
      return [hinge + sgn * leaf * Math.cos(a), leaf * Math.sin(a)];
    });
    const entranceMid = bathLeft ? (b1 + Math.min(u1, b1 + 3)) / 2 : (Math.max(u0, b0 - 3) + b0) / 2;
    const label = P(frame(suite ? (bathLeft ? b1 + 1.6 : b0 - 1.6) : entranceMid, bd * 0.55));
    const out = mode === "pms" ? d.color : { fill: "#ffffff", stroke: WALL, text: "#1c1917" };
    const [wl, wh] = it.windows ?? [0, 0];
    const glassWall = d.room.features.some((f) => /verri[eè]re/i.test(f));
    const windows = it.windows ? (glassWall ? 1 : Math.max(1, Math.round((wh - wl) / 2.8))) : 0;
    const terrace = d.room.features.some((f) => f.toLowerCase().startsWith("terrasse"));
    const body = (
      <g>
        <polygon points={rectLocal(frame, u0, u1, 0, D)} fill={d.room.active || mode === "evacuation" ? out.fill : "#f5f5f4"} stroke={WALL} strokeWidth={1.6} />
        {/* Salle de bain */}
        <polygon points={rectLocal(frame, b0, b1, 0, bd)} fill="#e0f2fe" stroke="#0369a1" strokeWidth={0.9} />
        <text {...(() => { const p = P(frame((b0 + b1) / 2, bd / 2)); return { x: p.x, y: p.y + 3 }; })()} textAnchor="middle" fontSize={8} fill="#0369a1">SdB</text>
        {/* Lit(s) */}
        {twin ? (
          <>
            <polygon points={rectLocal(frame, bedU0, bedU1, bv0, bv0 + 0.85)} fill="#fff" stroke="#57534e" strokeWidth={0.9} />
            <polygon points={rectLocal(frame, bedU0, bedU1, bv1 - 0.85, bv1)} fill="#fff" stroke="#57534e" strokeWidth={0.9} />
          </>
        ) : (
          <polygon points={rectLocal(frame, bedU0, bedU1, bv0, bv1)} fill="#fff" stroke="#57534e" strokeWidth={0.9} />
        )}
        <polygon points={rectLocal(frame, pillowU0, pillowU1, bv0 + 0.1, bv1 - 0.1)} fill="#e7e5e4" stroke="#78716c" strokeWidth={0.6} />
        {/* Coin salon pour les grandes chambres */}
        {w >= 6.5 && (
          <polygon
            points={rectLocal(frame, headAtEnd ? u0 + 0.3 : u1 - 2.1, headAtEnd ? u0 + 2.1 : u1 - 0.3, D - 1.0, D - 0.2)}
            fill="#f5f5f4"
            stroke="#a8a29e"
            strokeWidth={0.8}
          />
        )}
        {suite && (
          <line {...line(frame, [(u0 + u1) / 2, bd + 0.2], [(u0 + u1) / 2, D - 1.4])} stroke={WALL} strokeWidth={1.2} />
        )}
        {/* Porte */}
        <line {...line(frame, [hinge, 0], [hinge, leaf])} stroke={WALL} strokeWidth={1} />
        <polyline points={poly(frame, arc)} fill="none" stroke="#a8a29e" strokeWidth={0.8} strokeDasharray="2 2" />
        {/* Fenêtres */}
        {Array.from({ length: windows }, (_, i) => {
          const c = wl + ((wh - wl) * (i + 0.5)) / windows;
          const half = glassWall ? (wh - wl) / 2 - 0.2 : 0.6;
          return <line key={i} {...line(frame, [c - half, D], [c + half, D])} stroke="#38bdf8" strokeWidth={glassWall ? 6 : 4} />;
        })}
        <text x={label.x} y={label.y - (mode === "pms" ? 2 : -4)} textAnchor="middle" fontSize={13} fontWeight={600} fill={out.text}>
          {d.room.number}
        </text>
        {mode === "pms" && (
          <text x={label.x} y={label.y + 10} textAnchor="middle" fontSize={8.5} fill={out.text} opacity={0.85}>
            {`${d.room.active ? d.room.roomType.code : "H.S."} · ${d.size} m²${d.room.accessible ? " · ♿" : ""}${d.room.connectingRoom ? " ⇄" : ""}${terrace ? " · terrasse" : ""}${glassWall ? " · verrière" : ""}`}
          </text>
        )}
      </g>
    );
    return mode === "pms" ? (
      <a key={it.key} href={`/chambres/${d.room.id}`} className="hover:opacity-80">
        {body}
      </a>
    ) : (
      <g key={it.key}>{body}</g>
    );
  };

  const renderSpace = (it: Placed<Data>, s: PlanSpace) => {
    const { frame, u0, u1 } = it;
    const D = it.depthM;
    const exit = it.isExit && mode === "evacuation";
    const col = exit ? { fill: "#dcfce7", stroke: GREEN, text: "#14532d" } : spaceKindColors[s.kind];
    const r = R(it.rect);
    const lines = wrap(s.name, r.width - 6, 9.5);
    const body = (
      <g>
        {D < BUILDING.roomDepth - 0.05 && (
          <polygon points={rectLocal(frame, u0, u1, D, BUILDING.roomDepth)} fill="url(#hatch)" stroke={WALL} strokeWidth={1} />
        )}
        <polygon points={rectLocal(frame, u0, u1, 0, D)} fill={col.fill} stroke={exit ? GREEN : WALL} strokeWidth={exit ? 2.6 : 1.4} />
        {s.kind === "ESCALIER" &&
          Array.from({ length: Math.floor((D - 0.4) / 0.3) }, (_, i) => (
            <line key={i} {...line(frame, [u0 + 0.15, 0.4 + i * 0.3], [u1 - 0.15, 0.4 + i * 0.3])} stroke={col.stroke} strokeWidth={0.7} opacity={0.7} />
          ))}
        {s.kind === "ASCENSEUR" && (
          <>
            <line {...line(frame, [u0 + 0.2, 0.2], [u1 - 0.2, D - 0.2])} stroke="#78716c" strokeWidth={0.8} />
            <line {...line(frame, [u1 - 0.2, 0.2], [u0 + 0.2, D - 0.2])} stroke="#78716c" strokeWidth={0.8} />
          </>
        )}
        {(s.kind === "ESCALIER" || s.kind === "ASCENSEUR") ? (
          <rect x={r.x + 3} y={r.y + r.height / 2 - 8 - (lines.length - 1) * 5.5} width={r.width - 6} height={12 + (lines.length - 1) * 11} fill="#ffffffd0" rx={3} />
        ) : null}
        {lines.map((l, i) => (
          <text key={i} x={r.x + r.width / 2} y={r.y + r.height / 2 + 3 + (i - (lines.length - 1) / 2) * 11} textAnchor="middle" fontSize={9.5} fill={col.text}>
            {l}
          </text>
        ))}
        {exit && (
          <text x={r.x + r.width / 2} y={r.y + r.height / 2 + 4 + ((lines.length + 1) / 2) * 11} textAnchor="middle" fontSize={9} fontWeight={700} fill={GREEN}>
            SORTIE
          </text>
        )}
      </g>
    );
    return mode === "pms" ? (
      <a key={it.key} href={`/plans/espaces/${s.id}`} className="hover:opacity-80">
        {body}
      </a>
    ) : (
      <g key={it.key}>{body}</g>
    );
  };

  const centre = g.centre[0];
  const centreSpace = centre?.data.type === "space" ? centre.data.space : null;
  const centreColor = centreSpace ? spaceKindColors[centreSpace.kind] : spaceKindColors.EXTERIEUR;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={title} fontFamily="var(--font-inter), system-ui, sans-serif">
      <defs>
        <pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="6" stroke="#d6d3d1" strokeWidth="2" />
        </pattern>
        <pattern id="hatch-dark" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="5" stroke="#78716c" strokeWidth="1.5" />
        </pattern>
      </defs>
      {/* Rues et mur mitoyen */}
      <text x={W / 2} y={16} textAnchor="middle" fontSize={11} fill="#78716c" letterSpacing={1}>
        {(streetName ?? "Rue").toUpperCase()}
      </text>
      <text transform={`translate(16 ${H / 2}) rotate(-90)`} textAnchor="middle" fontSize={11} fill="#78716c" letterSpacing={1}>RUE (FAÇADE OUEST)</text>
      <text transform={`translate(${W - 16} ${H / 2}) rotate(90)`} textAnchor="middle" fontSize={11} fill="#78716c" letterSpacing={1}>RUE (FAÇADE EST)</text>
      {(() => {
        const a = P({ x: g.outer.x, y: g.outer.y + g.outer.h });
        const b = P({ x: g.outer.x + g.outer.w, y: g.outer.y + g.outer.h });
        return (
          <g>
            <rect x={a.x} y={a.y} width={b.x - a.x} height={10} fill="url(#hatch-dark)" stroke={WALL} strokeWidth={1.2} />
            <text x={W / 2} y={a.y + 26} textAnchor="middle" fontSize={11} fill="#78716c" letterSpacing={1}>MUR MITOYEN · IMMEUBLE VOISIN</text>
          </g>
        );
      })()}

      {/* Couloir central */}
      {g.corridorRects.map((r, i) => (
        <rect key={i} {...R(r)} fill={mode === "evacuation" ? "#f0fdf4" : "#fafaf9"} />
      ))}
      {/* Cour */}
      <rect {...court} fill={centreColor.fill} stroke={WALL} strokeWidth={1.6} />
      {centreSpace && /verri[eè]re/i.test(centreSpace.name + " " + (centreSpace.notes ?? "")) &&
        Array.from({ length: Math.floor(g.courtyard.w / 1.2) }, (_, i) => {
          const x = court.x + ((i + 1) * court.width) / (Math.floor(g.courtyard.w / 1.2) + 1);
          return <line key={i} x1={x} y1={court.y} x2={x} y2={court.y + court.height} stroke="#7dd3fc" strokeWidth={0.8} strokeDasharray="6 4" />;
        })}
      {(() => {
        const name = centreSpace?.name ?? "Cour intérieure";
        const lines = wrap(name, court.width - 20, 12);
        const t = lines.map((l, i) => (
          <text key={i} x={court.x + court.width / 2} y={court.y + court.height * 0.62 + i * 15} textAnchor="middle" fontSize={12} fill={centreSpace ? centreColor.text : "#4d7c0f"}>
            {l}
          </text>
        ));
        return centreSpace && mode === "pms" ? <a href={`/plans/espaces/${centreSpace.id}`}>{t}</a> : <g>{t}</g>;
      })()}

      {/* Vides et rangements */}
      {g.fillers.map((f) => {
        const r = R(f.rect);
        return (
          <g key={f.key}>
            <rect {...r} fill="url(#hatch)" stroke={WALL} strokeWidth={1.2} />
            {f.label && r.width >= 60 && (
              <text x={r.x + r.width / 2} y={r.y + r.height / 2 + 3} textAnchor="middle" fontSize={9} fill="#78716c">{f.label}</text>
            )}
            {f.label && r.width < 60 && r.height >= 60 && (
              <text transform={`translate(${r.x + r.width / 2 + 3} ${r.y + r.height / 2}) rotate(-90)`} textAnchor="middle" fontSize={9} fill="#78716c">{f.label}</text>
            )}
          </g>
        );
      })}

      {g.items.map((it) => (it.data.type === "room" ? renderRoom(it, it.data) : renderSpace(it, it.data.space)))}

      {/* Largeur du couloir */}
      {corridorLabel && (() => {
        const x = BUILDING.roomDepth + g.corridor + 0.5;
        const a = P({ x, y: BUILDING.roomDepth });
        const b = P({ x, y: BUILDING.roomDepth + g.corridor });
        return (
          <g>
            <line x1={a.x} y1={a.y + 2} x2={b.x} y2={b.y - 2} stroke="#57534e" strokeWidth={1} markerStart="" />
            <line x1={a.x - 4} y1={a.y + 2} x2={a.x + 4} y2={a.y + 2} stroke="#57534e" strokeWidth={1} />
            <line x1={b.x - 4} y1={b.y - 2} x2={b.x + 4} y2={b.y - 2} stroke="#57534e" strokeWidth={1} />
            <text x={a.x + 7} y={(a.y + b.y) / 2 + 3} fontSize={9} fill="#57534e">{`Couloir ${corridorLabel}`}</text>
          </g>
        );
      })()}

      {/* Évacuation */}
      {arrows.map((a) => {
        const { p, t } = g.path.at(a.s);
        const c = P(p);
        const dx = t.x * a.dir;
        const dy = t.y * a.dir;
        const nx = -dy;
        const ny = dx;
        const L = 9;
        return (
          <path
            key={a.s}
            d={`M ${c.x - dx * L + nx * 6} ${c.y - dy * L + ny * 6} L ${c.x + dx * 3} ${c.y + dy * 3} L ${c.x - dx * L - nx * 6} ${c.y - dy * L - ny * 6}`}
            fill="none"
            stroke={GREEN}
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        );
      })}

      {/* Échelle et nord */}
      {(() => {
        const x0 = 10;
        const y0 = H - 12;
        return (
          <g>
            <line x1={x0} y1={y0} x2={x0 + 5 * S} y2={y0} stroke="#44403c" strokeWidth={2} />
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <line key={i} x1={x0 + i * S} y1={y0 - (i % 5 === 0 ? 5 : 3)} x2={x0 + i * S} y2={y0} stroke="#44403c" strokeWidth={1} />
            ))}
            <text x={x0 + 5 * S + 4} y={y0 + 3} fontSize={9} fill="#44403c">5 m</text>
            <g transform={`translate(${W - 18} 18)`}>
              <path d="M 0 -10 L 5 6 L 0 2 L -5 6 Z" fill="#44403c" />
              <text y={16} textAnchor="middle" fontSize={8} fill="#44403c">N</text>
            </g>
          </g>
        );
      })()}
    </svg>
  );
}

export function planWarnings(rooms: PlanRoom[], spaces: PlanSpace[], corridorWidthCm: number): string[] {
  const inputs: ItemInput<null>[] = [
    ...rooms.map((r) => ({ key: `r${r.id}`, wing: r.planWing, row: r.planRow, order: r.planOrder, width: (r.sizeM2 ?? r.roomType.sizeM2 ?? 20) / BUILDING.roomDepth, label: `Chambre ${r.number}`, data: null })),
    ...spaces.map((s) => ({ key: `s${s.id}`, wing: s.planWing, row: s.planRow, order: s.planOrder, width: s.planWidthCm / 100, depth: s.planDepthCm ? s.planDepthCm / 100 : undefined, isExit: s.isExit, label: s.name, data: null })),
  ];
  return computeFloor(inputs, corridorWidthCm / 100).warnings;
}
