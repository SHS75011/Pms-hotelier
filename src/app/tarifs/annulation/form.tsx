import type { CancellationPolicy } from "@prisma/client";
import { ActionForm, type FormState } from "@/components/action-form";
import { FormSection, SelectField, TextArea, TextField } from "@/components/fields";
import { penaltyLabels } from "@/lib/format";

export function PolicyForm({
  action,
  policy,
}: {
  action: (s: FormState, f: FormData) => Promise<FormState>;
  policy?: CancellationPolicy;
}) {
  return (
    <ActionForm action={action} className="max-w-3xl">
      <FormSection title="Conditions">
        <TextField label="Nom" name="name" defaultValue={policy?.name} required className="sm:col-span-2" />
        <TextArea
          label="Texte affiché au client"
          name="description"
          defaultValue={policy?.description}
          className="sm:col-span-2"
        />
        <TextField
          label="Annulation gratuite jusqu'à"
          name="freeUntilHours"
          type="number"
          min={0}
          suffix="heures"
          defaultValue={policy?.freeUntilHours ?? 48}
          hint="Avant l'arrivée. 0 = jamais gratuite. 7 jours = 168 h."
        />
        <SelectField
          label="Pénalité ensuite"
          name="penaltyType"
          defaultValue={policy?.penaltyType ?? "FIRST_NIGHT"}
          options={Object.entries(penaltyLabels).map(([value, label]) => ({ value, label }))}
        />
        <TextField
          label="Pourcentage retenu"
          name="penaltyPercent"
          type="number"
          min={0}
          max={100}
          suffix="%"
          defaultValue={policy?.penaltyPercent ?? 0}
          hint="Uniquement si la pénalité est un pourcentage du séjour."
        />
        <TextField
          label="Acompte à la réservation"
          name="depositPercent"
          type="number"
          min={0}
          max={100}
          suffix="%"
          defaultValue={policy?.depositPercent ?? 0}
        />
      </FormSection>
    </ActionForm>
  );
}
