# PMS Hôtelier

Property Management System (PMS) pour boutique hôtel, construit de zéro.
Le projet sert de terrain de test sur un **hôtel fictif** : *Hôtel Le Quatorze*, boutique hôtel de 65 chambres sur 6 étages à Paris 14e.

## Objectif

Une application web **responsive** (ordinateur et mobile) qui couvre la gestion
quotidienne d'un boutique hôtel : réservations, disponibilités, attribution des
chambres, état des chambres, facturation et relation client.

## Plan de développement

1. **Socle et configuration de l'hôtel** ✅
   Fiche hôtel, types de chambres, chambres et leurs spécificités,
   politique tarifaire (saisons, offres, conditions d'annulation), simulateur de prix.
2. **Réservations, disponibilités et attributions**
3. **Housekeeping et état des chambres**
4. **Facturation puis CRM**

## Ce que contient l'étape 1

| Écran | Rôle |
| --- | --- |
| Tableau de bord | Chiffres clés, prix de ce soir par type, saison en cours et à venir |
| Fiche hôtel | Identité, coordonnées, horaires, TVA, taxe de séjour, prix du petit-déjeuner |
| Types de chambres | Literie, surface, capacité, tarif de base, supplément par personne, équipements |
| Plans des étages | Plan schématique de chaque niveau (-1 à 6e) : chambres, escaliers, ascenseur, locaux techniques, rangements, espaces communs |
| Plans d'évacuation | Version imprimable (A4 paysage) avec issues, sens d'évacuation et consignes. Schéma indicatif, à faire valider par un professionnel |
| Espaces et locaux | Tout ce qui n'est pas une chambre, avec sa position sur le plan |
| Chambres | Liste ou vue par étage. Numéro, étage, type, vue, PMR, chambre communicante, spécificités, en service ou non |
| Tarifs et saisons | Prix des 14 prochaines nuits, grille par saison, séjour minimum, supplément week-end |
| Offres et annulation | Offres (flexible, non remboursable, petit-déjeuner inclus…) et leurs conditions |
| Simulateur de prix | Prix détaillé nuit par nuit d'un séjour, taxe de séjour et acompte |

Règles de prix : le prix d'une nuit est celui de la saison qui la couvre (la plus
prioritaire en cas de chevauchement), sinon le tarif de base du type. S'ajoutent le
supplément week-end (nuits du vendredi et du samedi), la remise ou le supplément de
l'offre, les personnes en plus et le petit-déjeuner si l'offre l'inclut. Les prix sont TTC.

Captures d'écran : [`docs/captures`](docs/captures).

## Stack technique

- **Next.js 15** (React, TypeScript, Tailwind CSS) pour l'interface et les actions serveur
- **PostgreSQL** avec **Prisma** pour la base de données
- Tests du moteur de prix avec le lanceur de tests de Node

## Lancer le projet

Prérequis : Node.js 20 ou plus et une base PostgreSQL.

```bash
cp .env.example .env          # puis renseigner DATABASE_URL
npm install
npx prisma migrate deploy     # crée les tables
npm run db:seed               # charge l'hôtel fictif (efface les données existantes)
npm run dev                   # http://localhost:3000
```

Autres commandes : `npm test` (tests), `npm run lint`, `npm run build`.
