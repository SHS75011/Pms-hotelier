"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { dbError, int, parseForm, type FormState } from "./helpers";

const schema = z.object({
  corridorWidthCm: int("Largeur du couloir", 50, 1000),
  publicCapacity: z.union([z.literal("").transform(() => null), int("Effectif", 0, 100000)]),
});

export async function saveFloor(level: number, _: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(schema, formData);
  if (!parsed.ok) return { error: parsed.error };
  try {
    await prisma.floor.upsert({ where: { level }, create: { level, ...parsed.data }, update: parsed.data });
  } catch (e) {
    return dbError(e, "Impossible d'enregistrer les réglages de l'étage.");
  }
  revalidatePath("/", "layout");
  return { message: "Réglages de l'étage enregistrés." };
}
