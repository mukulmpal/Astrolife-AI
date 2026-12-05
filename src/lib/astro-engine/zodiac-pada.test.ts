import assert from "node:assert/strict";
import test from "node:test";

import { getNak, NAK } from "./calculations";
import { resolveNakshatraCoordinate } from "./ayanamsa-config";
import { getNakshatraFromLongitude } from "./dasha";
import { calculateDivisional } from "./divisional";
import { getNavamshaSignNum } from "./jaimini";
import { getNakshatra, getPada, getStarLord, getSubLord, getSubSubLord } from "./kp";
import { classifyZodiacPada } from "./zodiac-pada";

test("all 108 boundaries and adjacent positions agree across astrology engines", () => {
  for (let i = 0; i < 108; i++) {
    for (const delta of [-1e-7, 0, 1e-7]) {
      const lon = i * 10 / 3 + delta;
      const bin = (i + (delta < 0 ? 107 : 0)) % 108;
      const index = Math.floor(bin / 4);
      const pada = bin % 4 + 1;
      const label = `longitude ${lon}`;
      const natal = getNak(lon);
      const navtara = resolveNakshatraCoordinate(lon, 2451545);
      const dasha = getNakshatraFromLongitude(lon);
      assert.deepEqual([natal.idx, natal.pada], [index, pada], label);
      assert.deepEqual([navtara.nakshatra.id - 1, navtara.pada], [index, pada], label);
      assert.deepEqual([dasha.index, dasha.pada], [index, pada], label);
      assert.deepEqual([NAK.indexOf(getNakshatra(lon) as (typeof NAK)[number]), getPada(lon)], [index, pada], label);
      assert.equal(getNavamshaSignNum(lon), bin % 12, label);
      assert.equal(calculateDivisional({}, 0, lon).find(chart => chart.key === "D9")?.lagnaNum, bin % 12, label);
      assert.ok(dasha.degreeInNakshatra >= 0 && dasha.degreeInNakshatra < 360 / 27, label);
      assert.ok(navtara.degreeInNakshatra >= 0 && navtara.degreeInNakshatra < 360 / 27, label);
      if (pada === 1 && delta === 0) {
        assert.equal(getStarLord(lon), getSubLord(lon), label);
        assert.equal(getStarLord(lon), getSubSubLord(lon), label);
      }
    }
  }
});

test("complete turns, negative longitudes and invalid inputs have explicit behavior", () => {
  for (const lon of [-720, -360, 0, 360, 720]) {
    assert.deepEqual([getNakshatraFromLongitude(lon).index, getNakshatraFromLongitude(lon).pada], [0, 1]);
  }
  assert.deepEqual([getNakshatraFromLongitude(-1e-7).index, getNakshatraFromLongitude(-1e-7).pada], [26, 4]);
  for (const lon of [NaN, Infinity, -Infinity]) assert.throws(() => classifyZodiacPada(lon), RangeError);
});
