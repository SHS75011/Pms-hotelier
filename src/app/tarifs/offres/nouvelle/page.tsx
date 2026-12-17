import { createRatePlan } from "@/app/actions/rates";
import { PageHeader } from "@/components/ui";
import { prisma } from "@/lib/db";
import { RatePlanForm } from "../form";

export const metadata = { title: "Nouvelle offre" };

export default async function NewRatePlanPage() {
  const policies = await prisma.cancellationPolicy.findMany({ orderBy: { id: "asc" } });
  return (
    <>
      <PageHeader title="Nouvelle offre" back={{ href: "/tarifs/conditions", label: "Offres et annulation" }} />
      <RatePlanForm action={createRatePlan} policies={policies} />
    </>
  );
}
