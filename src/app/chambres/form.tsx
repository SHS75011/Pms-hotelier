import type { Room, RoomType } from "@prisma/client";
import { ActionForm, type FormState } from "@/components/action-form";
import { CheckboxField, FormSection, SelectField, TextArea, TextField } from "@/components/fields";
import { viewLabels } from "@/lib/format";
import { planSideLabels } from "@/lib/plan";

export function RoomForm({
  action,
  room,
  roomTypes,
}: {
  action: (s: FormState, f: FormData) => Promise<FormState>;
  room?: Room;
  roomTypes: Pick<RoomType, "id" | "name" | "code">[];
}) {
  return (
    <ActionForm action={action} className="max-w-3xl">
      <FormSection title="Chambre">
        <TextField label="Numéro" name="number" defaultValue={room?.number} required />
        <TextField label="Étage" name="floor" type="number" defaultValue={room?.floor ?? 1} required />
        <SelectField
          label="Type de chambre"
          name="roomTypeId"
          defaultValue={room ? String(room.roomTypeId) : undefined}
          options={roomTypes.map((t) => ({ value: String(t.id), label: `${t.name} (${t.code})` }))}
        />
        <SelectField
          label="Vue"
          name="view"
          defaultValue={room?.view ?? "RUE"}
          options={Object.entries(viewLabels).map(([value, label]) => ({ value, label }))}
        />
        <TextField
          label="Surface"
          name="sizeM2"
          type="number"
          min={1}
          suffix="m²"
          defaultValue={room?.sizeM2}
          hint="Laisser vide pour reprendre la surface du type."
        />
        <TextField
          label="Chambre communicante"
          name="connectingRoom"
          defaultValue={room?.connectingRoom}
          hint="Numéro de la chambre reliée, si elle existe."
        />
      </FormSection>

      <FormSection title="Position sur le plan d'étage">
        <SelectField
          label="Emplacement"
          name="planSide"
          defaultValue={room?.planSide ?? "TOP"}
          options={Object.entries(planSideLabels).map(([value, label]) => ({ value, label }))}
        />
        <TextField
          label="Ordre"
          name="planOrder"
          type="number"
          min={0}
          defaultValue={room?.planOrder ?? 0}
          hint="De gauche à droite : 10, 20, 30…"
        />
      </FormSection>

      <fieldset className="card space-y-3">
        <h2 className="text-base font-semibold text-stone-900">Caractéristiques</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <CheckboxField label="En service" name="active" defaultChecked={room?.active ?? true} hint="Décocher si la chambre n'est pas vendable." />
          <CheckboxField label="Accessible PMR" name="accessible" defaultChecked={room?.accessible} />
          <CheckboxField label="Fumeur" name="smoking" defaultChecked={room?.smoking} />
        </div>
        <TextArea
          label="Spécificités"
          name="features"
          defaultValue={room?.features.join("\n")}
          hint="Une par ligne : balcon, baignoire îlot, cheminée…"
        />
        <TextArea label="Notes internes" name="notes" defaultValue={room?.notes} />
      </fieldset>
    </ActionForm>
  );
}
