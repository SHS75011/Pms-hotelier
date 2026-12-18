import { createSeason } from "@/app/actions/rates";
import { PageHeader } from "@/components/ui";
import { prisma } from "@/lib/db";
import { SeasonForm } from "../form";

export const metadata = { title: "Nouvelle saison" };

export default async function NewSeasonPage() {
  const roomTypes = await prisma.roomType.findMany({ orderBy: { sortOrder: "asc" } });
  return (
    <>
      <PageHeader title="Nouvelle saison" back={{ href: "/tarifs", label: "Tarifs et saisons" }} />
      <SeasonForm action={createSeason} roomTypes={roomTypes} />
    </>
  );
}
