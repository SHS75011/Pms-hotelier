import { notFound } from "next/navigation";
import { deleteSeason, updateSeason } from "@/app/actions/rates";
import { DeleteButton } from "@/components/action-form";
import { PageHeader } from "@/components/ui";
import { prisma } from "@/lib/db";
import { SeasonForm } from "../form";

export default async function EditSeasonPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const season = Number.isInteger(id)
    ? await prisma.season.findUnique({ where: { id }, include: { rates: true } })
    : null;
  if (!season) notFound();
  const roomTypes = await prisma.roomType.findMany({ orderBy: { sortOrder: "asc" } });
  return (
    <>
      <PageHeader title={season.name} back={{ href: "/tarifs", label: "Tarifs et saisons" }} />
      <SeasonForm action={updateSeason.bind(null, season.id)} season={season} roomTypes={roomTypes} />
      <div className="mt-8 max-w-3xl border-t border-stone-200 pt-6">
        <DeleteButton
          action={deleteSeason.bind(null, season.id)}
          label="Supprimer cette saison"
          confirmText={`Supprimer la saison « ${season.name} » et ses prix ?`}
        />
      </div>
    </>
  );
}
