"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { dbError, int, money, parseForm, requiredText, text, type FormState } from "./helpers";

const hotelSchema = z.object({
  name: requiredText("Nom de l'hôtel"),
  stars: int("Étoiles", 0, 5),
  description: text(2000),
  address: requiredText("Adresse"),
  postalCode: requiredText("Code postal", 20),
  city: requiredText("Ville"),
  country: requiredText("Pays"),
  phone: text(50),
  email: z.union([z.literal(""), z.string().trim().email("Adresse e-mail invalide")]),
  website: text(200),
  checkInTime: z.string().regex(/^\d{2}:\d{2}$/, "Heure d'arrivée invalide"),
  checkOutTime: z.string().regex(/^\d{2}:\d{2}$/, "Heure de départ invalide"),
  vatRate: z.coerce.number().min(0, "TVA invalide").max(100, "TVA invalide"),
  cityTaxCents: money("Taxe de séjour"),
  breakfastPriceCents: money("Prix du petit-déjeuner"),
});

export async function saveHotel(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(hotelSchema, formData);
  if (!parsed.ok) return { error: parsed.error };
  const data = parsed.data;
  try {
    const existing = await prisma.hotel.findFirst();
    if (existing) await prisma.hotel.update({ where: { id: existing.id }, data });
    else await prisma.hotel.create({ data });
  } catch (e) {
    return dbError(e, "Impossible d'enregistrer la fiche hôtel.");
  }
  revalidatePath("/", "layout");
  return { message: "Fiche hôtel enregistrée." };
}
