import type { Metadata } from "next";
import { saveHotel } from "@/app/actions/hotel";
import { ActionForm } from "@/components/action-form";
import { FormSection, SelectField, TextArea, TextField } from "@/components/fields";
import { PageHeader } from "@/components/ui";
import { prisma } from "@/lib/db";
import { centsToInput } from "@/lib/format";

export const metadata: Metadata = { title: "Fiche hôtel" };

export default async function HotelPage() {
  const h = await prisma.hotel.findFirst();
  return (
    <>
      <PageHeader
        title="Fiche hôtel"
        description="Informations générales de l'établissement, utilisées partout dans le PMS."
      />
      <ActionForm action={saveHotel} className="max-w-3xl">
        <FormSection title="Identité">
          <TextField label="Nom de l'hôtel" name="name" defaultValue={h?.name} required />
          <SelectField
            label="Classement"
            name="stars"
            defaultValue={String(h?.stars ?? 4)}
            options={[0, 1, 2, 3, 4, 5].map((n) => ({
              value: String(n),
              label: n === 0 ? "Non classé" : `${"★".repeat(n)} (${n} étoile${n > 1 ? "s" : ""})`,
            }))}
          />
          <TextArea
            label="Présentation"
            name="description"
            defaultValue={h?.description}
            rows={4}
            className="sm:col-span-2"
          />
        </FormSection>

        <FormSection title="Coordonnées">
          <TextField label="Adresse" name="address" defaultValue={h?.address} required className="sm:col-span-2" />
          <TextField label="Code postal" name="postalCode" defaultValue={h?.postalCode} required />
          <TextField label="Ville" name="city" defaultValue={h?.city} required />
          <TextField label="Pays" name="country" defaultValue={h?.country ?? "France"} required />
          <TextField label="Téléphone" name="phone" type="tel" defaultValue={h?.phone} />
          <TextField label="E-mail" name="email" type="email" defaultValue={h?.email} />
          <TextField label="Site web" name="website" defaultValue={h?.website} />
        </FormSection>

        <FormSection title="Fonctionnement et taxes">
          <TextField label="Heure d'arrivée (check-in)" name="checkInTime" type="time" defaultValue={h?.checkInTime ?? "15:00"} required />
          <TextField label="Heure de départ (check-out)" name="checkOutTime" type="time" defaultValue={h?.checkOutTime ?? "11:00"} required />
          <TextField
            label="TVA sur l'hébergement"
            name="vatRate"
            inputMode="decimal"
            suffix="%"
            defaultValue={h ? String(h.vatRate) : "10"}
            hint="Les prix saisis dans le PMS s'entendent TTC."
          />
          <TextField
            label="Taxe de séjour"
            name="cityTaxCents"
            inputMode="decimal"
            suffix="€"
            defaultValue={h ? centsToInput(h.cityTaxCents) : "0"}
            hint="Par adulte et par nuit."
          />
          <TextField
            label="Prix du petit-déjeuner"
            name="breakfastPriceCents"
            inputMode="decimal"
            suffix="€"
            defaultValue={h ? centsToInput(h.breakfastPriceCents) : "0"}
            hint="Par personne, utilisé par les offres « petit-déjeuner inclus »."
          />
        </FormSection>
      </ActionForm>
    </>
  );
}
