import type { Metadata } from "next";
import Link from "next/link";
import { Badge, EmptyState, PageHeader } from "@/components/ui";
import { prisma } from "@/lib/db";
import { bedTypeLabels, euros } from "@/lib/format";

export const metadata: Metadata = { title: "Types de chambres" };

/** « 18 m² » ou « 18 à 19 m² » selon les surfaces propres aux chambres. */
function sizeRange(typeSize: number, roomSizes: (number | null)[]) {
  const sizes = roomSizes.map((s) => s ?? typeSize);
  if (sizes.length === 0) return `${typeSize} m²`;
  const min = Math.min(...sizes);
  const max = Math.max(...sizes);
  return min === max ? `${min} m²` : `${min} à ${max} m²`;
}

export default async function RoomTypesPage() {
  const types = await prisma.roomType.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: { _count: { select: { rooms: true } }, rooms: { select: { sizeM2: true } } },
  });
  return (
    <>
      <PageHeader
        title="Types de chambres"
        description="Les catégories que vous vendez. Chaque chambre appartient à un type."
        actions={
          <Link href="/types-chambres/nouveau" className="btn-primary">
            + Nouveau type
          </Link>
        }
      />
      {types.length === 0 ? (
        <EmptyState>Aucun type de chambre pour l&apos;instant.</EmptyState>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {types.map((t) => (
            <Link key={t.id} href={`/types-chambres/${t.id}`} className="card flex flex-col gap-3 transition hover:border-teal-300 hover:shadow">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium tracking-wide text-teal-700">{t.code}</p>
                  <h2 className="font-serif text-lg text-stone-900">{t.name}</h2>
                </div>
                <div className="text-right">
                  <p className="text-lg font-semibold text-stone-900">{euros(t.basePriceCents)}</p>
                  <p className="text-xs text-stone-500">tarif de base / nuit</p>
                </div>
              </div>
              <p className="text-sm text-stone-600">{t.description}</p>
              <div className="flex flex-wrap gap-1.5">
                <Badge tone="teal">{t._count.rooms} chambre{t._count.rooms > 1 ? "s" : ""}</Badge>
                {t.sizeM2 && <Badge>{sizeRange(t.sizeM2, t.rooms.map((r) => r.sizeM2))}</Badge>}
                <Badge>{bedTypeLabels[t.bedType]}</Badge>
                <Badge>
                  {t.maxAdults} adulte{t.maxAdults > 1 ? "s" : ""}
                  {t.maxChildren > 0 && ` + ${t.maxChildren} enfant${t.maxChildren > 1 ? "s" : ""}`}
                </Badge>
              </div>
              {t.amenities.length > 0 && (
                <p className="text-xs text-stone-500">{t.amenities.join(" · ")}</p>
              )}
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
