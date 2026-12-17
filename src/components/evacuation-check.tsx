import { formatMeters, widthForUnits, type FloorCheck } from "@/lib/evacuation";

function Mark({ ok }: { ok: boolean | null }) {
  if (ok === null) return <span className="text-stone-400">–</span>;
  return ok ? (
    <span className="font-semibold text-emerald-700" aria-label="conforme">✓</span>
  ) : (
    <span className="font-semibold text-red-700" aria-label="à revoir">⚠</span>
  );
}

/** Tableau de vérification des dégagements d'un niveau. */
export function EvacuationCheck({ check, compact = false }: { check: FloorCheck; compact?: boolean }) {
  const r = check.required;
  return (
    <div className={compact ? "text-xs" : "text-sm"}>
      <h3 className="mb-1 font-semibold text-stone-900">Dégagements</h3>
      <table className="w-full">
        <tbody className="[&_td]:py-0.5 [&_td]:pr-2 [&_td]:align-top">
          <tr>
            <td className="text-stone-500">Effectif théorique</td>
            <td>{check.effectif !== null ? `${check.effectif} pers.` : "à déterminer"}</td>
            <td />
          </tr>
          <tr>
            <td className="text-stone-500">Issues</td>
            <td>
              {check.exits.length}
              {r && ` (${r.exits} exigée${r.exits > 1 ? "s" : ""})`}
            </td>
            <td><Mark ok={check.exitsOk} /></td>
          </tr>
          <tr>
            <td className="text-stone-500">Unités de passage</td>
            <td>
              {check.totalUnits} UP
              {r && ` (${r.totalUnits} exigée${r.totalUnits > 1 ? "s" : ""})`}
              <span className="block text-stone-500">
                {check.exits.map((e) => `${e.name} : ${e.widthCm ? `${formatMeters(e.widthCm)}, ${e.units} UP` : "largeur non renseignée"}`).join(" · ")}
              </span>
            </td>
            <td><Mark ok={check.unitsOk} /></td>
          </tr>
          <tr>
            <td className="text-stone-500">Couloir</td>
            <td>
              {formatMeters(check.corridorWidthCm)}, {check.corridorUnits} UP
              {r && ` (minimum ${formatMeters(widthForUnits(r.corridorUnits))})`}
            </td>
            <td><Mark ok={check.corridorOk} /></td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
