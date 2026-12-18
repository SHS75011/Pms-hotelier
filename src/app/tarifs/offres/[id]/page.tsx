import { notFound } from "next/navigation";
import { deleteRatePlan, updateRatePlan } from "@/app/actions/rates";
import { DeleteButton } from "@/components/action-form";
import { PageHeader } from "@/components/ui";
import { prisma } from "@/lib/db";
import { RatePlanForm } from "../form";

export default async function EditRatePlanPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const ratePlan = Number.isInteger(id) ? await prisma.ratePlan.findUnique({ where: { id } }) : null;
  if (!ratePlan) notFound();
  const policies = await prisma.cancellationPolicy.findMany({ orderBy: { id: "asc" } });
  return (
    <>
      <PageHeader title={ratePlan.name} back={{ href: "/tarifs/conditions", label: "Offres et annulation" }} />
      <RatePlanForm action={updateRatePlan.bind(null, ratePlan.id)} ratePlan={ratePlan} policies={policies} />
      <div className="mt-8 max-w-3xl border-t border-stone-200 pt-6">
        <DeleteButton
          action={deleteRatePlan.bind(null, ratePlan.id)}
          label="Supprimer cette offre"
          confirmText={`Supprimer l'offre « ${ratePlan.name} » ?`}
        />
      </div>
    </>
  );
}
