import { test } from "node:test";
import assert from "node:assert/strict";
import { checkFloor, requirementFor, unitsFromWidth, widthForUnits } from "../src/lib/evacuation";

test("unités de passage selon la largeur", () => {
  assert.equal(unitsFromWidth(80), 0);
  assert.equal(unitsFromWidth(90), 1);
  assert.equal(unitsFromWidth(139), 1);
  assert.equal(unitsFromWidth(140), 2);
  assert.equal(unitsFromWidth(200), 3);
  assert.equal(widthForUnits(3), 200);
});

test("issues exigées selon l'effectif", () => {
  assert.deepEqual(requirementFor(15), { exits: 1, totalUnits: 1, corridorUnits: 1 });
  assert.deepEqual(requirementFor(30), { exits: 2, totalUnits: 2, corridorUnits: 2 });
  assert.equal(requirementFor(250).totalUnits, 3);
});

test("un étage de 30 personnes avec un seul escalier n'est pas conforme", () => {
  const one = checkFloor(30, [{ name: "Escalier central", passageWidthCm: 140 }], 140);
  assert.equal(one.exitsOk, false);
  const two = checkFloor(30, [{ name: "Escalier central", passageWidthCm: 140 }, { name: "Escalier de secours", passageWidthCm: 90 }], 140);
  assert.equal(two.exitsOk, true);
  assert.equal(two.unitsOk, true);
  assert.equal(two.corridorOk, true);
});
