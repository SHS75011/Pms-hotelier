"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { PlanRow, SpaceKind, Wing } from "@prisma/client";
import { prisma } from "@/lib/db";
import { checkbox, dbError, int, parseForm, requiredText, text, type FormState } from "./helpers";

const schema = z.object({
  floor: int("Étage", -10, 200),
  name: requiredText("Nom"),
  kind: z.nativeEnum(SpaceKind, { message: "Catégorie invalide" }),
  planWing: z.nativeEnum(Wing, { message: "Aile invalide" }),
  planRow: z.nativeEnum(PlanRow, { message: "Position invalide" }),
  planOrder: int("Ordre sur le plan", 0, 10000),
  planWidthCm: int("Longueur sur le plan", 0, 10000),
  planDepthCm: z.union([z.literal("").transform(() => null), int("Profondeur", 50, 2000)]),
  isExit: checkbox,
  passageWidthCm: z.union([z.literal("").transform(() => null), int("Largeur de passage", 1, 2000)]),
  notes: text(2000),
});

export async function createSpace(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(schema, formData);
  if (!parsed.ok) return { error: parsed.error };
  try {
    await prisma.space.create({ data: parsed.data });
  } catch (e) {
    return dbError(e, "Impossible de créer l'espace.");
  }
  revalidatePath("/", "layout");
  redirect(`/plans?etage=${parsed.data.floor}`);
}

export async function updateSpace(id: number, _: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(schema, formData);
  if (!parsed.ok) return { error: parsed.error };
  try {
    await prisma.space.update({ where: { id }, data: parsed.data });
  } catch (e) {
    return dbError(e, "Impossible de modifier l'espace.");
  }
  revalidatePath("/", "layout");
  redirect(`/plans?etage=${parsed.data.floor}`);
}

export async function deleteSpace(id: number): Promise<FormState> {
  let floor = 1;
  try {
    floor = (await prisma.space.delete({ where: { id } })).floor;
  } catch (e) {
    return dbError(e, "Impossible de supprimer l'espace.");
  }
  revalidatePath("/", "layout");
  redirect(`/plans?etage=${floor}`);
}
