"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { RoomView, Wing } from "@prisma/client";
import { prisma } from "@/lib/db";
import { checkbox, dbError, int, list, parseForm, requiredText, text, type FormState } from "./helpers";

const schema = z.object({
  number: requiredText("Numéro", 10),
  floor: int("Étage", -5, 200),
  roomTypeId: int("Type de chambre", 1, Number.MAX_SAFE_INTEGER),
  view: z.nativeEnum(RoomView, { message: "Vue invalide" }),
  planWing: z.nativeEnum(Wing, { message: "Aile invalide" }),
  planRow: z.enum(["FACADE", "COUR"], { message: "Côté invalide" }),
  planOrder: int("Ordre sur le plan", 0, 10000),
  sizeM2: z.union([z.literal("").transform(() => null), int("Surface", 1, 1000)]),
  accessible: checkbox,
  smoking: checkbox,
  connectingRoom: text(10).transform((v) => v || null),
  features: list,
  notes: text(2000),
  active: checkbox,
});

export async function createRoom(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(schema, formData);
  if (!parsed.ok) return { error: parsed.error };
  const data = parsed.data;
  try {
    await prisma.room.create({ data });
  } catch (e) {
    return dbError(e, "Impossible de créer la chambre.");
  }
  revalidatePath("/", "layout");
  redirect("/chambres");
}

export async function updateRoom(id: number, _: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(schema, formData);
  if (!parsed.ok) return { error: parsed.error };
  const data = parsed.data;
  try {
    await prisma.room.update({ where: { id }, data });
  } catch (e) {
    return dbError(e, "Impossible de modifier la chambre.");
  }
  revalidatePath("/", "layout");
  redirect("/chambres");
}

export async function deleteRoom(id: number): Promise<FormState> {
  try {
    await prisma.room.delete({ where: { id } });
  } catch (e) {
    return dbError(e, "Impossible de supprimer la chambre.");
  }
  revalidatePath("/", "layout");
  redirect("/chambres");
}
