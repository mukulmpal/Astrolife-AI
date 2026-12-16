import test from "node:test";
import assert from "node:assert/strict";
import type { ChartData } from "../calculations";
import { reconcileP6, suggestP6 } from "../marriage-chart-copies";

const base = Object.freeze({ name: "Example", dob: "1990-01-02", tob: "12:30", city: "Delhi", lat: 28.65, lon: 77.23, tz: 5.5, lagnaLon: 120 }) as ChartData;
const copy = { ...base, gender: "female", tob: "12:30:00" };

test("P6 resolves the same in either copy order without mutating records", () => {
  assert.equal(reconcileP6(base, [copy]).chart.gender, "female");
  assert.equal(reconcileP6(copy, [base]).chart.gender, "female");
  assert.equal(base.gender, undefined);
});

test("P6 stays unavailable for conflicting copies in either order", () => {
  const other = { ...base, gender: "male" };
  for (const [a,b] of [[copy, other], [other, copy]]) {
    assert.equal(reconcileP6(a, [b]).chart.gender, undefined);
    assert.match(reconcileP6(a, [b]).note, /disagree/);
  }
});

test("No P6 transfer across different or incomplete birth inputs", () => {
  for (const change of [{ name: "Other" }, { dob: "1990-02-02" }, { tob: "12:40" }, { city: "Other" }, { lat: 28 }, { lon: 78 }, { tz: 5 }, { lagnaLon: NaN }, { lagnaLon: 121 }]) {
    assert.equal(reconcileP6(base, [{ ...copy, ...change }]).chart.gender, undefined);
  }
});

test("Name suggestions require an exact known first name", () => {
  assert.equal(suggestP6(" Mukul Pal "), "male");
  assert.equal(suggestP6("MANISHA"), "female");
  assert.equal(suggestP6("मनीषा"), "female");
  for (const name of ["", "Kiran", "Sajal", "Manishaa", "Unknown"]) assert.equal(suggestP6(name), undefined);
});
