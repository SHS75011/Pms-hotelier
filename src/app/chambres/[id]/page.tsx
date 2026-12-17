import { notFound } from "next/navigation";
import { deleteRoom, updateRoom } from "@/app/actions/rooms";
import { DeleteButton } from "@/components/action-form";
import { PageHeader } from "@/components/ui";
import { prisma } from "@/lib/db";
import { RoomForm } from "../form";

export default async function EditRoomPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const room = Number.isInteger(id) ? await prisma.room.findUnique({ where: { id } }) : null;
  if (!room) notFound();
  const roomTypes = await prisma.roomType.findMany({ orderBy: { sortOrder: "asc" } });
  return (
    <>
      <PageHeader title={`Chambre ${room.number}`} back={{ href: "/chambres", label: "Chambres" }} />
      <RoomForm action={updateRoom.bind(null, room.id)} room={room} roomTypes={roomTypes} />
      <div className="mt-8 max-w-3xl border-t border-stone-200 pt-6">
        <DeleteButton
          action={deleteRoom.bind(null, room.id)}
          label="Supprimer cette chambre"
          confirmText={`Supprimer définitivement la chambre ${room.number} ?`}
        />
      </div>
    </>
  );
}
