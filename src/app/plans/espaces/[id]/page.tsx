import { notFound } from "next/navigation";
import { deleteSpace, updateSpace } from "@/app/actions/spaces";
import { DeleteButton } from "@/components/action-form";
import { PageHeader } from "@/components/ui";
import { prisma } from "@/lib/db";
import { floorName } from "@/lib/plan";
import { SpaceForm } from "../form";

export default async function EditSpacePage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const space = Number.isInteger(id) ? await prisma.space.findUnique({ where: { id } }) : null;
  if (!space) notFound();
  return (
    <>
      <PageHeader
        title={space.name}
        description={floorName(space.floor)}
        back={{ href: `/plans?etage=${space.floor}`, label: "Plan de l'étage" }}
      />
      <SpaceForm action={updateSpace.bind(null, space.id)} space={space} />
      <div className="mt-8 max-w-3xl border-t border-stone-200 pt-6">
        <DeleteButton
          action={deleteSpace.bind(null, space.id)}
          label="Supprimer cet espace"
          confirmText={`Supprimer « ${space.name} » du plan ?`}
        />
      </div>
    </>
  );
}
