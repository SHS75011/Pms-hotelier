import { z } from "zod";
import { parseEuros, parseList } from "@/lib/format";

export type FormState = { error?: string; message?: string };

// Petits convertisseurs pour lire les champs des formulaires.
export const text = (max = 200) => z.string().trim().max(max, `Texte trop long (${max} caractères maximum)`);
export const requiredText = (label: string, max = 200) =>
  text(max).min(1, `Le champ « ${label} » est obligatoire`);
export const int = (label: string, min = 0, max = 100000) =>
  z.coerce
    .number({ invalid_type_error: `« ${label} » doit être un nombre` })
    .int(`« ${label} » doit être un nombre entier`)
    .min(min, `« ${label} » doit être au moins ${min}`)
    .max(max, `« ${label} » doit être au plus ${max}`);
export const money = (label: string) =>
  z.string().transform((v, ctx) => {
    const cents = parseEuros(v);
    if (cents === null) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: `« ${label} » doit être un montant en euros` });
      return z.NEVER;
    }
    return cents;
  });
export const checkbox = z.preprocess((v) => v === "on" || v === "true", z.boolean());
export const list = z.string().transform((v) => parseList(v));
export const date = (label: string) =>
  z.string().regex(/^\d{4}-\d{2}-\d{2}$/, `« ${label} » doit être une date`).transform((v) => new Date(`${v}T00:00:00Z`));

/** Lit un formulaire avec un schéma zod ; renvoie la première erreur lisible. */
export function parseForm<T extends z.ZodTypeAny>(
  schema: T,
  formData: FormData,
): { ok: true; data: z.infer<T> } | { ok: false; error: string } {
  const raw: Record<string, FormDataEntryValue> = {};
  for (const [k, v] of formData.entries()) if (!k.startsWith("$ACTION")) raw[k] = v;
  const result = schema.safeParse(raw);
  if (!result.success) return { ok: false, error: result.error.issues[0]?.message ?? "Formulaire invalide" };
  return { ok: true, data: result.data };
}

/** Message lisible pour les erreurs Prisma les plus courantes. */
export function dbError(e: unknown, fallback: string): FormState {
  const code = (e as { code?: string })?.code;
  if (code === "P2002") return { error: "Cette valeur existe déjà (code ou numéro en double)." };
  if (code === "P2003") return { error: "Impossible : cet élément est encore utilisé ailleurs." };
  console.error(e);
  return { error: fallback };
}
