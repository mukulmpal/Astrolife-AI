// The old VedAstro importer assigned AA to every row, including duplicates.
// Keep the original dataset intact and derive a safe rating for research.
export function researchRating(entry) {
  const rating = entry.roddenRating || "Unverified";
  if (rating === "AA" && entry.sourceCitation?.includes("huggingface.co/datasets/vedastro-org/")) return "Unverified";
  return rating;
}

export function calendarDay(date) {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const time = Date.parse(date + "T00:00:00Z");
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === date;
}

export function validClock(time) {
  return typeof time === "string" && /^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(time);
}

export function sourceGender(value) {
  const text = String(value ?? "").trim().toLowerCase();
  if (text === "male" || text === "m") return "male";
  if (text === "female" || text === "f") return "female";
  return undefined;
}

export function reliableBirth(entry) {
  return ["AA", "A"].includes(researchRating(entry)) && Boolean(entry.sourceCitation?.trim()) &&
    calendarDay(entry.birthDate) && validClock(entry.birthTime) &&
    (!/^12:00(:00)?$/.test(entry.birthTime) || entry.birthTimeConfirmed === true) &&
    Number.isFinite(entry.latitude) && Math.abs(entry.latitude) <= 90 &&
    Number.isFinite(entry.longitude) && Math.abs(entry.longitude) <= 180 &&
    Number.isFinite(entry.tz) && entry.tz >= -12 && entry.tz <= 14 && !entry.tzEstimated;
}

// A date ending in 01 can be genuine. Require positive day precision instead of guessing.
export function marriageIssues(entry, event) {
  const issues = [];
  if (!reliableBirth(entry)) issues.push("birth");
  if (!sourceGender(entry.gender)) issues.push("gender");
  if (event.type !== "marriage" || event.datePrecision !== "day" || !calendarDay(event.date) ||
      !event.sourceCitation?.trim() || !(event.date > entry.birthDate)) issues.push("event");
  return issues;
}
