/*
  Warnings:

  - You are about to drop the column `planSide` on the `Room` table. All the data in the column will be lost.
  - You are about to drop the column `planSide` on the `Space` table. All the data in the column will be lost.
  - You are about to drop the column `planWidth` on the `Space` table. All the data in the column will be lost.

*/
-- CreateEnum
CREATE TYPE "Wing" AS ENUM ('NORD', 'EST', 'SUD', 'OUEST');

-- CreateEnum
CREATE TYPE "PlanRow" AS ENUM ('FACADE', 'COUR', 'CENTRE');

-- AlterEnum
ALTER TYPE "SpaceKind" ADD VALUE 'EXTERIEUR';

-- AlterTable
ALTER TABLE "Room" DROP COLUMN "planSide",
ADD COLUMN     "planWing" "Wing" NOT NULL DEFAULT 'NORD';

-- AlterTable
ALTER TABLE "Space" DROP COLUMN "planSide",
DROP COLUMN "planWidth",
ADD COLUMN     "planDepthCm" INTEGER,
ADD COLUMN     "planRow" "PlanRow" NOT NULL DEFAULT 'FACADE',
ADD COLUMN     "planWidthCm" INTEGER NOT NULL DEFAULT 200,
ADD COLUMN     "planWing" "Wing" NOT NULL DEFAULT 'NORD';

-- DropEnum
DROP TYPE "PlanSide";
