import { createRoomType } from "@/app/actions/room-types";
import { PageHeader } from "@/components/ui";
import { RoomTypeForm } from "../form";

export const metadata = { title: "Nouveau type de chambre" };

export default function NewRoomTypePage() {
  return (
    <>
      <PageHeader title="Nouveau type de chambre" back={{ href: "/types-chambres", label: "Types de chambres" }} />
      <RoomTypeForm action={createRoomType} />
    </>
  );
}
