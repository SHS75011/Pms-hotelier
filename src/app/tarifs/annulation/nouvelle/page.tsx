import { createPolicy } from "@/app/actions/rates";
import { PageHeader } from "@/components/ui";
import { PolicyForm } from "../form";

export const metadata = { title: "Nouvelle condition d'annulation" };

export default function NewPolicyPage() {
  return (
    <>
      <PageHeader title="Nouvelle condition d'annulation" back={{ href: "/tarifs/conditions", label: "Offres et annulation" }} />
      <PolicyForm action={createPolicy} />
    </>
  );
}
