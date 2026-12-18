import type { CancellationPolicy, RatePlan } from "@prisma/client";
import { ActionForm, type FormState } from "@/components/action-form";
import { CheckboxField, FormSection, SelectField, TextArea, TextField } from "@/components/fields";

export function RatePlanForm({
  action,
  ratePlan,
  policies,
}: {
  action: (s: FormState, f: FormData) => Promise<FormState>;
  ratePlan?: RatePlan;
  policies: CancellationPolicy[];
}) {
  return (
    <ActionForm action={action} className="max-w-3xl">
      <FormSection title="Offre">
        <TextField label="Code" name="code" defaultValue={ratePlan?.code} required hint="Ex. NRF, FLEX-BB." />
        <TextField label="Nom" name="name" defaultValue={ratePlan?.name} required />
        <TextArea label="Description" name="description" defaultValue={ratePlan?.description} className="sm:col-span-2" />
      </FormSection>
      <FormSection title="Prix et règles">
        <TextField
          label="Remise ou supplément"
          name="adjustmentPct"
          type="number"
          suffix="%"
          defaultValue={ratePlan?.adjustmentPct ?? 0}
          hint="Négatif pour une remise (ex. -10), positif pour un supplément."
        />
        <TextField label="Séjour minimum" name="minStay" type="number" min={1} suffix="nuits" defaultValue={ratePlan?.minStay ?? 1} />
        <SelectField
          label="Conditions d'annulation"
          name="cancellationPolicyId"
          defaultValue={ratePlan ? String(ratePlan.cancellationPolicyId) : undefined}
          options={policies.map((p) => ({ value: String(p.id), label: p.name }))}
          className="sm:col-span-2"
        />
        <CheckboxField
          label="Petit-déjeuner inclus"
          name="breakfastIncluded"
          defaultChecked={ratePlan?.breakfastIncluded}
          hint="Ajoute le prix du petit-déjeuner de la fiche hôtel pour chaque occupant."
        />
        <CheckboxField label="Offre active" name="active" defaultChecked={ratePlan?.active ?? true} hint="Une offre inactive n'est plus proposée." />
      </FormSection>
    </ActionForm>
  );
}
