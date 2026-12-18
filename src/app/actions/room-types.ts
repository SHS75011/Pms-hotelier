"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { BedType } from "@prisma/client";
import { prisma } from "@/lib/db";
import { dbError, int, list, money, parseForm, requiredText, text, type FormState } from "./helpers";

const schema = z
  .object({
    code: requiredText("Code", 10).transform((v) => v.toUpperCase()),
    name: requiredText("Nom"),
    description: text(2000),
    bedType: z.nativeEnum(BedType, { message: "Type de lit invalide" }),
    sizeM2: z.union([z.literal("").transform(() => null), int("Surface", 1, 1000)]),
    baseOccupancy: int("Personnes incluses", 1, 20),
    maxAdults: int("Adultes maximum", 1, 20),
    maxChildren: int("Enfants maximum", 0, 20),
    basePriceCents: money("Tarif de base"),
    extraPersonCents: money("Supplément par personne"),
    amenities: list,
    sortOrder: int("Ordre d'affichage", 0, 1000),
  })
  .refine((v) => v.baseOccupancy <= v.maxAdults + v.maxChildren, {
    message: "Les personnes incluses dépassent la capacité maximale.",
  });

export async function createRoomType(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(schema, formData);
  if (!parsed.ok) return { error: parsed.error };
  const data = parsed.data;
  try {
    await prisma.roomType.create({ data });
  } catch (e) {
    return dbError(e, "Impossible de créer le type de chambre.");
  }
  revalidatePath("/", "layout");
  redirect("/types-chambres");
}

export async function updateRoomType(id: number, _: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(schema, formData);
  if (!parsed.ok) return { error: parsed.error };
  const data = parsed.data;
  try {
    await prisma.roomType.update({ where: { id }, data });
  } catch (e) {
    return dbError(e, "Impossible de modifier le type de chambre.");
  }
  revalidatePath("/", "layout");
  redirect("/types-chambres");
}

export async function deleteRoomType(id: number): Promise<FormState> {
  const rooms = await prisma.room.count({ where: { roomTypeId: id } });
  if (rooms > 0) {
    return { error: `Impossible : ${rooms} chambre(s) utilisent encore ce type. Changez-les de type d'abord.` };
  }
  try {
    await prisma.roomType.delete({ where: { id } });
  } catch (e) {
    return dbError(e, "Impossible de supprimer le type de chambre.");
  }
  revalidatePath("/", "layout");
  redirect("/types-chambres");
}
