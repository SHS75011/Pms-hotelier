import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { prisma } from "@/lib/db";
import { viewLabels } from "@/lib/format";

export const metadata: Metadata = { title: "Plan des étages" };

// Une couleur par type de chambre, dans l'ordre d'affichage des types.
const palette = [
  { tile: "bg-sky-50 ring-sky-300 text-sky-900", dot: "bg-sky-400" },
  { tile: "bg-emerald-50 ring-emerald-300 text-emerald-900", dot: "bg-emerald-400" },
  { tile: "bg-amber-50 ring-amber-300 text-amber-900", dot: "bg-amber-400" },
  { tile: "bg-violet-50 ring-violet-300 text-violet-900", dot: "bg-violet-400" },
  { tile: "bg-rose-50 ring-rose-300 text-rose-900", dot: "bg-rose-400" },
  { tile: "bg-teal-50 ring-teal-300 text-teal-900", dot: "bg-teal-400" },
];

function floorLabel(floor: number) {
  if (floor === 0) return "Rez-de-chaussée";
  return `${floor}${floor === 1 ? "er" : "e"} étage`;
}

export default async function FloorPlanPage() {
  const [roomTypes, rooms] = await Promise.all([
    prisma.roomType.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
    prisma.room.findMany({ include: { roomType: true }, orderBy: [{ floor: "desc" }, { number: "asc" }] }),
  ]);
  const colorOf = (roomTypeId: number) =>
    palette[Math.max(0, roomTypes.findIndex((t) => t.id === roomTypeId)) % palette.length];
  const floors = [...new Set(rooms.map((r) => r.floor))].sort((a, b) => b - a);

  return (
    <>
      <PageHeader
        title="Plan des étages"
        description={`${rooms.length} chambres sur ${floors.length} étages. Touchez une chambre pour la modifier.`}
        actions={<Link href="/chambres" className="btn-secondary">Vue en liste</Link>}
      />

      <div className="card mb-6 flex flex-wrap gap-x-5 gap-y-2 text-sm">
        {roomTypes.map((t) => {
          const count = rooms.filter((r) => r.roomTypeId === t.id).length;
          return (
            <span key={t.id} className="flex items-center gap-2">
              <span className={`size-3 rounded-sm ${colorOf(t.id).dot}`} />
              {t.name} <span className="text-stone-500">({count})</span>
            </span>
          );
        })}
        <span className="flex items-center gap-2 text-stone-600">♿ Accessible PMR</span>
        <span className="flex items-center gap-2 text-stone-600">⇄ Communicante</span>
        <span className="flex items-center gap-2 text-stone-600">
          <span className="size-3 rounded-sm bg-stone-200 ring-1 ring-red-400" /> Hors service
        </span>
      </div>

      <div className="space-y-4">
        {floors.map((floor) => {
          const floorRooms = rooms.filter((r) => r.floor === floor);
          const summary = roomTypes
            .map((t) => ({ t, n: floorRooms.filter((r) => r.roomTypeId === t.id).length }))
            .filter((x) => x.n > 0)
            .map((x) => `${x.n} ${x.t.code}`)
            .join(" · ");
          return (
            <section key={floor} className="card">
              <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-semibold text-stone-900">{floorLabel(floor)}</h2>
                <p className="text-xs text-stone-500">
                  {floorRooms.length} chambres · {summary}
                </p>
              </div>
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 xl:grid-cols-12">
                {floorRooms.map((r) => {
                  const c = colorOf(r.roomTypeId);
                  return (
                    <Link
                      key={r.id}
                      href={`/chambres/${r.id}`}
                      title={`${r.number} · ${r.roomType.name} · ${r.sizeM2 ?? r.roomType.sizeM2 ?? "?"} m² · ${viewLabels[r.view]}${r.active ? "" : " · hors service"}`}
                      className={`flex aspect-square flex-col items-center justify-center rounded-lg ring-1 transition hover:scale-105 hover:shadow ${
                        r.active ? c.tile : "bg-stone-100 text-stone-400 ring-2 ring-red-400"
                      }`}
                    >
                      <span className="text-sm font-semibold sm:text-base">{r.number}</span>
                      <span className="text-[10px] font-medium uppercase tracking-wide opacity-80">
                        {r.active ? r.roomType.code : "H.S."}
                      </span>
                      <span className="text-[10px] opacity-70">{r.sizeM2 ?? r.roomType.sizeM2} m²</span>
                      <span className="h-3 text-[10px] leading-3">
                        {r.accessible && "♿"}
                        {r.connectingRoom && "⇄"}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}
