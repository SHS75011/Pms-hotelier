import { notFound } from "next/navigation";
import { deletePolicy, updatePolicy } from "@/app/actions/rates";
import { DeleteButton } from "@/components/action-form";
import { PageHeader } from "@/components/ui";
import { prisma } from "@/lib/db";
import { PolicyForm } from "../form";

export default async function EditPolicyPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const policy = Number.isInteger(id) ? await prisma.cancellationPolicy.findUnique({ where: { id } }) : null;
  if (!policy) notFound();
  return (
    <>
      <PageHeader title={policy.name} back={{ href: "/tarifs/conditions", label: "Offres et annulation" }} />
      <PolicyForm action={updatePolicy.bind(null, policy.id)} policy={policy} />
      <div className="mt-8 max-w-3xl border-t border-stone-200 pt-6">
        <DeleteButton
          action={deletePolicy.bind(null, policy.id)}
          label="Supprimer ces conditions"
          confirmText={`Supprimer les conditions « ${policy.name} » ?`}
        />
      </div>
    </>
  );
}
