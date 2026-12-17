-- CreateEnum
CREATE TYPE "PlanSide" AS ENUM ('TOP', 'BOTTOM', 'LEFT', 'RIGHT');

-- CreateEnum
CREATE TYPE "SpaceKind" AS ENUM ('ESCALIER', 'ASCENSEUR', 'SORTIE', 'TECHNIQUE', 'RANGEMENT', 'ACCUEIL', 'RESTAURATION', 'BIEN_ETRE', 'PERSONNEL', 'BUREAU');

-- AlterTable
ALTER TABLE "Room" ADD COLUMN     "planOrder" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "planSide" "PlanSide" NOT NULL DEFAULT 'TOP';

-- CreateTable
CREATE TABLE "Space" (
    "id" SERIAL NOT NULL,
    "floor" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "kind" "SpaceKind" NOT NULL,
    "planSide" "PlanSide" NOT NULL DEFAULT 'TOP',
    "planOrder" INTEGER NOT NULL DEFAULT 0,
    "planWidth" INTEGER NOT NULL DEFAULT 20,
    "isExit" BOOLEAN NOT NULL DEFAULT false,
    "notes" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Space_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Space_floor_idx" ON "Space"("floor");
