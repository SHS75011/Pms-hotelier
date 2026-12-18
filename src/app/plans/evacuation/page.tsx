import type { Metadata } from "next";
import Link from "next/link";
import { FloorPlanSvg, planWarnings } from "@/components/floor-plan";
import { PrintButton } from "@/components/print-button";
import { EmptyState, PageHeader } from "@/components/ui";
import { prisma } from "@/lib/db";
import { EvacuationCheck } from "@/components/evacuation-check";
import { floorName, streetOf } from "@/lib/plan";
import { loadFloor, loadFloors, parseFloor } from "@/lib/plan-data";

export const metadata: Metadata = { title: "Plans d'évacuation" };

const GREEN = "#15803d";

async function EvacuationSheet({
  floor,
  hotel,
}: {
  floor: number;
  hotel: {
    name: string;
    address: string;
    postalCode: string;
    city: string;
  } | null;
}) {
  const { rooms, spaces, roomTypes, corridorWidthCm, check } =
    await loadFloor(floor);
  const exits = spaces.filter((s) => s.isExit);
  return (
    <article className="evac-sheet card space-y-4 print:space-y-2 print:p-0 print:break-after-page print:last:break-after-auto print:border-0 print:shadow-none">
      <header
        className="flex flex-wrap items-end justify-between gap-2 border-b-4 pb-3"
        style={{ borderColor: GREEN }}
      >
        <div>
          <p
            className="text-xs font-semibold uppercase tracking-widest"
            style={{ color: GREEN }}
          >
            Plan d&apos;évacuation
          </p>
          <h2 className="text-2xl font-semibold text-stone-900">
            {floorName(floor)}
          </h2>
        </div>
        {hotel && (
          <p className="text-sm text-stone-600 sm:text-right">
            <span className="font-medium text-stone-900">{hotel.name}</span>
            <br />
            {hotel.address}, {hotel.postalCode} {hotel.city}
          </p>
        )}
      </header>

      <p className="text-xs text-stone-500 md:hidden print:hidden">
        Faites glisser le plan pour le voir en entier.
      </p>
      <div className="space-y-4 print:flex print:items-start print:gap-4 print:space-y-0">
        <div className="overflow-x-auto print:w-[64%] print:shrink-0 print:overflow-visible">
          <div className="min-w-[680px] print:min-w-0">
            <FloorPlanSvg
              rooms={rooms}
              spaces={spaces}
              roomTypeIds={roomTypes.map((t) => t.id)}
              corridorWidthCm={corridorWidthCm}
              streetName={hotel ? streetOf(hotel.address) : undefined}
              mode="evacuation"
              title={`Plan d'évacuation, ${floorName(floor)}`}
            />
          </div>
        </div>

        <div className="grid gap-4 text-sm md:grid-cols-3 print:flex-1 print:grid-cols-1 print:gap-2 print:text-[10px]">
          <div>
            <h3 className="mb-1 font-semibold text-stone-900">Légende</h3>
            <ul className="space-y-1 text-stone-700">
              <li className="flex items-center gap-2">
                <svg width="28" height="12" aria-hidden>
                  <path
                    d="M2 6 H24 M16 1 L24 6 L16 11"
                    stroke={GREEN}
                    strokeWidth="3"
                    fill="none"
                  />
                </svg>
                Sens d&apos;évacuation
              </li>
              <li className="flex items-center gap-2">
                <span
                  className="inline-block h-3 w-6 rounded-sm"
                  style={{
                    background: "#dcfce7",
                    border: `2px solid ${GREEN}`,
                  }}
                />
                Issues :{" "}
                {exits
                  .map((e) => e.name)
                  .sort((a, b) => a.localeCompare(b, "fr"))
                  .join(", ") || "aucune renseignée"}
              </li>
              <li>Ascenseurs : ne pas les utiliser en cas d&apos;incendie</li>
              <li>
                Dans chaque chambre : SdB = salle de bain (côté fenêtre), lit
                contre le mur du fond
              </li>
            </ul>
          </div>
          <EvacuationCheck check={check} compact />
          <div>
            <h3 className="mb-1 font-semibold text-stone-900">
              En cas d&apos;incendie
            </h3>
            <ol className="list-decimal space-y-0.5 pl-5 text-stone-700">
              <li>Gardez votre calme et prévenez la réception.</li>
              <li>Quittez la chambre en fermant la porte derrière vous.</li>
              <li>
                Suivez les flèches vertes jusqu&apos;à l&apos;escalier ou la
                sortie la plus proche.
              </li>
              <li>N&apos;utilisez jamais l&apos;ascenseur.</li>
              <li>
                En présence de fumée, baissez-vous et couvrez-vous le nez et la
                bouche.
              </li>
              <li>
                Rejoignez le point de rassemblement indiqué par le personnel.
              </li>
            </ol>
            <p className="mt-1 text-xs text-stone-500" lang="en">
              In case of fire: stay calm, alert the reception, close your door,
              follow the green arrows, never use the lift.
            </p>
          </div>
        </div>
      </div>
      {planWarnings(rooms, spaces, corridorWidthCm)
        .filter((w) => w.startsWith("Cul-de-sac"))
        .map((w) => (
          <p key={w} className="rounded-md bg-amber-50 px-3 py-1.5 text-xs text-amber-900 print:py-1">
            ⚠ {w}
          </p>
        ))}
      <p className="border-t border-stone-200 pt-2 text-xs text-stone-500">
        Schéma indicatif généré par le PMS. Il ne remplace pas le plan
        d&apos;évacuation réglementaire, qui doit être établi et validé par un
        professionnel de la sécurité incendie (emplacement des extincteurs,
        alarmes, point de rassemblement…).
      </p>
    </article>
  );
}

export default async function EvacuationPage({
  searchParams,
}: {
  searchParams: Promise<{ etage?: string }>;
}) {
  const etage = (await searchParams).etage;
  const [floors, hotel] = await Promise.all([
    loadFloors(),
    prisma.hotel.findFirst(),
  ]);
  if (floors.length === 0) {
    return (
      <>
        <PageHeader title="Plans d'évacuation" />
        <EmptyState>Aucun étage pour l&apos;instant.</EmptyState>
      </>
    );
  }
  const all = etage === "tous";
  const floor = parseFloor(etage, floors, floors.includes(1) ? 1 : floors[0]);
  const shown = all ? [...floors].reverse() : [floor];

  return (
    <>
      <div className="print:hidden">
        <PageHeader
          title="Plans d'évacuation"
          description="Version à imprimer, avec le sens d'évacuation vers les issues."
          back={{
            href: `/plans?etage=${all ? 1 : floor}`,
            label: "Plans des étages",
          }}
          actions={
            <PrintButton
              label={all ? "Imprimer tous les étages" : "Imprimer cet étage"}
            />
          }
        />
        <nav
          className="mb-4 flex gap-2 overflow-x-auto pb-1"
          aria-label="Choix de l'étage"
        >
          {[...floors].reverse().map((f) => (
            <Link
              key={f}
              href={`/plans/evacuation?etage=${f}`}
              aria-current={!all && f === floor ? "page" : undefined}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium ring-1 ${
                !all && f === floor
                  ? "bg-teal-700 text-white ring-teal-700"
                  : "bg-white text-stone-700 ring-stone-300"
              }`}
            >
              {f === 0 ? "RDC" : f < 0 ? `${f}` : f === 1 ? "1er" : `${f}e`}
            </Link>
          ))}
          <Link
            href="/plans/evacuation?etage=tous"
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium ring-1 ${
              all
                ? "bg-teal-700 text-white ring-teal-700"
                : "bg-white text-stone-700 ring-stone-300"
            }`}
          >
            Tous
          </Link>
        </nav>
      </div>
      <div className="space-y-6">
        {shown.map((f) => (
          <EvacuationSheet key={f} floor={f} hotel={hotel} />
        ))}
      </div>
    </>
  );
}
