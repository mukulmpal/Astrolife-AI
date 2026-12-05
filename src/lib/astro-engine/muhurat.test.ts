import { test } from "node:test";
import assert from "node:assert/strict";
import { assessAbhijitInterval, evaluateDateMuhurat, scanAuspiciousMuhurats, type MuhuratCategory } from "./muhurat";
import { calculatePanchang, calculateSunWindow } from "./panchang";
import { getNavtara, NAKSHATRAS, type Nakshatra } from "./dasha";
import { computePlanets } from "./calculations";

test("Muhurat Engine — Evaluates Vivah Muhurat with classical criteria", () => {
  const date = new Date("2026-10-15");
  const result = evaluateDateMuhurat(date, "marriage", 5.5, { lat: 28.6139, lon: 77.2090 });

  assert.ok(result.date);
  assert.ok(result.weekday);
  assert.ok(result.score >= 0 && result.score <= 100);
  assert.ok(["Highly Auspicious", "Favorable", "Neutral", "Avoid"].includes(result.rating));
  assert.ok(result.criteria.length >= 4);

  // Every criterion MUST have an authentic classical shastra citation
  result.criteria.forEach((crit) => {
    assert.ok(crit.citation.length > 5, `Missing classical citation for ${crit.name}`);
    assert.ok(["pass", "caution", "fail"].includes(crit.status));
  });
});

test("Muhurat Engine — Correctly identifies Rikta or Amavasya tithis", () => {
  // Scan 30 days to ensure Rikta tithis are properly detected
  const scanned = scanAuspiciousMuhurats({
    category: "business",
    startDate: new Date("2026-10-01"),
    daysToScan: 30,
  });

  assert.equal(scanned.length, 30);

  // Results should be sorted descending by score
  for (let i = 0; i < scanned.length - 1; i++) {
    assert.ok(scanned[i].score >= scanned[i + 1].score);
  }

  // Any date with Amavasya or Rikta tithi should have a failing Tithi criterion
  const riktaDate = scanned.find((s) => s.criteria.some((c) => c.factor === "Tithi" && c.status === "fail"));
  assert.ok(riktaDate, "Expected at least one Rikta or Amavasya day in 30-day scan");
});

test("Muhurat distinguishes full and new moon across categories", () => {
  const categories: MuhuratCategory[] = ["marriage", "business", "griha_pravesh", "vehicle", "travel"];
  const location = { lat: 28.6139, lon: 77.2090 };
  const counts = { 15: 0, 30: 0 };
  const months = { 15: new Set<string>(), 30: new Set<string>() };

  for (let day = 0; day < 400 && (counts[15] < 12 || counts[30] < 12); day++) {
    const date = new Date(Date.UTC(2026, 0, 1 + day, 9));
    const panchang = calculatePanchang(date, 5.5, location, { includeEndTimes: false });
    const number = panchang.tithiNumber;
    if (number !== 15 && number !== 30) continue;
    const month = date.toISOString().slice(0, 7);
    if (months[number].has(month) || counts[number] >= 12) continue;
    months[number].add(month);
    counts[number]++;

    for (const category of categories) {
      const result = evaluateDateMuhurat(date, category, 5.5, location);
      const tithi = result.criteria.find((criterion) => criterion.factor === "Tithi");
      const name = number === 15 ? "Purnima" : "Amavasya";
      assert.ok(tithi, `${date.toISOString()} ${category}`);
      assert.equal(tithi.status, number === 15 ? "pass" : "fail");
      assert.match(tithi.name, new RegExp(`^${name} `));
      assert.match(result.panchangSummary.tithi, new RegExp(`^${name} `));
      assert.ok(result.shastraSummary.includes(name));
      assert.equal(tithi.detail.includes("Amavasya"), number === 30);
    }
  }
  assert.deepEqual(counts, { 15: 12, 30: 12 });
});

test("Muhurat Engine — Personalized Tara Bala enrichment", () => {
  const date = new Date("2026-10-15");
  const unpersonalized = evaluateDateMuhurat(date, "marriage", 5.5);
  const personalized = evaluateDateMuhurat(date, "marriage", 5.5, { lat: 28.6139, lon: 77.2090 }, "Rohini");

  assert.equal(unpersonalized.isPersonalized, false);
  assert.equal(personalized.isPersonalized, true);
  assert.ok(personalized.criteria.some((c) => c.factor === "Navtara"));
});

test("invalid birth Nakshatra leaves Muhurat unpersonalized and score unchanged", () => {
  const date = new Date("2026-10-15T09:00:00Z");
  const location = { lat: 28.6139, lon: 77.2090 };
  const base = evaluateDateMuhurat(date, "marriage", 5.5, location);
  for (const invalid of ["Not a nakshatra", "Rohin", " ", "27", "Ashwini!!!"]) {
    const result = evaluateDateMuhurat(date, "marriage", 5.5, location, invalid);
    assert.equal(result.isPersonalized, false, invalid);
    assert.equal(result.score, base.score, invalid);
    assert.deepEqual(result.criteria, base.criteria, invalid);
  }
  const options = { category: "marriage" as const, startDate: date, daysToScan: 3 };
  assert.deepEqual(scanAuspiciousMuhurats({ ...options, natalMoonNakshatra: "unknown" }), scanAuspiciousMuhurats(options));
});

test("all catalog birth stars personalize, with case and surrounding spaces accepted", () => {
  const date = new Date("2026-10-15T09:00:00Z");
  for (const name of NAKSHATRAS) {
    const canonical = evaluateDateMuhurat(date, "travel", 5.5, undefined, name);
    const normalized = evaluateDateMuhurat(date, "travel", 5.5, undefined, `  ${name.toUpperCase()}  `);
    assert.equal(canonical.isPersonalized, true, name);
    assert.equal(canonical.criteria.filter((criterion) => criterion.factor === "Navtara").length, 1, name);
    assert.deepEqual(normalized, canonical, name);
  }
});

test("Navtara rejects unknown names and keeps all valid 27 by 27 positions", () => {
  for (const [birthIndex, birth] of NAKSHATRAS.entries()) {
    for (const [transitIndex, transit] of NAKSHATRAS.entries()) {
      assert.equal(getNavtara(birth, transit).taraNum, ((transitIndex - birthIndex + 27) % 9) + 1);
    }
  }
  assert.throws(() => getNavtara("unknown" as Nakshatra, "Ashwini"), RangeError);
  assert.throws(() => getNavtara("Ashwini", "unknown"), RangeError);
});

test("marriage combustion uses the requested instant across a same-day transition", () => {
  const moments = [
    ["2026-07-14T00:00:00Z", false],
    ["2026-07-14T23:00:00Z", true],
    ["2026-08-13T00:00:00Z", true],
    ["2026-08-13T23:00:00Z", false],
  ] as const;
  for (const [iso, expected] of moments) {
    const date = new Date(iso);
    const planets = computePlanets(date.getTime() / 86400000 + 2440587.5);
    const angularDistance = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);
    const combust = angularDistance(planets.Sun, planets.Jupiter) < 11 || angularDistance(planets.Sun, planets.Venus) < 10;
    assert.equal(combust, expected, iso);
    for (const tz of [0, 5.5, -5]) {
      const result = evaluateDateMuhurat(date, "marriage", tz);
      const criterion = result.criteria.find((entry) => entry.factor === "Planetary");
      assert.equal(criterion?.status, expected ? "fail" : "pass", `${iso} tz ${tz}`);
    }
  }
});

test("Parama Mitra is scored as favorable Tara Bala", () => {
  const date = new Date("2026-10-15T09:00:00Z");
  const transit = calculatePanchang(date, 5.5, undefined, { includeEndTimes: false }).nakshatra;
  const transitIndex = NAKSHATRAS.indexOf(transit as Nakshatra);
  assert.ok(transitIndex >= 0);
  const birth = NAKSHATRAS[(transitIndex - 8 + 27) % 27];
  const plain = evaluateDateMuhurat(date, "travel", 5.5);
  const personalized = evaluateDateMuhurat(date, "travel", 5.5, undefined, birth);
  const tara = personalized.criteria.find((entry) => entry.factor === "Navtara");
  assert.equal(tara?.name, "Parama Mitra Tara");
  assert.equal(tara.status, "pass");
  assert.equal(personalized.score, Math.min(100, plain.score + 15));
});

test("daily scan evaluates the requested local time on each fixed-offset date", () => {
  const start = new Date("2026-07-13T23:00:00Z");
  const options = { category: "marriage" as const, startDate: start, daysToScan: 3, tz: 5.5 };
  const expected = Array.from({ length: 3 }, (_, i) => evaluateDateMuhurat(new Date(start.getTime() + i * 86400000), "marriage", 5.5))
    .sort((a, b) => b.score - a.score);
  assert.deepEqual(scanAuspiciousMuhurats(options), expected);
});

test("Abhijit samples surface changes in conditions and their score range", () => {
  const result = assessAbhijitInterval(new Date("2026-07-04T08:00:00Z"), "marriage", 5.5);
  assert.equal(result.status, "sampled");
  if (result.status !== "sampled") return;
  assert.ok(result.samples >= 45 && result.samples <= 50);
  assert.ok(result.changedFactors.includes("Tithi"));
  assert.ok(result.failedFactors.includes("Tithi"));
  assert.ok(result.minScore < result.maxScore);
});

test("Abhijit reports Rahu overlap and unavailable polar sunrise", () => {
  const result = assessAbhijitInterval(new Date("2026-07-01T08:00:00Z"), "marriage", 5.5);
  assert.equal(result.status, "sampled");
  if (result.status === "sampled") assert.equal(result.rahuOverlap, true);
  assert.equal(assessAbhijitInterval(new Date("2026-06-21T12:00:00Z"), "travel", 2, { lat: 78.2, lon: 15.6 }).status, "unavailable");
  assert.equal(assessAbhijitInterval(new Date("invalid"), "travel").status, "unavailable");
  assert.equal(assessAbhijitInterval(new Date(), "travel", 0, { lat: 91, lon: 0 }).status, "unavailable");
});

test("sunrise uses the requested location's local date", () => {
  const early = new Date("2026-07-01T18:31:00Z");
  const late = new Date("2026-07-02T17:59:00Z");
  assert.deepEqual(calculateSunWindow(early, 28.6139, 77.209, 5.5), calculateSunWindow(late, 28.6139, 77.209, 5.5));
});
