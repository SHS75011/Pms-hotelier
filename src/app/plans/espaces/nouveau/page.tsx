import { createSpace } from "@/app/actions/spaces";
import { PageHeader } from "@/components/ui";
import { SpaceForm } from "../form";

export const metadata = { title: "Nouvel espace" };

export default async function NewSpacePage({ searchParams }: { searchParams: Promise<{ etage?: string }> }) {
  const etage = Number((await searchParams).etage);
  return (
    <>
      <PageHeader title="Nouvel espace" back={{ href: "/plans/espaces", label: "Espaces et locaux" }} />
      <SpaceForm action={createSpace} defaultFloor={Number.isInteger(etage) ? etage : undefined} />
    </>
  );
}
