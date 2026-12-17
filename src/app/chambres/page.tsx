import type { Metadata } from "next";
import Link from "next/link";
import type { RoomView } from "@prisma/client";
import { Badge, EmptyState, PageHeader } from "@/components/ui";
import { prisma } from "@/lib/db";
import { viewLabels } from "@/lib/format";

export const metadata: Metadata = { title: "Chambres" };

type Search = { type?: string; view?: string; statut?: string };

export default async function RoomsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const roomTypes = await prisma.roomType.findMany({ orderBy: { sortOrder: "asc" } });
  const where = {
    ...(sp.type ? { roomTypeId: Number(sp.type) } : {}),
    ...(sp.view && sp.view in viewLabels ? { view: sp.view as RoomView } : {}),
    ...(sp.statut === "actives" ? { active: true } : sp.statut === "inactives" ? { active: false } : {}),
  };
  const rooms = await prisma.room.findMany({
    where,
    include: { roomType: true },
    orderBy: [{ floor: "asc" }, { number: "asc" }],
  });
  const total = await prisma.room.count();
  const floors = [...new Set(rooms.map((r) => r.floor))];

  return (
    <>
      <PageHeader
        title="Chambres"
        description={`${total} chambres au total. Filtrez par type, vue ou statut.`}
        actions={
          <>
            <Link href="/chambres/plan" className="btn-secondary">Plan des étages</Link>
            <Link href="/chambres/nouvelle" className="btn-primary">+ Nouvelle chambre</Link>
          </>
        }
      />

      <form className="card mb-6 grid gap-3 sm:grid-cols-4 sm:items-end" method="get">
        <label className="text-sm">
          <span className="mb-1 block font-medium text-stone-700">Type</span>
          <select name="type" defaultValue={sp.type ?? ""} className="input">
            <option value="">Tous les types</option>
            {roomTypes.map((t) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="mb-1 block font-medium text-stone-700">Vue</span>
          <select name="view" defaultValue={sp.view ?? ""} className="input">
            <option value="">Toutes les vues</option>
            {Object.entries(viewLabels).map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="mb-1 block font-medium text-stone-700">Statut</span>
          <select name="statut" defaultValue={sp.statut ?? ""} className="input">
            <option value="">Toutes</option>
            <option value="actives">En service</option>
            <option value="inactives">Hors service</option>
          </select>
        </label>
        <div className="flex gap-2">
          <button className="btn-primary flex-1">Filtrer</button>
          <Link href="/chambres" className="btn-secondary">Effacer</Link>
        </div>
      </form>

      {rooms.length === 0 ? (
        <EmptyState>Aucune chambre ne correspond à ces filtres.</EmptyState>
      ) : (
        <div className="space-y-8">
          {floors.map((floor) => (
            <section key={floor}>
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-stone-500">
                {floor === 0 ? "Rez-de-chaussée" : `${floor}${floor === 1 ? "er" : "e"} étage`}
              </h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {rooms
                  .filter((r) => r.floor === floor)
                  .map((r) => (
                    <Link
                      key={r.id}
                      href={`/chambres/${r.id}`}
                      className={`card flex flex-col gap-2 transition hover:border-teal-300 hover:shadow ${
                        r.active ? "" : "opacity-70"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-serif text-2xl text-stone-900">{r.number}</span>
                        {r.active ? <Badge tone="teal">En service</Badge> : <Badge tone="red">Hors service</Badge>}
                      </div>
                      <p className="text-sm font-medium text-stone-700">
                        {r.roomType.name}
                        {(r.sizeM2 ?? r.roomType.sizeM2) && (
                          <span className="font-normal text-stone-500"> · {r.sizeM2 ?? r.roomType.sizeM2} m²</span>
                        )}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        <Badge tone={r.view === "TOITS" || r.view === "MONUMENT" ? "sky" : "stone"}>{viewLabels[r.view]}</Badge>
                        {r.accessible && <Badge tone="violet">PMR</Badge>}
                        {r.connectingRoom && <Badge tone="amber">Communique avec {r.connectingRoom}</Badge>}
                      </div>
                      {r.features.length > 0 && <p className="text-xs text-stone-500">{r.features.join(" · ")}</p>}
                      {r.notes && <p className="text-xs italic text-stone-500">{r.notes}</p>}
                    </Link>
                  ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
