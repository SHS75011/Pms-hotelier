// Plan schématique d'un étage en SVG : deux rangées le long d'un couloir central,
// avec une colonne à chaque extrémité (escaliers, locaux techniques).
// En mode « evacuation », le sens d'évacuation est fléché vers l'issue la plus proche.
import type { PlanSide, SpaceKind } from "@prisma/client";
import { spaceKindColors, typePalette } from "@/lib/plan";

export type PlanItem = {
  key: string;
  side: PlanSide;
  order: number;
  weight: number;
  label: string;
  sublabel?: string;
  href?: string;
  color: { fill: string; stroke: string; text: string };
  isExit?: boolean;
  kind?: SpaceKind | "ROOM";
  outOfService?: boolean;
  icons?: string;
};

export type PlanRoom = {
  id: number;
  number: string;
  planSide: PlanSide;
  planOrder: number;
  sizeM2: number | null;
  active: boolean;
  accessible: boolean;
  connectingRoom: string | null;
  roomTypeId: number;
  roomType: { code: string; sizeM2: number | null };
};

export type PlanSpace = {
  id: number;
  name: string;
  kind: SpaceKind;
  planSide: PlanSide;
  planOrder: number;
  planWidth: number;
  isExit: boolean;
};

const W = 1000;
const END = 92; // largeur des colonnes d'extrémité
const ROW = 150; // hauteur d'une rangée
const CORRIDOR = 64;
const H = ROW * 2 + CORRIDOR;
const GREEN = "#15803d";

/** Transforme chambres et espaces en éléments de plan. */
export function toPlanItems(
  rooms: PlanRoom[],
  spaces: PlanSpace[],
  roomTypeIds: number[],
  mode: "pms" | "evacuation",
  spaceHref?: (id: number) => string,
): PlanItem[] {
  const neutralRoom = { fill: "#ffffff", stroke: "#a8a29e", text: "#292524" };
  return [
    ...rooms.map((r): PlanItem => {
      const idx = Math.max(0, roomTypeIds.indexOf(r.roomTypeId)) % typePalette.length;
      const size = r.sizeM2 ?? r.roomType.sizeM2 ?? 20;
      return {
        key: `r${r.id}`,
        side: r.planSide,
        order: r.planOrder,
        weight: size,
        label: r.number,
        sublabel: mode === "pms" ? `${r.active ? r.roomType.code : "H.S."} · ${size} m²` : undefined,
        href: mode === "pms" ? `/chambres/${r.id}` : undefined,
        color: mode === "pms" ? typePalette[idx] : neutralRoom,
        kind: "ROOM",
        outOfService: !r.active && mode === "pms",
        icons: mode === "pms" ? `${r.accessible ? "♿" : ""}${r.connectingRoom ? " ⇄" : ""}`.trim() : undefined,
      };
    }),
    ...spaces.map(
      (s): PlanItem => ({
        key: `s${s.id}`,
        side: s.planSide,
        order: s.planOrder,
        weight: s.planWidth,
        label: s.name,
        href: mode === "pms" && spaceHref ? spaceHref(s.id) : undefined,
        color: s.isExit && mode === "evacuation" ? spaceKindColors.SORTIE : spaceKindColors[s.kind],
        isExit: s.isExit,
        kind: s.kind,
      }),
    ),
  ];
}

type Box = { item: PlanItem; x: number; y: number; w: number; h: number };

function layout(items: PlanItem[]): Box[] {
  const boxes: Box[] = [];
  const by = (side: PlanSide) => items.filter((i) => i.side === side).sort((a, b) => a.order - b.order);
  // Rangées : largeurs proportionnelles aux surfaces, ramenées à la largeur disponible.
  for (const [side, y] of [["TOP", 0], ["BOTTOM", ROW + CORRIDOR]] as const) {
    const row = by(side);
    const total = row.reduce((s, i) => s + i.weight, 0) || 1;
    let x = END;
    for (const item of row) {
      const w = ((W - 2 * END) * item.weight) / total;
      boxes.push({ item, x, y, w, h: ROW });
      x += w;
    }
  }
  // Colonnes d'extrémité : hauteurs proportionnelles.
  for (const [side, x] of [["LEFT", 0], ["RIGHT", W - END]] as const) {
    const col = by(side);
    const total = col.reduce((s, i) => s + i.weight, 0) || 1;
    let y = 0;
    for (const item of col) {
      const h = (H * item.weight) / total;
      boxes.push({ item, x, y, w: END, h });
      y += h;
    }
  }
  return boxes;
}

function Label({ box, mode }: { box: Box; mode: "pms" | "evacuation" }) {
  const { item, x, y, w, h } = box;
  const isRoom = item.kind === "ROOM";
  return (
    <foreignObject x={x} y={y} width={w} height={h}>
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          padding: 4,
          color: item.outOfService ? "#a8a29e" : item.color.text,
          fontFamily: "var(--font-inter), system-ui, sans-serif",
          lineHeight: 1.15,
          overflow: "hidden",
        }}
      >
        <span style={{ fontSize: isRoom ? (mode === "pms" ? 20 : 17) : w < 75 ? 10.5 : 12.5, fontWeight: isRoom ? 600 : 500, hyphens: "auto" }}>
          {item.label}
        </span>
        {item.sublabel && <span style={{ fontSize: 11, opacity: 0.8, marginTop: 2 }}>{item.sublabel}</span>}
        {item.icons && <span style={{ fontSize: 12, marginTop: 2 }}>{item.icons}</span>}
        {item.isExit && mode === "evacuation" && (
          <span style={{ fontSize: 11, fontWeight: 700, color: GREEN, marginTop: 4 }}>SORTIE</span>
        )}
      </div>
    </foreignObject>
  );
}

/** Flèches d'évacuation dans le couloir, vers l'issue la plus proche. */
function EvacuationArrows({ boxes }: { boxes: Box[] }) {
  const exits = boxes
    .filter((b) => b.item.isExit)
    .map((b) => (b.item.side === "LEFT" ? END : b.item.side === "RIGHT" ? W - END : b.x + b.w / 2));
  if (exits.length === 0) return null;
  const cy = ROW + CORRIDOR / 2;
  const arrows: { x: number; dir: 1 | -1 }[] = [];
  for (let x = END + 40; x <= W - END - 40; x += 62) {
    const dists = exits.map((e) => Math.abs(e - x)).sort((a, b) => a - b);
    const nearest = exits.reduce((best, e) => (Math.abs(e - x) < Math.abs(best - x) ? e : best), exits[0]);
    if (Math.abs(nearest - x) < 25) continue;
    // À mi-chemin entre deux issues dans des directions opposées : pas de flèche ambiguë.
    const other = exits.find((e) => Math.sign(e - x) !== Math.sign(nearest - x));
    if (other !== undefined && dists.length > 1 && Math.abs(Math.abs(other - x) - Math.abs(nearest - x)) < 40) continue;
    arrows.push({ x, dir: nearest < x ? -1 : 1 });
  }
  return (
    <g>
      {arrows.map((a) => (
        <path
          key={a.x}
          d={`M ${a.x - 16 * a.dir} ${cy - 10} L ${a.x + 6 * a.dir} ${cy} L ${a.x - 16 * a.dir} ${cy + 10} M ${a.x - 26 * a.dir} ${cy} L ${a.x + 4 * a.dir} ${cy}`}
          fill="none"
          stroke={GREEN}
          strokeWidth={4}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
      {/* Issues dans les rangées (portes de sortie) : flèche vers la porte. */}
      {boxes
        .filter((b) => b.item.isExit && (b.item.side === "TOP" || b.item.side === "BOTTOM"))
        .map((b) => {
          const x = b.x + b.w / 2;
          const up = b.item.side === "TOP";
          const y0 = up ? ROW + 8 : ROW + CORRIDOR - 8;
          const y1 = up ? ROW - 6 : ROW + CORRIDOR + 6;
          return (
            <path
              key={b.item.key}
              d={`M ${x} ${y0} L ${x} ${y1} M ${x - 8} ${y1 + (up ? 10 : -10)} L ${x} ${y1} L ${x + 8} ${y1 + (up ? 10 : -10)}`}
              stroke={GREEN}
              strokeWidth={4}
              fill="none"
              strokeLinecap="round"
            />
          );
        })}
    </g>
  );
}

export function FloorPlanSvg({
  items,
  mode,
  title,
  corridorLabel,
}: {
  items: PlanItem[];
  mode: "pms" | "evacuation";
  title: string;
  corridorLabel?: string;
}) {
  const boxes = layout(items);
  return (
    <svg viewBox={`-4 -24 ${W + 8} ${H + 48}`} className="h-auto w-full" role="img" aria-label={title}>
      <text x={W / 2} y={-8} textAnchor="middle" fontSize={12} fill="#78716c">
        Côté rue
      </text>
      <text x={W / 2} y={H + 18} textAnchor="middle" fontSize={12} fill="#78716c">
        Côté cour
      </text>
      {/* Couloir */}
      <rect x={END} y={ROW} width={W - 2 * END} height={CORRIDOR} fill={mode === "evacuation" ? "#f0fdf4" : "#fafaf9"} />
      {mode === "pms" ? (
        <text x={W / 2} y={ROW + CORRIDOR / 2 + 4} textAnchor="middle" fontSize={12} fill="#a8a29e" letterSpacing={1.5}>
          {corridorLabel ? `COULOIR · ${corridorLabel}` : "COULOIR"}
        </text>
      ) : (
        corridorLabel && (
          <text x={END + 8} y={ROW + 12} fontSize={10} fill="#166534">
            {`Couloir ${corridorLabel}`}
          </text>
        )
      )}
      {/* Cotes de largeur du couloir */}
      {corridorLabel && (
        <g stroke="#a8a29e" strokeWidth={1}>
          <line x1={W - END - 10} x2={W - END - 10} y1={ROW + 4} y2={ROW + CORRIDOR - 4} />
          <line x1={W - END - 14} x2={W - END - 6} y1={ROW + 4} y2={ROW + 4} />
          <line x1={W - END - 14} x2={W - END - 6} y1={ROW + CORRIDOR - 4} y2={ROW + CORRIDOR - 4} />
        </g>
      )}
      {boxes.map((b) => {
        const rect = (
          <g key={b.item.key}>
            <rect
              x={b.x + 1.5}
              y={b.y + 1.5}
              width={b.w - 3}
              height={b.h - 3}
              rx={6}
              fill={b.item.outOfService ? "#f5f5f4" : b.item.color.fill}
              stroke={b.item.outOfService ? "#f87171" : b.item.isExit && mode === "evacuation" ? GREEN : b.item.color.stroke}
              strokeWidth={b.item.outOfService || (b.item.isExit && mode === "evacuation") ? 3 : 1.5}
            />
            {b.item.kind === "ESCALIER" && (
              <g stroke={b.item.color.stroke} strokeWidth={1} opacity={0.5}>
                {Array.from({ length: 6 }, (_, i) => (
                  <line key={i} x1={b.x + 12} x2={b.x + b.w - 12} y1={b.y + 14 + i * 7} y2={b.y + 14 + i * 7} />
                ))}
              </g>
            )}
            <Label box={b} mode={mode} />
          </g>
        );
        return b.item.href ? (
          <a key={b.item.key} href={b.item.href} className="cursor-pointer [&_rect]:transition hover:[&_rect]:brightness-95">
            {rect}
          </a>
        ) : (
          rect
        );
      })}
      {mode === "evacuation" && <EvacuationArrows boxes={boxes} />}
    </svg>
  );
}
