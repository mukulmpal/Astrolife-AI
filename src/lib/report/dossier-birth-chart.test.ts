import assert from "node:assert/strict";
import test from "node:test";
import { resolveDossierChart } from "./dossier-birth-chart";

test("paid dossier chart needs a real birth date, time, and location", () => {
  const missing = resolveDossierChart({ name: "Seeker" });
  assert.equal(missing.ok, false);
  if (!missing.ok) assert.match(missing.error, /birth date/i);

  const missingLocation = resolveDossierChart({
    birth: { name: "Seeker", dob: "1990-01-02", tob: "03:04", city: "Unknown Place" },
  });
  assert.equal(missingLocation.ok, false);
  if (!missingLocation.ok) assert.match(missingLocation.error, /supported birth city/i);
});

test("zero latitude and longitude remain valid when rebuilding the chart", () => {
  const result = resolveDossierChart({
    birth: {
      name: "Equator Seeker",
      dob: "1990-01-02",
      tob: "03:04",
      city: "Gulf of Guinea",
      lat: 0,
      lon: 0,
      tz: 0,
    },
  });

  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.data.name, "Equator Seeker");
    assert.equal(result.data.lat, 0);
    assert.equal(result.data.lon, 0);
    assert.equal(result.data.tz, 0);
  }
});

test("an example chart is allowed only for an explicitly requested sample", () => {
  const regular = resolveDossierChart({});
  assert.equal(regular.ok, false);

  const sample = resolveDossierChart({ allowExample: true });
  assert.equal(sample.ok, true);
  if (sample.ok) assert.equal(sample.data.name, "Example birth chart");
});
