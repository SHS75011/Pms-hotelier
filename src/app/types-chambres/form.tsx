import type { RoomType } from "@prisma/client";
import { ActionForm, type FormState } from "@/components/action-form";
import { FormSection, SelectField, TextArea, TextField } from "@/components/fields";
import { bedTypeLabels, centsToInput } from "@/lib/format";

export function RoomTypeForm({
  action,
  roomType,
}: {
  action: (s: FormState, f: FormData) => Promise<FormState>;
  roomType?: RoomType;
}) {
  const t = roomType;
  return (
    <ActionForm action={action} className="max-w-3xl">
      <FormSection title="Description">
        <TextField label="Code" name="code" defaultValue={t?.code} required hint="Court et unique, ex. DLX." />
        <TextField label="Nom" name="name" defaultValue={t?.name} required />
        <TextArea label="Description" name="description" defaultValue={t?.description} className="sm:col-span-2" />
        <SelectField
          label="Literie"
          name="bedType"
          defaultValue={t?.bedType ?? "DOUBLE"}
          options={Object.entries(bedTypeLabels).map(([value, label]) => ({ value, label }))}
        />
        <TextField label="Surface" name="sizeM2" type="number" min={1} suffix="m²" defaultValue={t?.sizeM2} />
        <TextField label="Ordre d'affichage" name="sortOrder" type="number" min={0} defaultValue={t?.sortOrder ?? 0} />
      </FormSection>

      <FormSection title="Capacité">
        <TextField label="Personnes incluses dans le prix" name="baseOccupancy" type="number" min={1} defaultValue={t?.baseOccupancy ?? 2} required />
        <TextField label="Adultes maximum" name="maxAdults" type="number" min={1} defaultValue={t?.maxAdults ?? 2} required />
        <TextField label="Enfants maximum" name="maxChildren" type="number" min={0} defaultValue={t?.maxChildren ?? 0} required />
      </FormSection>

      <FormSection title="Prix">
        <TextField
          label="Tarif de base par nuit"
          name="basePriceCents"
          inputMode="decimal"
          suffix="€"
          defaultValue={t ? centsToInput(t.basePriceCents) : ""}
          required
          hint="Appliqué quand aucune saison ne couvre la date."
        />
        <TextField
          label="Supplément par personne en plus"
          name="extraPersonCents"
          inputMode="decimal"
          suffix="€"
          defaultValue={t ? centsToInput(t.extraPersonCents) : "0"}
          hint="Par nuit, au-delà des personnes incluses."
        />
      </FormSection>

      <FormSection title="Équipements">
        <TextArea
          label="Équipements"
          name="amenities"
          rows={4}
          defaultValue={t?.amenities.join("\n")}
          hint="Un équipement par ligne (ou séparés par des virgules)."
          className="sm:col-span-2"
        />
      </FormSection>
    </ActionForm>
  );
}
