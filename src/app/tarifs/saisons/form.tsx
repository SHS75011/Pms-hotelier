import type { RoomType, Season, SeasonRate } from "@prisma/client";
import { ActionForm, type FormState } from "@/components/action-form";
import { FormSection, TextField } from "@/components/fields";
import { centsToInput, dateToInput, euros } from "@/lib/format";

export function SeasonForm({
  action,
  season,
  roomTypes,
}: {
  action: (s: FormState, f: FormData) => Promise<FormState>;
  season?: Season & { rates: SeasonRate[] };
  roomTypes: RoomType[];
}) {
  const priceFor = (roomTypeId: number) => season?.rates.find((r) => r.roomTypeId === roomTypeId)?.priceCents;
  return (
    <ActionForm action={action} className="max-w-3xl">
      <FormSection title="Période">
        <TextField label="Nom de la saison" name="name" defaultValue={season?.name} required className="sm:col-span-2" />
        <TextField label="Première nuit" name="startDate" type="date" defaultValue={season ? dateToInput(season.startDate) : ""} required />
        <TextField
          label="Dernière nuit"
          name="endDate"
          type="date"
          defaultValue={season ? dateToInput(season.endDate) : ""}
          required
          hint="Incluse : un client qui arrive ce soir-là paie le prix de la saison."
        />
        <TextField label="Couleur" name="color" type="color" defaultValue={season?.color ?? "#0f766e"} />
        <TextField
          label="Priorité"
          name="priority"
          type="number"
          min={0}
          defaultValue={season?.priority ?? 1}
          hint="La saison la plus prioritaire l'emporte en cas de chevauchement."
        />
      </FormSection>

      <FormSection title="Règles">
        <TextField label="Séjour minimum" name="minStay" type="number" min={1} suffix="nuits" defaultValue={season?.minStay ?? 1} />
        <TextField
          label="Supplément week-end"
          name="weekendSupplementPct"
          type="number"
          min={0}
          suffix="%"
          defaultValue={season?.weekendSupplementPct ?? 0}
          hint="Appliqué aux nuits du vendredi et du samedi."
        />
      </FormSection>

      <fieldset className="card space-y-4">
        <h2 className="text-base font-semibold text-stone-900">Prix par nuit</h2>
        <p className="text-sm text-stone-500">Laissez vide pour appliquer le tarif de base du type.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          {roomTypes.map((t) => {
            const p = priceFor(t.id);
            return (
              <TextField
                key={t.id}
                label={t.name}
                name={`price_${t.id}`}
                inputMode="decimal"
                suffix="€"
                defaultValue={p !== undefined ? centsToInput(p) : ""}
                placeholder={centsToInput(t.basePriceCents)}
                hint={`Tarif de base : ${euros(t.basePriceCents)}`}
              />
            );
          })}
        </div>
      </fieldset>
    </ActionForm>
  );
}
