import type { Metadata } from "next";
import Link from "next/link";
import { Badge, EmptyState, PageHeader } from "@/components/ui";
import { prisma } from "@/lib/db";
import { penaltyLabels } from "@/lib/format";
import { policySummary } from "@/lib/policy";

export const metadata: Metadata = { title: "Offres et annulation" };

export default async function ConditionsPage() {
  const [ratePlans, policies] = await Promise.all([
    prisma.ratePlan.findMany({ include: { cancellationPolicy: true }, orderBy: { id: "asc" } }),
    prisma.cancellationPolicy.findMany({ include: { _count: { select: { ratePlans: true } } }, orderBy: { id: "asc" } }),
  ]);
  return (
    <>
      <PageHeader
        title="Offres et conditions d'annulation"
        description="Une offre part du prix de la saison et y applique une remise ou un supplément, avec ses propres conditions."
      />

      <section className="mb-10">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-stone-900">Offres commerciales</h2>
          <Link href="/tarifs/offres/nouvelle" className="btn-primary">+ Nouvelle offre</Link>
        </div>
        {ratePlans.length === 0 ? (
          <EmptyState>Aucune offre.</EmptyState>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {ratePlans.map((r) => (
              <Link key={r.id} href={`/tarifs/offres/${r.id}`} className="card flex flex-col gap-2 transition hover:border-teal-300 hover:shadow">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium tracking-wide text-teal-700">{r.code}</p>
                    <h3 className="font-serif text-lg text-stone-900">{r.name}</h3>
                  </div>
                  <span className={`text-lg font-semibold ${r.adjustmentPct < 0 ? "text-emerald-700" : "text-stone-900"}`}>
                    {r.adjustmentPct === 0 ? "Prix saison" : `${r.adjustmentPct > 0 ? "+" : ""}${r.adjustmentPct} %`}
                  </span>
                </div>
                <p className="text-sm text-stone-600">{r.description}</p>
                <div className="flex flex-wrap gap-1.5">
                  {!r.active && <Badge tone="red">Désactivée</Badge>}
                  {r.breakfastIncluded && <Badge tone="amber">Petit-déjeuner inclus</Badge>}
                  {r.minStay > 1 && <Badge>{r.minStay} nuits min.</Badge>}
                  <Badge tone="teal">{r.cancellationPolicy.name}</Badge>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-stone-900">Conditions d&apos;annulation</h2>
          <Link href="/tarifs/annulation/nouvelle" className="btn-primary">+ Nouvelle condition</Link>
        </div>
        {policies.length === 0 ? (
          <EmptyState>Aucune condition d&apos;annulation.</EmptyState>
        ) : (
          <div className="grid gap-4 md:grid-cols-3">
            {policies.map((p) => (
              <Link key={p.id} href={`/tarifs/annulation/${p.id}`} className="card flex flex-col gap-2 transition hover:border-teal-300 hover:shadow">
                <h3 className="font-medium text-stone-900">{p.name}</h3>
                <p className="text-sm text-teal-800">{policySummary(p)}</p>
                <p className="text-sm text-stone-600">{p.description}</p>
                <div className="mt-auto flex flex-wrap gap-1.5 pt-1">
                  <Badge>{penaltyLabels[p.penaltyType]}</Badge>
                  <Badge tone="teal">{p._count.ratePlans} offre{p._count.ratePlans > 1 ? "s" : ""}</Badge>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
