import type { Metadata } from "next";
import { Badge, EmptyState, PageHeader } from "@/components/ui";
import { prisma } from "@/lib/db";
import { dateToInput, euros, formatDate, formatShortDate, todayInParis } from "@/lib/format";
import { policySummary } from "@/lib/policy";
import { quoteStay } from "@/lib/pricing";
import { loadSeasons } from "@/lib/rates";

export const metadata: Metadata = { title: "Simulateur de prix" };

type Search = { type?: string; offre?: string; arrivee?: string; depart?: string; adultes?: string; enfants?: string };

const isDate = (s?: string) => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s);

export default async function SimulatorPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const [hotel, roomTypes, ratePlans, seasons] = await Promise.all([
    prisma.hotel.findFirst(),
    prisma.roomType.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.ratePlan.findMany({ where: { active: true }, include: { cancellationPolicy: true }, orderBy: { id: "asc" } }),
    loadSeasons(),
  ]);

  const today = todayInParis();
  const arrivee = isDate(sp.arrivee) ? sp.arrivee! : dateToInput(new Date(today.getTime() + 7 * 86_400_000));
  const depart = isDate(sp.depart) ? sp.depart! : dateToInput(new Date(today.getTime() + 10 * 86_400_000));
  const roomType = roomTypes.find((t) => String(t.id) === sp.type || t.code === sp.type) ?? roomTypes[0];
  const ratePlan = ratePlans.find((r) => String(r.id) === sp.offre || r.code === sp.offre) ?? ratePlans[0];
  const adults = Math.max(1, Math.min(10, Number(sp.adultes) || 2));
  const children = Math.max(0, Math.min(10, Number(sp.enfants) || 0));

  const checkIn = new Date(`${arrivee}T00:00:00Z`);
  const checkOut = new Date(`${depart}T00:00:00Z`);
  const validDates = checkOut > checkIn;
  const quote =
    roomType && ratePlan && validDates
      ? quoteStay({
          checkIn, checkOut, adults, children, roomType, ratePlan, seasons,
          breakfastPriceCents: hotel?.breakfastPriceCents ?? 0,
          cityTaxCents: hotel?.cityTaxCents ?? 0,
        })
      : null;
  const overCapacity = roomType && (adults > roomType.maxAdults || children > roomType.maxChildren);
  const deposit = quote && ratePlan ? Math.round((quote.accommodationCents * ratePlan.cancellationPolicy.depositPercent) / 100) : 0;

  return (
    <>
      <PageHeader
        title="Simulateur de prix"
        description="Vérifiez le prix d'un séjour selon les saisons, l'offre et le nombre de personnes."
      />
      {roomTypes.length === 0 || ratePlans.length === 0 ? (
        <EmptyState>Créez au moins un type de chambre et une offre active pour simuler un prix.</EmptyState>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
          <form method="get" className="card space-y-4 self-start">
            <label className="block text-sm">
              <span className="mb-1 block font-medium text-stone-700">Type de chambre</span>
              <select name="type" defaultValue={roomType?.id} className="input">
                {roomTypes.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </label>
            <label className="block text-sm">
              <span className="mb-1 block font-medium text-stone-700">Offre</span>
              <select name="offre" defaultValue={ratePlan?.id} className="input">
                {ratePlans.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-sm">
                <span className="mb-1 block font-medium text-stone-700">Arrivée</span>
                <input type="date" name="arrivee" defaultValue={arrivee} className="input" />
              </label>
              <label className="block text-sm">
                <span className="mb-1 block font-medium text-stone-700">Départ</span>
                <input type="date" name="depart" defaultValue={depart} className="input" />
              </label>
              <label className="block text-sm">
                <span className="mb-1 block font-medium text-stone-700">Adultes</span>
                <input type="number" name="adultes" min={1} max={10} defaultValue={adults} className="input" />
              </label>
              <label className="block text-sm">
                <span className="mb-1 block font-medium text-stone-700">Enfants</span>
                <input type="number" name="enfants" min={0} max={10} defaultValue={children} className="input" />
              </label>
            </div>
            <button className="btn-primary w-full">Calculer</button>
          </form>

          <div className="min-w-0 space-y-4">
            {!validDates && (
              <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-200">
                La date de départ doit être après la date d&apos;arrivée.
              </p>
            )}
            {overCapacity && roomType && (
              <p className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800 ring-1 ring-amber-200">
                Capacité dépassée : {roomType.name} accueille au maximum {roomType.maxAdults} adulte(s) et{" "}
                {roomType.maxChildren} enfant(s).
              </p>
            )}
            {quote && !quote.minStayRespected && (
              <p className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800 ring-1 ring-amber-200">
                Séjour trop court : {quote.requiredMinStay} nuits minimum sur ces dates.
              </p>
            )}
            {quote && ratePlan && roomType && (
              <>
                <div className="card">
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                      <p className="text-sm text-stone-500">
                        {roomType.name} · {ratePlan.name} · {quote.nights.length} nuit{quote.nights.length > 1 ? "s" : ""}
                      </p>
                      <p className="text-sm text-stone-500">
                        Du {formatDate(checkIn)} au {formatDate(checkOut)}
                      </p>
                    </div>
                    <p className="text-3xl font-semibold text-stone-900">{euros(quote.totalCents)}</p>
                  </div>
                  <dl className="mt-4 grid grid-cols-2 gap-2 border-t border-stone-100 pt-4 text-sm">
                    <dt className="text-stone-500">Hébergement (TTC)</dt>
                    <dd className="text-right tabular-nums">{euros(quote.accommodationCents)}</dd>
                    <dt className="text-stone-500">Taxe de séjour</dt>
                    <dd className="text-right tabular-nums">{euros(quote.cityTaxCents)}</dd>
                    {deposit > 0 && (
                      <>
                        <dt className="text-stone-500">Acompte demandé</dt>
                        <dd className="text-right tabular-nums">{euros(deposit)}</dd>
                      </>
                    )}
                  </dl>
                  <p className="mt-3 text-sm text-teal-800">{policySummary(ratePlan.cancellationPolicy)}.</p>
                </div>

                <div className="card overflow-x-auto p-0 sm:p-0">
                  <table className="table-base min-w-[560px]">
                    <thead>
                      <tr>
                        <th>Nuit</th>
                        <th>Saison</th>
                        <th className="text-right">Chambre</th>
                        <th className="text-right">Ajustements</th>
                        <th className="text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {quote.nights.map((n) => {
                        const adjustments = n.weekendSupplementCents + n.adjustmentCents + n.extraPersonCents + n.breakfastCents;
                        const details = [
                          n.weekendSupplementCents ? `week-end ${euros(n.weekendSupplementCents)}` : null,
                          n.adjustmentCents ? `offre ${euros(n.adjustmentCents)}` : null,
                          n.extraPersonCents ? `pers. sup. ${euros(n.extraPersonCents)}` : null,
                          n.breakfastCents ? `petit-déj. ${euros(n.breakfastCents)}` : null,
                        ].filter(Boolean);
                        return (
                          <tr key={n.date.toISOString()}>
                            <td className="whitespace-nowrap">{formatShortDate(n.date)}</td>
                            <td>{n.seasonName ? <Badge>{n.seasonName}</Badge> : <span className="text-stone-400">Tarif de base</span>}</td>
                            <td className="text-right tabular-nums">{euros(n.basePriceCents)}</td>
                            <td className="text-right tabular-nums">
                              {adjustments === 0 ? "—" : euros(adjustments)}
                              {details.length > 0 && <span className="block text-xs text-stone-500">{details.join(", ")}</span>}
                            </td>
                            <td className="text-right font-medium tabular-nums">{euros(n.totalCents)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
