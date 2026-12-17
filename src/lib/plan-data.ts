import { prisma } from "@/lib/db";
import { checkFloor } from "@/lib/evacuation";

/** Étages connus (chambres et espaces), du plus bas au plus haut. */
export async function loadFloors(): Promise<number[]> {
  const [roomFloors, spaceFloors] = await Promise.all([
    prisma.room.findMany({ distinct: ["floor"], select: { floor: true } }),
    prisma.space.findMany({ distinct: ["floor"], select: { floor: true } }),
  ]);
  return [...new Set([...roomFloors, ...spaceFloors].map((f) => f.floor))].sort((a, b) => a - b);
}

export async function loadFloor(floor: number) {
  const [rooms, spaces, roomTypes, settings] = await Promise.all([
    prisma.room.findMany({ where: { floor }, include: { roomType: true }, orderBy: { number: "asc" } }),
    prisma.space.findMany({ where: { floor }, orderBy: { planOrder: "asc" } }),
    prisma.roomType.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
    prisma.floor.findUnique({ where: { level: floor } }),
  ]);
  const corridorWidthCm = settings?.corridorWidthCm ?? 140;
  // Effectif théorique : capacité maximale des chambres, sinon effectif saisi pour le niveau.
  const effectif =
    rooms.length > 0
      ? rooms.reduce((sum, r) => sum + r.roomType.maxAdults + r.roomType.maxChildren, 0)
      : (settings?.publicCapacity ?? null);
  const check = checkFloor(
    effectif,
    spaces.filter((s) => s.isExit).map((s) => ({ name: s.name, passageWidthCm: s.passageWidthCm })),
    corridorWidthCm,
  );
  return { rooms, spaces, roomTypes, settings, corridorWidthCm, effectif, check };
}

export function parseFloor(value: string | undefined, floors: number[], fallback: number): number {
  const n = Number(value);
  return value !== undefined && value !== "" && floors.includes(n) ? n : fallback;
}
