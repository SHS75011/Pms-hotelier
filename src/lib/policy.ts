import type { CancellationPolicy } from "@prisma/client";
import { formatHours } from "@/lib/format";

/** Résumé en une phrase des conditions d'annulation. */
export function policySummary(p: CancellationPolicy): string {
  const parts: string[] = [];
  if (p.penaltyType === "FULL_STAY" && p.freeUntilHours === 0) {
    parts.push("Non remboursable");
  } else {
    parts.push(`Annulation gratuite jusqu'à ${formatHours(p.freeUntilHours)}`);
    const penalty =
      p.penaltyType === "FIRST_NIGHT"
        ? "puis 1re nuit facturée"
        : p.penaltyType === "PERCENT"
          ? `puis ${p.penaltyPercent} % du séjour retenus`
          : p.penaltyType === "FULL_STAY"
            ? "puis totalité du séjour due"
            : "sans pénalité ensuite";
    parts.push(penalty);
  }
  if (p.depositPercent > 0) parts.push(`acompte de ${p.depositPercent} %`);
  return parts.join(", ");
}
