import Link from "next/link";
import { createRoom } from "@/app/actions/rooms";
import { EmptyState, PageHeader } from "@/components/ui";
import { prisma } from "@/lib/db";
import { RoomForm } from "../form";

export const metadata = { title: "Nouvelle chambre" };

export default async function NewRoomPage() {
  const roomTypes = await prisma.roomType.findMany({ orderBy: { sortOrder: "asc" } });
  return (
    <>
      <PageHeader title="Nouvelle chambre" back={{ href: "/chambres", label: "Chambres" }} />
      {roomTypes.length === 0 ? (
        <EmptyState>
          Créez d&apos;abord un <Link href="/types-chambres/nouveau" className="text-teal-700 underline">type de chambre</Link>.
        </EmptyState>
      ) : (
        <RoomForm action={createRoom} roomTypes={roomTypes} />
      )}
    </>
  );
}
