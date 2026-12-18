import type { Metadata } from "next";
import Link from "next/link";
import { Badge, EmptyState, PageHeader } from "@/components/ui";
import { prisma } from "@/lib/db";
import { floorName, spaceKindLabels } from "@/lib/plan";

export const metadata: Metadata = { title: "Espaces et locaux" };

export default async function SpacesPage() {
  const spaces = await prisma.space.findMany({ orderBy: [{ floor: "desc" }, { planWing: "asc" }, { planOrder: "asc" }] });
  const floors = [...new Set(spaces.map((s) => s.floor))];
  return (
    <>
      <PageHeader
        title="Espaces et locaux"
        description="Tout ce qui n'est pas une chambre : escaliers, ascenseur, locaux techniques, rangements, espaces communs."
        back={{ href: "/plans", label: "Plans des étages" }}
        actions={<Link href="/plans/espaces/nouveau" className="btn-primary">+ Nouvel espace</Link>}
      />
      {spaces.length === 0 ? (
        <EmptyState>Aucun espace pour l&apos;instant.</EmptyState>
      ) : (
        <div className="space-y-6">
          {floors.map((f) => (
            <section key={f}>
              <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-stone-500">{floorName(f)}</h2>
              <div className="card divide-y divide-stone-100 p-0 sm:p-0">
                {spaces
                  .filter((s) => s.floor === f)
                  .map((s) => (
                    <Link
                      key={s.id}
                      href={`/plans/espaces/${s.id}`}
                      className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-stone-50"
                    >
                      <span className="font-medium text-stone-800">{s.name}</span>
                      <span className="flex flex-wrap justify-end gap-1.5">
                        {s.isExit && <Badge tone="teal">Issue</Badge>}
                        <Badge>{spaceKindLabels[s.kind]}</Badge>
                      </span>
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
