import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { calculateChart } from "../calculations";
import {
  YOGINI_SEQUENCE,
  analyzeYoginiPeriod,
  buildYoginiDashaSystem,
  calculateYoginiBirthStart,
  generateYoginiTimeline,
  getYoginiAntardashas,
  getYoginiPratyantardashas,
  getYoginiSookshmas,
  resolveChakraNakshatraForStep,
  resolveCycleNakshatraSpan,
} from "../yogini-dasha";
import { calculateDestiny } from "../destiny";

describe("Unified 3-Pillar Yogini Dasha Engine", () => {
  const chartA = calculateChart("Aarav Sharma", "1994-07-15", "08:30", "New Delhi", 28.6139, 77.209, 5.5);
  const chartB = calculateChart("Sophia Lin", "1988-11-24", "21:15", "New York", 40.7128, -74.006, -5);

  it("verifies canonical 36-year Yogini cycle and absence of Ketu", () => {
    const sumYears = YOGINI_SEQUENCE.reduce((acc, y) => acc + y.years, 0);
    assert.equal(sumYears, 36);
    assert.equal(YOGINI_SEQUENCE.length, 8);
    assert.equal(YOGINI_SEQUENCE.some((y) => (y.lord as string) === "Ketu"), false);
  });

  it("verifies (Janma Nakshatra + 3) % 8 birth formula across boundary Nakshatras", () => {
    // Craft deterministic Moon longitudes for Punarvasu (#7, ~82 deg), Swati (#15, ~190 deg), Mrigashira (#5, ~60 deg)
    const mkChart = (moonLon: number) => ({
      ...chartA,
      planets: {
        ...chartA.planets,
        Moon: { ...chartA.planets.Moon, lon: moonLon },
      },
    });

    const punarvasuStart = calculateYoginiBirthStart(mkChart(82)); // #7 -> (7+3)%8 = 2 -> Pingala
    assert.equal(punarvasuStart.janmaNakshatraNumber, 7);
    assert.equal(punarvasuStart.startingYogini.name, "Pingala");

    const swatiStart = calculateYoginiBirthStart(mkChart(190)); // #15 -> (15+3)%8 = 2 -> Pingala
    assert.equal(swatiStart.janmaNakshatraNumber, 15);
    assert.equal(swatiStart.startingYogini.name, "Pingala");

    const mrigStart = calculateYoginiBirthStart(mkChart(60)); // #5 -> (5+3)%8 = 8 (mod 0 -> Sankata)
    assert.equal(mrigStart.janmaNakshatraNumber, 5);
    assert.equal(mrigStart.startingYogini.name, "Sankata");
  });

  it("preserves exact recursive duration hierarchy across MD -> AD -> PD -> Sookshma", () => {
    const timeline = generateYoginiTimeline(chartA, 108, new Date("2026-06-01T00:00:00Z"));
    assert.ok(timeline.length >= 24);
    const md = timeline.find((m) => m.yogini === "Pingala" && m.occurrenceNumber === 1) ?? timeline[1];
    const ads = getYoginiAntardashas(md);
    assert.equal(ads.length, 8);
    assert.equal(ads[0].yogini, md.yogini);
    const adSum = ads.reduce((s, a) => s + a.durationYears, 0);
    assert.ok(Math.abs(adSum - md.durationYears) < 1e-6);

    const pds = getYoginiPratyantardashas(ads[0]);
    const pdSum = pds.reduce((s, p) => s + p.durationYears, 0);
    assert.ok(Math.abs(pdSum - ads[0].durationYears) < 1e-6);

    const sds = getYoginiSookshmas(pds[0]);
    const sdSum = sds.reduce((s, x) => s + x.durationYears, 0);
    assert.ok(Math.abs(sdSum - pds[0].durationYears) < 1e-6);
  });

  it("verifies V.P. Goel 24-slot Circular Chakra progression (Anuradha, Chitra & Bharani examples)", () => {
    // Anuradha example (p. 18-19): Bhramari/Anuradha -> Bhadrika/Jyeshtha -> Ulka/Mula -> Siddha/P.Ashadha -> Sankata/U.Ashadha -> ... -> Pingala/Punarvasu
    const seqAnu = Array.from({ length: 15 }, (_, step) => resolveChakraNakshatraForStep("Anuradha", step).nakshatra);
    assert.deepEqual(seqAnu.slice(0, 6), [
      "Anuradha", "Jyeshtha", "Mula", "Purva Ashadha", "Uttara Ashadha", "Shravana",
    ]);
    assert.equal(seqAnu[8], "Purva Bhadrapada");
    assert.equal(seqAnu[11], "Rohini");
    assert.equal(seqAnu[12], "Mrigashira");
    assert.equal(seqAnu[14], "Punarvasu");

    // Bharani example (p. 17): Cycle 1 = Bharani -> Krittika -> Rohini -> Mrigashira -> Ardra
    const seqBharani = Array.from({ length: 10 }, (_, step) => resolveChakraNakshatraForStep("Bharani", step).nakshatra);
    assert.deepEqual(seqBharani.slice(0, 5), ["Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra"]);
    // Cycle 2 ends at Anuradha (step 15); Cycle 3 ends at Purva Bhadrapada (step 23)
    assert.equal(resolveChakraNakshatraForStep("Bharani", 15).nakshatra, "Anuradha");
    assert.equal(resolveChakraNakshatraForStep("Bharani", 23).nakshatra, "Purva Bhadrapada");
  });

  it("computes generalized 4-Pada proportional Dasha Lagna split (Punarvasu 75/25, Dhanishtha 50/50, Swati 100)", () => {
    const p = resolveCycleNakshatraSpan("Punarvasu");
    assert.equal(p.padas.length, 2);
    assert.equal(p.padas[0].sign, "Gemini");
    assert.equal(p.padas[0].count, 3);
    assert.equal(p.padas[1].sign, "Cancer");
    assert.equal(p.padas[1].count, 1);

    const d = resolveCycleNakshatraSpan("Dhanishtha");
    assert.equal(d.padas.length, 2);
    assert.equal(d.padas[0].count, 2);
    assert.equal(d.padas[1].count, 2);

    const sw = resolveCycleNakshatraSpan("Swati");
    assert.equal(sw.padas.length, 1);
    assert.equal(sw.padas[0].sign, "Libra");

    // Chart born in Punarvasu (Moon ~82 deg): first period is Pingala/Punarvasu (Gemini 75% -> Cancer 25%)
    const punChart = {
      ...chartA,
      planets: { ...chartA.planets, Moon: { ...chartA.planets.Moon, lon: 82 } },
    };
    const tl = generateYoginiTimeline(punChart, 72, new Date("2026-06-01T00:00:00Z"));
    const pingala1 = tl[0];
    assert.equal(pingala1.yogini, "Pingala");
    assert.equal(pingala1.cycleNakshatra, "Punarvasu");
    const analysis = analyzeYoginiPeriod(punChart, pingala1);
    assert.equal(analysis.dashaLagnaSegments.length, 2);
    assert.equal(analysis.dashaLagnaSegments[0].proportionPercent, 75);
    assert.equal(analysis.dashaLagnaSegments[1].proportionPercent, 25);
    assert.deepEqual(analysis.dashaLagnaSegments[0].yoginiLordView.rotatedLordshipHouses, [3]); // Sun rules Leo (H3 from Gemini)
    assert.deepEqual(analysis.dashaLagnaSegments[0].cycleNakshatraLordView.rotatedLordshipHouses, [7, 10]); // Jupiter rules Sg+Pi (H7, H10 from Gemini)
    assert.ok(analysis.vpGoelFormula.threeReferencePoints.dashaLordFromNakshatraLordHouse >= 1);
    assert.ok(analysis.vpGoelFormula.eleventhAndBirthLagnaCross.birthLagnaHouseInProgress >= 1);
  });

  it("enforces anti-myth retrograde rule and computes chart-specific Neechabhanga & dynamic outputs", () => {
    // Exalted Saturn in Libra (6) marked retrograde must still remain Exalted & produce retrogradeMythGuardNote
    const modified = {
      ...chartA,
      planets: {
        ...chartA.planets,
        Saturn: {
          ...chartA.planets.Saturn,
          sign: "Libra",
          signNum: 6,
          dignity: "Exalted",
          retrograde: true,
        },
      },
    };
    const tl = generateYoginiTimeline(modified, 72);
    const ulka = tl.find((m) => m.yogini === "Ulka" && m.occurrenceNumber === 1)!;
    const ulkaAnalysis = analyzeYoginiPeriod(modified, ulka);
    assert.equal(ulkaAnalysis.natalDignity, "Exalted");
    assert.ok(ulkaAnalysis.retrogradeMythGuardNote?.includes("NEVER inverts"));
    assert.ok(ulkaAnalysis.remedies.specificMantras.some((m) => m.includes("Shani")));
  });

  it("produces 100% distinct chart-driven results across two charts including Destiny Curve overlay", () => {
    const asOf = new Date("2026-12-09T12:00:00Z");
    const sysA = buildYoginiDashaSystem(chartA, asOf);
    const sysB = buildYoginiDashaSystem(chartB, asOf);

    assert.notEqual(sysA.birthStart.janmaNakshatra, sysB.birthStart.janmaNakshatra);
    assert.notEqual(sysA.currentAnalysis.chartNarrative, sysB.currentAnalysis.chartNarrative);
    assert.notEqual(sysA.currentAnalysis.tripodOfLife.summary, sysB.currentAnalysis.tripodOfLife.summary);
    assert.notEqual(sysA.currentAnalysis.humanStory.openingChapter, sysB.currentAnalysis.humanStory.openingChapter);
    assert.notEqual(sysA.currentAnalysis.liveGochar.summary, sysB.currentAnalysis.liveGochar.summary);
    assert.ok(sysA.currentAnalysis.humanStory.remedyStory.length > 40);
    assert.ok(sysA.currentAnalysis.liveGochar.saturnHouseInProgress >= 1);

    const destA = calculateDestiny(chartA.planets, chartA.dashas, chartA.dob, chartA.lagnaNum);
    const destB = calculateDestiny(chartB.planets, chartB.dashas, chartB.dob, chartB.lagnaNum);
    assert.equal(destA.yoginiPoints?.length, 91);
    assert.equal(destB.yoginiPoints?.length, 91);
    assert.ok(destA.currentYogini && destB.currentYogini);
    assert.notEqual(destA.yoginiPoints?.[30]?.score, destB.yoginiPoints?.[30]?.score);
  });

  it("gates Destiny Curve PEAK to adult career years (<68) & confluenceZones to >=16 and prevents Rahu/Upachaya 15% collapses", () => {
    const musk = calculateChart("Elon Musk", "1971-06-28", "07:30", "Pretoria, South Africa", -25.7479, 28.2293, 2);
    const gates = calculateChart("Bill Gates", "1955-10-28", "22:00", "Seattle, USA", 47.6062, -122.3321, -8);
    const messi = calculateChart("Lionel Messi", "1987-06-24", "06:00", "Rosario, Argentina", -32.9468, -60.6393, -3);

    const dMusk = calculateDestiny(musk.planets, musk.dashas, musk.dob, musk.lagnaNum);
    const dGates = calculateDestiny(gates.planets, gates.dashas, gates.dob, gates.lagnaNum);
    const dMessi = calculateDestiny(messi.planets, messi.dashas, messi.dob, messi.lagnaNum);

    assert.ok(dGates.peak.endAge > 20 && dGates.peak.startAge < 68);
    assert.ok(dMusk.peak.endAge > 20 && dMusk.peak.startAge < 68);
    assert.ok((dGates.confluenceZones ?? []).every((z) => z.startAge >= 16));
    assert.ok((dMusk.confluenceZones ?? []).every((z) => z.startAge >= 16));

    const musk2024 = dMusk.yoginiPoints?.find((p) => p.year === 2024);
    assert.ok(musk2024 && musk2024.score >= 38, `Expected Elon Musk 2024 Yogini >= 38, got ${musk2024?.score}`);
    assert.ok(dMessi.points.every((p) => p.score >= 22));
    assert.ok(dMessi.yoginiPoints?.every((p) => p.score >= 22));
  });

  it("diverges Cycle 1 vs Cycle 2 (+36 yrs) in Destiny Curve & preserves fallback cycleNak, Sankata AD role, and promise date", () => {
    // 1. Cycle 1 vs Cycle 2 (+36 yrs) must not copy-paste pixel-for-pixel in destiny.ts
    const musk = calculateChart("Elon Musk", "1971-06-28", "07:30", "Pretoria, South Africa", -25.7479, 28.2293, 2);
    const dMusk = calculateDestiny(musk.planets, musk.dashas, musk.dob, musk.lagnaNum);
    assert.ok(dMusk.points.every((p) => typeof p.synergyScore === "number" && p.synergyScore >= 22 && p.synergyScore <= 95));
    assert.ok(dMusk.points.some((p) => Boolean(p.adDasha)));
    const p30 = dMusk.points[30];
    const y30 = dMusk.yoginiPoints![30];
    assert.equal(p30.synergyScore, Math.round(p30.score * 0.52 + y30.score * 0.48));
    const cycle1Slice = (dMusk.yoginiPoints ?? []).slice(5, 36).map((p) => p.score);
    const cycle2Slice = (dMusk.yoginiPoints ?? []).slice(41, 72).map((p) => p.score);
    const diffs = cycle1Slice.filter((s, idx) => s !== cycle2Slice[idx]).length;
    assert.ok(diffs >= 10, `Expected Cycle 1 vs Cycle 2 (+36y) to diverge on >=10 years, got ${diffs} diffs`);

    // 2. Fallback cycleNak (when mdPeriod.cycleNakshatra is omitted) matches timeline's cycleNakshatra
    const tl = generateYoginiTimeline(musk, 72, new Date("2026-06-01T00:00:00Z"));
    const targetMd = tl[9]; // Cycle 2 MD
    assert.equal(targetMd.cycleNumber, 2);
    const strippedMd = { ...targetMd, cycleNakshatra: undefined };
    const withField = analyzeYoginiPeriod(musk, targetMd, undefined, new Date("2026-06-01T00:00:00Z"));
    const withFallback = analyzeYoginiPeriod(musk, strippedMd, undefined, new Date("2026-06-01T00:00:00Z"));
    assert.equal(withFallback.cycleNakshatra, withField.cycleNakshatra);

    // 3. Sankata (Rahu) Antardasha inherits its sign dispositor functional role
    const ads = getYoginiAntardashas(targetMd);
    const sankataAd = ads.find((a) => a.yogini === "Sankata")!;
    const adAnal = analyzeYoginiPeriod(musk, targetMd, sankataAd);
    assert.ok(adAnal.antardashaModifier?.heavyPunchNote.includes("via "));

    // 4. promiseFulfillingSubLord start reference matches its own matchingYoginiAD startDate
    const matchAdName = adAnal.vpGoelFormula.promiseFulfillingSubLord.matchingYoginiAD;
    if (matchAdName) {
      const expectedAd = ads.find((a) => a.yogini === matchAdName)!;
      const expectedFmt = expectedAd.startDate.toLocaleDateString("en-IN", { month: "short", year: "numeric" });
      assert.ok(adAnal.humanStory.innerShiftAndTiming.includes(expectedFmt));
    }
  });
});
