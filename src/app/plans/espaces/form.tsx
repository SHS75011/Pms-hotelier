import type { Space } from "@prisma/client";
import { ActionForm, type FormState } from "@/components/action-form";
import { CheckboxField, FormSection, SelectField, TextArea, TextField } from "@/components/fields";
import { rowLabels, spaceKindLabels, wingLabels } from "@/lib/plan";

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
          label="Aile du bâtiment"
          name="planWing"
          defaultValue={space?.planWing ?? "NORD"}
          options={Object.entries(wingLabels)
            .filter(([value]) => value !== "SUD")
            .map(([value, label]) => ({ value, label }))}
        />
        <SelectField
          label="Côté"
          name="planRow"
          defaultValue={space?.planRow ?? "FACADE"}
          options={Object.entries(rowLabels).map(([value, label]) => ({ value, label }))}
        />
        <TextField
          label="Ordre"
          name="planOrder"
          type="number"
          min={0}
          defaultValue={space?.planOrder ?? 0}
          hint="Le long du couloir, de l'aile ouest vers l'aile est. Les chambres sont à 10, 20, 30…"
        />
        <TextField
          label="Longueur le long du couloir"
          name="planWidthCm"
          type="number"
          min={0}
          suffix="cm"
          defaultValue={space?.planWidthCm ?? 200}
        />
        <TextField
          label="Profondeur (côté cour)"
          name="planDepthCm"
          type="number"
          min={50}
          suffix="cm"
          defaultValue={space?.planDepthCm}
          hint="Seulement pour un espace en saillie dans la cour."
        />
      </FormSection>
    </ActionForm>
  );
}
