import { calculateChart, CITY_COORDS, getJD, type ChartData } from "../astro-engine/calculations";
import type { ValidationResult } from "../validation/api";

type BirthSource = Partial<Record<"name" | "dob" | "tob" | "city" | "lat" | "lon" | "tz", unknown>>;

function isBirthSource(value: unknown): value is BirthSource {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function trimmed(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

/** Rebuild from birth facts. Received planets and cached Dasha flags are never inputs. */
export function resolveDossierChart(input: {
  birth?: unknown;
  chart?: unknown;
  name?: unknown;
  allowExample?: boolean;
}): ValidationResult<ChartData> {
  if (input.allowExample && input.birth == null && input.chart == null) {
    return { ok: true, data: calculateChart("Example birth chart", "2000-01-01", "12:00", "New Delhi") };
  }
  const source = input.birth ?? input.chart;
  if (!isBirthSource(source)) {
    return { ok: false, error: "Enter the birth date, birth time and birth location to generate this report." };
  }
  const dob = trimmed(source.dob);
  const tob = trimmed(source.tob);
  const city = trimmed(source.city);
  if (!dob) return { ok: false, error: "Enter the birth date (YYYY-MM-DD)." };
  if (!tob) return { ok: false, error: "Enter the birth time (HH:mm)." };

  // Older storefronts send the edited form and a separate chart with coordinates.
  // Borrow coordinates only if both describe the same birth and no location was overridden.
  const snapshot = isBirthSource(input.chart) ? input.chart : undefined;
  const sameBirth = snapshot && dob === snapshot.dob && tob === snapshot.tob &&
    city.toLowerCase() === trimmed(snapshot.city).toLowerCase();
  const useSnapshotLocation = sameBirth && source.lat == null && source.lon == null && source.tz == null;
  const location = useSnapshotLocation ? snapshot : source;
  const cityKey = city.split(",")[0].trim().toLowerCase();
  const listedCity = Object.keys(CITY_COORDS).find((key) => key.toLowerCase() === cityKey);
  const defaults = listedCity ? CITY_COORDS[listedCity] : undefined;
  const lat = location.lat ?? defaults?.lat;
  const lon = location.lon ?? defaults?.lon;
  const tz = location.tz ?? defaults?.tz;
  if (lat == null || lon == null || tz == null) {
    return { ok: false, error: "Select a supported birth city or provide the birth latitude, longitude and UTC offset." };
  }
  if (typeof lat !== "number" || !Number.isFinite(lat) || Math.abs(lat) > 90) {
    return { ok: false, error: "Birth latitude must be a number between -90 and 90." };
  }
  if (typeof lon !== "number" || !Number.isFinite(lon) || Math.abs(lon) > 180) {
    return { ok: false, error: "Birth longitude must be a number between -180 and 180." };
  }
  if (typeof tz !== "number" || !Number.isFinite(tz) || tz < -12 || tz > 14) {
    return { ok: false, error: "Birth UTC offset must be a number between -12 and 14 hours." };
  }
  try {
    getJD(dob, tob, tz); // Same calendar-date and clock-time checks as the chart engine.
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Check the birth date and time." };
  }
  const name = trimmed(source.name) || trimmed(input.name) || "Sacred Seeker";
  return { ok: true, data: calculateChart(name, dob, tob, city || `${lat}, ${lon}`, lat, lon, tz) };
}
