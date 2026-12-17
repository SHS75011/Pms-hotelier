-- AlterTable
ALTER TABLE "Space" ADD COLUMN     "passageWidthCm" INTEGER;

-- CreateTable
CREATE TABLE "Floor" (
    "level" INTEGER NOT NULL,
    "corridorWidthCm" INTEGER NOT NULL DEFAULT 140,
    "publicCapacity" INTEGER,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Floor_pkey" PRIMARY KEY ("level")
);
