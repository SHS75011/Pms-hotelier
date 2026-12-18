import type { Metadata } from "next";
import Link from "next/link";
import { saveFloor } from "@/app/actions/floors";
import { ActionForm } from "@/components/action-form";
import { EvacuationCheck } from "@/components/evacuation-check";
import { TextField } from "@/components/fields";
import { FloorPlanSvg, planWarnings } from "@/components/floor-plan";
import { prisma } from "@/lib/db";
import { streetOf } from "@/lib/plan";
import { formatMeters, unitsFromWidth } from "@/lib/evacuation";
import { EmptyState, PageHeader } from "@/components/ui";
import { floorName, spaceKindColors, typePalette } from "@/lib/plan";
import { loadFloor, loadFloors, parseFloor } from "@/lib/plan-data";

export const metadata: Metadata = { title: "Plans des étages" };

export default async function PlansPage({ searchParams }: { searchParams: Promise<{ etage?: string }> }) {
  const floors = await loadFloors();
  if (floors.length === 0) {
    return (
      <>
        <PageHeader title="Plans des étages" />
        <EmptyState>Aucune chambre ni aucun espace pour l&apos;instant.</EmptyState>
      </>
    );
  }
  const floor = parseFloor((await searchParams).etage, floors, floors.includes(1) ? 1 : floors[0]);
  const { rooms, spaces, roomTypes, settings, corridorWidthCm, check } = await loadFloor(floor);
  const corridorLabel = `${formatMeters(corridorWidthCm)} (${unitsFromWidth(corridorWidthCm)} UP)`;
  const hotel = await prisma.hotel.findFirst({ select: { address: true } });
  const warnings = planWarnings(rooms, spaces, corridorWidthCm);
  const typesHere = roomTypes.filter((t) => rooms.some((r) => r.roomTypeId === t.id));

  return (
    <>
      <PageHeader
        title="Plans des étages"
        description="Plan schématique de chaque niveau. Touchez une chambre ou un espace pour le modifier."
        actions={
          <>
            <Link href="/plans/espaces" className="btn-secondary">Gérer les espaces</Link>
            <Link href={`/plans/evacuation?etage=${floor}`} className="btn-primary">Plan d&apos;évacuation</Link>
          </>
        }
      />

      <nav className="mb-4 flex gap-2 overflow-x-auto pb-1" aria-label="Choix de l'étage">
        {[...floors].reverse().map((f) => (
          <Link
            key={f}
            href={`/plans?etage=${f}`}
            aria-current={f === floor ? "page" : undefined}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium ring-1 ${
              f === floor ? "bg-teal-700 text-white ring-teal-700" : "bg-white text-stone-700 ring-stone-300"
            }`}
          >
            {f === 0 ? "RDC" : f < 0 ? `${f}` : f === 1 ? "1er" : `${f}e`}
          </Link>
        ))}
      </nav>

      <section className="card">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold text-stone-900">{floorName(floor)}</h2>
          <p className="text-sm text-stone-500">
            {rooms.length > 0 && `${rooms.length} chambres · `}
            {spaces.length} espaces
          </p>
        </div>
        {warnings.length > 0 && (
          <ul className="mb-3 space-y-1 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800 ring-1 ring-amber-200">
            {warnings.map((w) => (
              <li key={w}>⚠ {w}</li>
            ))}
          </ul>
        )}
        <p className="mb-2 text-xs text-stone-500 md:hidden">Faites glisser le plan pour le voir en entier.</p>
        <div className="overflow-x-auto">
          <div className="min-w-[680px]">
            <FloorPlanSvg
              rooms={rooms}
              spaces={spaces}
              roomTypeIds={roomTypes.map((t) => t.id)}
              mode="pms"
              corridorWidthCm={corridorWidthCm}
              title={`Plan du ${floorName(floor)}`}
              streetName={hotel ? streetOf(hotel.address) : undefined}
              corridorLabel={corridorLabel}
            />
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 border-t border-stone-100 pt-3 text-sm text-stone-600">
          {typesHere.map((t) => {
            const idx = roomTypes.findIndex((x) => x.id === t.id) % typePalette.length;
            return (
              <span key={t.id} className="flex items-center gap-2">
                <span className={`size-3 rounded-sm ${typePalette[idx].dot}`} /> {t.name}
              </span>
            );
          })}
          <span className="flex items-center gap-2">
            <span className="size-3 rounded-sm ring-1" style={{ background: spaceKindColors.TECHNIQUE.fill }} /> Services et locaux
          </span>
          {rooms.length > 0 && (
            <>
              <span>♿ Accessible PMR</span>
              <span>⇄ Communicante</span>
            </>
          )}
        </div>
      </section>
      <p className="mt-3 text-xs text-stone-500">
        Plan à l&apos;échelle : chaque chambre est dessinée avec sa surface réelle (profondeur 4,20 m de la porte à la fenêtre),
        avec la salle de bain (SdB) côté fenêtre et le lit contre le mur du fond, chevets de chaque côté. Les zones en pointillé sont libres (non affectées). Pour déplacer une chambre, changez son aile ou son ordre dans sa fiche.
      </p>

      <section className="mt-6 grid gap-4 md:grid-cols-2">
        <div className="card">
          <EvacuationCheck check={check} />
          <p className="mt-3 text-xs text-stone-500">
            1 unité de passage (UP) = 0,90 m ; 2 UP = 1,40 m ; puis 0,60 m par UP. Moins de 20 personnes : 1 issue ;
            de 20 à 100 : 2 issues ; au-delà, 1 UP par 100 personnes. Calcul indicatif d&apos;après le règlement de
            sécurité ERP, à faire confirmer par un bureau de contrôle.
          </p>
        </div>
        <div className="card">
          <h3 className="mb-3 text-sm font-semibold text-stone-900">Réglages du niveau</h3>
          <ActionForm action={saveFloor.bind(null, floor)}>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                label="Largeur utile du couloir"
                name="corridorWidthCm"
                type="number"
                min={50}
                suffix="cm"
                defaultValue={corridorWidthCm}
                hint="Mesurée entre murs, sans obstacle."
              />
              <TextField
                label="Effectif des espaces communs"
                name="publicCapacity"
                type="number"
                min={0}
                suffix="pers."
                defaultValue={settings?.publicCapacity}
                hint={rooms.length > 0 ? "Calculé à partir des chambres pour cet étage." : "Nombre maximal de personnes présentes."}
              />
            </div>
          </ActionForm>
        </div>
      </section>
    </>
  );
}
