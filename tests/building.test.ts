import { test } from "node:test";
import assert from "node:assert/strict";
import { BUILDING, buildingSize, computeFloor, deadEnds, evacuationArrows, type ItemInput } from "../src/lib/building";

const item = (key: string, wing: ItemInput<null>["wing"], row: ItemInput<null>["row"], order: number, width: number, isExit = false): ItemInput<null> => ({
  key, wing, row, order, width, isExit, label: key, data: null,
});

test("une chambre d'angle trop étroite est signalée comme inaccessible", () => {
  const g = computeFloor([item("A", "NORD", "FACADE", 1, BUILDING.roomDepth + 0.3), item("B", "NORD", "FACADE", 2, 5)], 1.4);
  assert.ok(g.warnings.some((w) => w.includes("A n'a pas d'accès")));
});

test("les angles côté rue restent occupés, le vide va au milieu", () => {
  const g = computeFloor([item("A", "NORD", "FACADE", 1, 5.5), item("B", "NORD", "FACADE", 2, 4), item("C", "NORD", "FACADE", 3, 5.5)], 1.4);
  assert.deepEqual(g.warnings, []);
  const c = g.items.find((i) => i.key === "C")!;
  assert.ok(Math.abs(c.u1 - buildingSize(1.4).W) < 1e-9);
  assert.equal(g.fillers.length >= 1, true);
});

test("la largeur suit la surface : 18 m² sur 4,2 m de profondeur, côté rue comme côté cour", () => {
  for (const row of ["FACADE", "COUR"] as const) {
    const g = computeFloor([item("A", "EST", row, 1, 18 / BUILDING.roomDepth)], 1.4);
    const r = g.items[0].rect;
    assert.ok(Math.abs(r.w * r.h - 18) < 1e-6);
  }
});

test("côté rue et côté cour sont de part et d'autre du couloir", () => {
  const g = computeFloor([item("R", "OUEST", "FACADE", 1, 4), item("C", "OUEST", "COUR", 1, 4)], 1.4);
  const r = g.items.find((i) => i.key === "R")!.rect;
  const c = g.items.find((i) => i.key === "C")!.rect;
  assert.ok(Math.abs(c.x - (r.x + r.w) - 1.4) < 1e-9);
});

test("le côté sud est le mur mitoyen", () => {
  const g = computeFloor([item("A", "SUD", "FACADE", 1, 4)], 1.4);
  assert.ok(g.warnings.some((w) => w.includes("mur mitoyen")));
  assert.equal(g.items.length, 0);
});

test("les flèches vont vers l'issue la plus proche le long du couloir", () => {
  const arrows = evacuationArrows(40, [2, 20]);
  assert.equal(arrows.find((a) => a.s > 8 && a.s < 10)?.dir, -1);
  assert.equal(arrows.find((a) => a.s > 15 && a.s < 18)?.dir, 1);
  assert.equal(arrows.find((a) => a.s > 30)?.dir, -1);
  assert.deepEqual(deadEnds(40, [2, 20]), [{ from: "ouest", length: 2 }, { from: "est", length: 20 }]);
});
