/** Classifies a sidereal longitude into half-open 3°20′ segments.
 * A 1e-9 degree tolerance matches the existing natal boundary convention.
 */
export function classifyZodiacPada(longitude: number) {
  if (!Number.isFinite(longitude)) throw new RangeError("Longitude must be finite");
  const normalized = ((longitude % 360) + 360) % 360;
  const padaIndex = Math.floor((normalized + 1e-9) * 108 / 360) % 108;
  const nakshatraIndex = Math.floor(padaIndex / 4);
  const start = nakshatraIndex * (360 / 27);
  const degreeInNakshatra = padaIndex === 0 && normalized > 359
    ? 0
    : Math.max(0, normalized - start);
  return { normalized, padaIndex, nakshatraIndex, pada: padaIndex % 4 + 1, degreeInNakshatra };
}
