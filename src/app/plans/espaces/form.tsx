import type { Space } from "@prisma/client";
import { ActionForm, type FormState } from "@/components/action-form";
import { CheckboxField, FormSection, SelectField, TextArea, TextField } from "@/components/fields";
import { planSideLabels, spaceKindLabels } from "@/lib/plan";

export function SpaceForm({
  action,
  space,
  defaultFloor,
}: {
  action: (s: FormState, f: FormData) => Promise<FormState>;
  space?: Space;
  defaultFloor?: number;
}) {
  return (
    <ActionForm action={action} className="max-w-3xl">
      <FormSection title="Espace">
        <TextField label="Nom" name="name" defaultValue={space?.name} required />
        <TextField
          label="Étage"
          name="floor"
          type="number"
          defaultValue={space?.floor ?? defaultFloor ?? 0}
          required
          hint="0 = rez-de-chaussée, -1 = sous-sol."
        />
        <SelectField
          label="Catégorie"
          name="kind"
          defaultValue={space?.kind ?? "RANGEMENT"}
          options={Object.entries(spaceKindLabels).map(([value, label]) => ({ value, label }))}
        />
        <CheckboxField
          label="Issue d'évacuation"
          name="isExit"
          defaultChecked={space?.isExit}
          hint="Escalier protégé ou porte donnant sur l'extérieur."
        />
        <TextField
          label="Largeur de passage (issue)"
          name="passageWidthCm"
          type="number"
          min={1}
          suffix="cm"
          defaultValue={space?.passageWidthCm}
          hint="Pour une issue : 90 cm = 1 UP, 140 cm = 2 UP."
        />
        <TextArea label="Notes" name="notes" defaultValue={space?.notes} className="sm:col-span-2" />
      </FormSection>
      <FormSection title="Position sur le plan">
        <SelectField
          label="Emplacement"
          name="planSide"
          defaultValue={space?.planSide ?? "TOP"}
          options={Object.entries(planSideLabels).map(([value, label]) => ({ value, label }))}
        />
        <TextField
          label="Ordre"
          name="planOrder"
          type="number"
          min={0}
          defaultValue={space?.planOrder ?? 0}
          hint="De gauche à droite (ou de haut en bas aux extrémités). Les chambres sont à 10, 20, 30…"
        />
        <TextField
          label="Largeur sur le plan"
          name="planWidth"
          type="number"
          min={1}
          defaultValue={space?.planWidth ?? 20}
          hint="Comparable à une surface : une chambre de 20 m² vaut 20."
        />
      </FormSection>
    </ActionForm>
  );
}
