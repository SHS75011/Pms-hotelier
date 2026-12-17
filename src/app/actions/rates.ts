"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { PenaltyType } from "@prisma/client";
import { prisma } from "@/lib/db";
import { parseEuros } from "@/lib/format";
import { checkbox, date, dbError, int, parseForm, requiredText, text, type FormState } from "./helpers";

// ---------- Saisons ----------

const seasonSchema = z
  .object({
    name: requiredText("Nom"),
    startDate: date("Première nuit"),
    endDate: date("Dernière nuit"),
    color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Couleur invalide"),
    priority: int("Priorité", 0, 100),
    minStay: int("Séjour minimum", 1, 60),
    weekendSupplementPct: int("Supplément week-end", 0, 200),
  })
  .refine((v) => v.endDate >= v.startDate, { message: "La dernière nuit doit être après la première." });

/** Lit les champs « price_<idType> » ; un champ vide = tarif de base du type. */
function readSeasonPrices(formData: FormData): { prices: { roomTypeId: number; priceCents: number }[]; error?: string } {
  const prices: { roomTypeId: number; priceCents: number }[] = [];
  for (const [key, value] of formData.entries()) {
    const m = /^price_(\d+)$/.exec(key);
    if (!m || typeof value !== "string" || value.trim() === "") continue;
    const cents = parseEuros(value);
    if (cents === null) return { prices, error: "Un des prix saisis n'est pas un montant valide." };
    prices.push({ roomTypeId: Number(m[1]), priceCents: cents });
  }
  return { prices };
}

export async function createSeason(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(seasonSchema, formData);
  if (!parsed.ok) return { error: parsed.error };
  const data = parsed.data;
  const { prices, error: priceError } = readSeasonPrices(formData);
  if (priceError) return { error: priceError };
  try {
    await prisma.season.create({ data: { ...data, rates: { create: prices } } });
  } catch (e) {
    return dbError(e, "Impossible de créer la saison.");
  }
  revalidatePath("/", "layout");
  redirect("/tarifs");
}

export async function updateSeason(id: number, _: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(seasonSchema, formData);
  if (!parsed.ok) return { error: parsed.error };
  const data = parsed.data;
  const { prices, error: priceError } = readSeasonPrices(formData);
  if (priceError) return { error: priceError };
  try {
    await prisma.$transaction([
      prisma.season.update({ where: { id }, data }),
      prisma.seasonRate.deleteMany({ where: { seasonId: id } }),
      prisma.seasonRate.createMany({ data: prices.map((p) => ({ ...p, seasonId: id })) }),
    ]);
  } catch (e) {
    return dbError(e, "Impossible de modifier la saison.");
  }
  revalidatePath("/", "layout");
  redirect("/tarifs");
}

export async function deleteSeason(id: number): Promise<FormState> {
  try {
    await prisma.season.delete({ where: { id } });
  } catch (e) {
    return dbError(e, "Impossible de supprimer la saison.");
  }
  revalidatePath("/", "layout");
  redirect("/tarifs");
}

// ---------- Conditions d'annulation ----------

const policySchema = z.object({
  name: requiredText("Nom"),
  description: text(2000),
  freeUntilHours: int("Délai d'annulation gratuite", 0, 24 * 365),
  penaltyType: z.nativeEnum(PenaltyType, { message: "Pénalité invalide" }),
  penaltyPercent: int("Pourcentage retenu", 0, 100),
  depositPercent: int("Acompte", 0, 100),
});

export async function createPolicy(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(policySchema, formData);
  if (!parsed.ok) return { error: parsed.error };
  const data = parsed.data;
  try {
    await prisma.cancellationPolicy.create({ data });
  } catch (e) {
    return dbError(e, "Impossible de créer la condition d'annulation.");
  }
  revalidatePath("/", "layout");
  redirect("/tarifs/conditions");
}

export async function updatePolicy(id: number, _: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(policySchema, formData);
  if (!parsed.ok) return { error: parsed.error };
  const data = parsed.data;
  try {
    await prisma.cancellationPolicy.update({ where: { id }, data });
  } catch (e) {
    return dbError(e, "Impossible de modifier la condition d'annulation.");
  }
  revalidatePath("/", "layout");
  redirect("/tarifs/conditions");
}

export async function deletePolicy(id: number): Promise<FormState> {
  const used = await prisma.ratePlan.count({ where: { cancellationPolicyId: id } });
  if (used > 0) return { error: `Impossible : ${used} offre(s) utilisent encore ces conditions.` };
  try {
    await prisma.cancellationPolicy.delete({ where: { id } });
  } catch (e) {
    return dbError(e, "Impossible de supprimer la condition d'annulation.");
  }
  revalidatePath("/", "layout");
  redirect("/tarifs/conditions");
}

// ---------- Offres (plans tarifaires) ----------

const ratePlanSchema = z.object({
  code: requiredText("Code", 20).transform((v) => v.toUpperCase()),
  name: requiredText("Nom"),
  description: text(2000),
  adjustmentPct: int("Ajustement", -100, 200),
  breakfastIncluded: checkbox,
  minStay: int("Séjour minimum", 1, 60),
  active: checkbox,
  cancellationPolicyId: int("Conditions d'annulation", 1, Number.MAX_SAFE_INTEGER),
});

export async function createRatePlan(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(ratePlanSchema, formData);
  if (!parsed.ok) return { error: parsed.error };
  const data = parsed.data;
  try {
    await prisma.ratePlan.create({ data });
  } catch (e) {
    return dbError(e, "Impossible de créer l'offre.");
  }
  revalidatePath("/", "layout");
  redirect("/tarifs/conditions");
}

export async function updateRatePlan(id: number, _: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(ratePlanSchema, formData);
  if (!parsed.ok) return { error: parsed.error };
  const data = parsed.data;
  try {
    await prisma.ratePlan.update({ where: { id }, data });
  } catch (e) {
    return dbError(e, "Impossible de modifier l'offre.");
  }
  revalidatePath("/", "layout");
  redirect("/tarifs/conditions");
}

export async function deleteRatePlan(id: number): Promise<FormState> {
  try {
    await prisma.ratePlan.delete({ where: { id } });
  } catch (e) {
    return dbError(e, "Impossible de supprimer l'offre.");
  }
  revalidatePath("/", "layout");
  redirect("/tarifs/conditions");
}
