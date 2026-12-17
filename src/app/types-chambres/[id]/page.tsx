import { notFound } from "next/navigation";
import { deleteRoomType, updateRoomType } from "@/app/actions/room-types";
import { DeleteButton } from "@/components/action-form";
import { PageHeader } from "@/components/ui";
import { prisma } from "@/lib/db";
import { RoomTypeForm } from "../form";

export default async function EditRoomTypePage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const roomType = Number.isInteger(id) ? await prisma.roomType.findUnique({ where: { id } }) : null;
  if (!roomType) notFound();
  return (
    <>
      <PageHeader
        title={roomType.name}
        description="Modifier ce type de chambre."
        back={{ href: "/types-chambres", label: "Types de chambres" }}
      />
      <RoomTypeForm action={updateRoomType.bind(null, roomType.id)} roomType={roomType} />
      <div className="mt-8 max-w-3xl border-t border-stone-200 pt-6">
        <DeleteButton
          action={deleteRoomType.bind(null, roomType.id)}
          label="Supprimer ce type"
          confirmText={`Supprimer définitivement le type « ${roomType.name} » ?`}
        />
      </div>
    </>
  );
}
