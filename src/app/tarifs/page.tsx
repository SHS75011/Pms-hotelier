import type { Metadata } from "next";
import Link from "next/link";
import { Badge, EmptyState, PageHeader } from "@/components/ui";
import { prisma } from "@/lib/db";
import { euros, formatDate, formatShortDate, todayInParis } from "@/lib/format";
import { isWeekendNight, nightlyRoomPrice, seasonForDate } from "@/lib/pricing";
import { loadSeasons } from "@/lib/rates";

export const metadata: Metadata = { title: "Tarifs et saisons" };

const DAY_MS = 86_400_000;

export default async function RatesPage() {
  const [roomTypes, seasons] = await Promise.all([
    prisma.roomType.findMany({ orderBy: { sortOrder: "asc" } }),
    loadSeasons(),
  ]);
  const today = todayInParis();
  const days = Array.from({ length: 14 }, (_, i) => new Date(today.getTime() + i * DAY_MS));
  const priceOf = (seasonId: number, roomTypeId: number) =>
    seasons.find((s) => s.id === seasonId)?.rates.find((r) => r.roomTypeId === roomTypeId)?.priceCents;

  return (
    <>
      <PageHeader
        title="Tarifs et saisons"
        description="Prix par nuit, TTC, pour une chambre occupée selon la capacité de base."
        actions={
          <>
            <Link href="/tarifs/simulateur" className="btn-secondary">Simuler un séjour</Link>
            <Link href="/tarifs/saisons/nouvelle" className="btn-primary">+ Nouvelle saison</Link>
          </>
        }
      />

      <section className="mb-8">
        <h2 className="mb-3 text-lg font-semibold text-stone-900">Prix des 14 prochaines nuits</h2>
        <p className="mb-2 text-xs text-stone-500 sm:hidden">Faites glisser le tableau vers la gauche pour voir tous les prix.</p>
        <div className="card overflow-x-auto p-0 sm:p-0">
          <table className="table-base min-w-[900px]">
            <thead>
              <tr>
                <th className="sticky left-0 bg-white">Type</th>
                {days.map((d) => {
                  const s = seasonForDate(d, seasons);
                  return (
                    <th key={d.toISOString()} className="whitespace-nowrap text-center">
                      <span className="block">{formatShortDate(d)}</span>
                      <span
                        className="mx-auto mt-1 block h-1.5 w-full rounded-full"
                        style={{ backgroundColor: s?.color ?? "#e7e5e4" }}
                        title={s?.name ?? "Hors saison"}
                      />
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {roomTypes.map((t) => (
                <tr key={t.id}>
                  <td className="sticky left-0 whitespace-nowrap bg-white font-medium">{t.name}</td>
                  {days.map((d) => {
                    const { base, weekend } = nightlyRoomPrice(d, t, seasons);
                    return (
                      <td
                        key={d.toISOString()}
                        className={`text-center tabular-nums ${isWeekendNight(d) ? "bg-stone-50" : ""}`}
                      >
                        {euros(base + weekend)}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-stone-500">
          Les colonnes grisées sont les nuits du vendredi et du samedi (supplément week-end selon la saison).
        </p>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold text-stone-900">Grille tarifaire par saison</h2>
        <p className="mb-2 text-xs text-stone-500 sm:hidden">Faites glisser le tableau vers la gauche pour voir tous les prix.</p>
        {seasons.length === 0 ? (
          <EmptyState>Aucune saison : le tarif de base de chaque type s&apos;applique toute l&apos;année.</EmptyState>
        ) : (
          <div className="card overflow-x-auto p-0 sm:p-0">
            <table className="table-base min-w-[860px]">
              <thead>
                <tr>
                  <th>Saison</th>
                  <th>Période</th>
                  <th>Règles</th>
                  {roomTypes.map((t) => (
                    <th key={t.id} className="text-right" title={t.name}>{t.code}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr className="bg-stone-50">
                  <td className="font-medium text-stone-600">Tarif de base</td>
                  <td className="text-stone-500">Hors saison</td>
                  <td />
                  {roomTypes.map((t) => (
                    <td key={t.id} className="text-right tabular-nums text-stone-600">{euros(t.basePriceCents)}</td>
                  ))}
                </tr>
                {seasons.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <Link href={`/tarifs/saisons/${s.id}`} className="flex items-center gap-2 font-medium text-teal-800 hover:underline">
                        <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: s.color }} />
                        {s.name}
                      </Link>
                    </td>
                    <td className="whitespace-nowrap text-stone-600">
                      {formatDate(s.startDate)} → {formatDate(s.endDate)}
                    </td>
                    <td>
                      <div className="flex flex-wrap gap-1">
                        {s.minStay > 1 && <Badge tone="amber">{s.minStay} nuits min.</Badge>}
                        {s.weekendSupplementPct > 0 && <Badge>+{s.weekendSupplementPct} % week-end</Badge>}
                        {s.priority > 1 && <Badge tone="violet">Prioritaire</Badge>}
                      </div>
                    </td>
                    {roomTypes.map((t) => {
                      const p = priceOf(s.id, t.id);
                      return (
                        <td key={t.id} className="text-right tabular-nums">
                          {p !== undefined ? euros(p) : <span className="text-stone-400">{euros(t.basePriceCents)}</span>}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-2 text-xs text-stone-500">
          Quand deux saisons se chevauchent, la plus prioritaire s&apos;applique (ex. un salon pendant la moyenne saison).
          Touchez une saison pour la modifier.
        </p>
      </section>
    </>
  );
}
