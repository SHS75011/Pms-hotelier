import Link from "next/link";
import { Badge, Stat } from "@/components/ui";
import { prisma } from "@/lib/db";
import { euros, formatDate, todayInParis, viewLabels } from "@/lib/format";
import { nightlyRoomPrice, seasonForDate } from "@/lib/pricing";
import { loadSeasons } from "@/lib/rates";

export default async function DashboardPage() {
  const [hotel, roomTypes, rooms, seasons, ratePlans] = await Promise.all([
    prisma.hotel.findFirst(),
    prisma.roomType.findMany({ orderBy: { sortOrder: "asc" }, include: { rooms: true } }),
    prisma.room.findMany(),
    loadSeasons(),
    prisma.ratePlan.count({ where: { active: true } }),
  ]);
  const today = todayInParis();
  const season = seasonForDate(today, seasons);
  const nextSeason = seasons.find((s) => s.startDate > today);
  const activeRooms = rooms.filter((r) => r.active);
  const capacity = roomTypes.reduce(
    (sum, t) => sum + t.rooms.filter((r) => r.active).length * (t.maxAdults + t.maxChildren),
    0,
  );
  const views = Object.entries(
    activeRooms.reduce<Record<string, number>>((acc, r) => ({ ...acc, [r.view]: (acc[r.view] ?? 0) + 1 }), {}),
  ).sort((a, b) => b[1] - a[1]);

  return (
    <>
      <div className="mb-6">
        <p className="text-sm text-stone-500">{formatDate(today)}</p>
        <h1 className="font-serif text-3xl text-stone-900">
          {hotel?.name ?? "Bienvenue"}{" "}
          {hotel && hotel.stars > 0 && <span className="align-middle text-lg text-amber-500">{"★".repeat(hotel.stars)}</span>}
        </h1>
        {hotel && <p className="mt-1 text-sm text-stone-600">{hotel.address}, {hotel.postalCode} {hotel.city}</p>}
      </div>

      <div className="mb-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Chambres en service" value={`${activeRooms.length} / ${rooms.length}`} sub={`${rooms.length - activeRooms.length} hors service`} />
        <Stat label="Types de chambres" value={roomTypes.length} />
        <Stat label="Capacité maximale" value={`${capacity} pers.`} sub="chambres en service" />
        <Stat label="Offres actives" value={ratePlans} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="card lg:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-stone-900">Prix de ce soir</h2>
            {season ? (
              <span className="flex items-center gap-2 text-sm text-stone-600">
                <span className="size-2.5 rounded-full" style={{ backgroundColor: season.color }} />
                {season.name}
              </span>
            ) : (
              <Badge>Tarif de base</Badge>
            )}
          </div>
          <ul className="divide-y divide-stone-100">
            {roomTypes.map((t) => {
              const { base, weekend } = nightlyRoomPrice(today, t, seasons);
              const active = t.rooms.filter((r) => r.active).length;
              return (
                <li key={t.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div>
                    <p className="font-medium text-stone-800">{t.name}</p>
                    <p className="text-xs text-stone-500">{active} chambre{active > 1 ? "s" : ""} en service</p>
                  </div>
                  <p className="text-lg font-semibold tabular-nums text-stone-900">{euros(base + weekend)}</p>
                </li>
              );
            })}
          </ul>
          <Link href="/tarifs" className="mt-3 inline-block text-sm text-teal-700 hover:underline">Voir la grille tarifaire →</Link>
        </section>

        <div className="space-y-6">
          <section className="card">
            <h2 className="mb-3 text-lg font-semibold text-stone-900">Répartition par vue</h2>
            <ul className="space-y-2">
              {views.map(([view, count]) => (
                <li key={view} className="flex items-center gap-3 text-sm">
                  <span className="w-24 text-stone-600">{viewLabels[view as keyof typeof viewLabels]}</span>
                  <span className="h-2 flex-1 rounded-full bg-stone-100">
                    <span className="block h-2 rounded-full bg-teal-600" style={{ width: `${(count / activeRooms.length) * 100}%` }} />
                  </span>
                  <span className="w-6 text-right tabular-nums">{count}</span>
                </li>
              ))}
            </ul>
          </section>
          {nextSeason && (
            <section className="card">
              <h2 className="mb-1 text-lg font-semibold text-stone-900">Prochaine saison</h2>
              <p className="flex items-center gap-2 text-sm text-stone-700">
                <span className="size-2.5 rounded-full" style={{ backgroundColor: nextSeason.color }} />
                {nextSeason.name}
              </p>
              <p className="text-sm text-stone-500">à partir du {formatDate(nextSeason.startDate)}</p>
            </section>
          )}
          {hotel && (
            <section className="card text-sm text-stone-600">
              <h2 className="mb-2 text-lg font-semibold text-stone-900">Repères</h2>
              <p>Arrivées à partir de {hotel.checkInTime}, départs avant {hotel.checkOutTime}.</p>
              <p>Petit-déjeuner : {euros(hotel.breakfastPriceCents)} par personne.</p>
              <p>Taxe de séjour : {euros(hotel.cityTaxCents)} par adulte et par nuit.</p>
            </section>
          )}
        </div>
      </div>
    </>
  );
}
