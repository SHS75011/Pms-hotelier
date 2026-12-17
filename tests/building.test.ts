import { test } from "node:test";
import assert from "node:assert/strict";
import { BUILDING, computeFloor, evacuationArrows, type ItemInput } from "../src/lib/building";

const room = (key: string, wing: ItemInput<null>["wing"], order: number, width: number): ItemInput<null> => ({
  key, wing, row: "FACADE", order, width, label: key, data: null,
});

test("une chambre d'angle trop étroite est signalée comme inaccessible", () => {
  const g = computeFloor([room("A", "NORD", 1, BUILDING.roomDepth + 0.3), room("B", "NORD", 2, 5)], 1.4);
  assert.ok(g.warnings.some((w) => w.includes("A n'a pas d'accès")));
});

test("une chambre d'angle assez large est accessible, les angles restent occupés", () => {
  const g = computeFloor([room("A", "NORD", 1, 5.5), room("B", "NORD", 2, 4), room("C", "NORD", 3, 5.5)], 1.4);
  assert.deepEqual(g.warnings, []);
  const c = g.items.find((i) => i.key === "C")!;
  const nordLength = BUILDING.courtyardX + 2 * 1.4 + 2 * BUILDING.roomDepth;
  assert.ok(Math.abs(c.u1 - nordLength) < 1e-9);
  assert.equal(g.fillers.length >= 1, true);
});

test("la largeur suit la surface : 18 m² sur 4,2 m de profondeur", () => {
  const g = computeFloor([room("A", "EST", 1, 18 / BUILDING.roomDepth)], 1.4);
  const r = g.items[0].rect;
  assert.ok(Math.abs(r.w * r.h - 18) < 1e-6);
});

test("les flèches vont vers l'issue la plus proche le long de l'anneau", () => {
  const arrows = evacuationArrows(100, [0]);
  assert.equal(arrows.find((a) => a.s > 10 && a.s < 20)?.dir, -1);
  assert.equal(arrows.find((a) => a.s > 80 && a.s < 90)?.dir, 1);
});
