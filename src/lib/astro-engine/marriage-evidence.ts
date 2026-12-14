import { calendarDay } from "../astro-bank-quality.mjs";
import { analyzeMarriageTimingKNRao, type MarriageTimingInput, type TimingParameter } from "./marriage-timing-kn-rao";

type Builder = (at: Date) => MarriageTimingInput;
type ParametersById = Record<string, TimingParameter>;

export function weddingNoon(date: string, offsetHours: number) {
  if (!calendarDay(date) || !Number.isFinite(offsetHours) || offsetHours < -12 || offsetHours > 14) {
    throw new RangeError("Invalid target wedding date or time zone.");
  }
  return new Date(Date.parse(date + "T12:00:00Z") - offsetHours * 3600000);
}

// Fixed chart offset, like scanMarriageWindows. Never use the browser's calendar.
export function timingLocalDate(at: Date, offsetHours: number) {
  return new Date(at.getTime() + offsetHours * 3600000).toISOString().slice(0, 10);
}

export function precedingTimingDays(build: Builder, date: string, offsetHours: number, days: number) {
  if (!Number.isInteger(days) || days < 0 || days > 30) throw new RangeError("Expected 0–30 preceding days");
  const noon = weddingNoon(date, offsetHours).getTime();
  return Array.from({ length: days }, (_, index) => {
    const at = new Date(noon - (index + 1) * 86400000);
    const input = build(at);
    return {
      date: timingLocalDate(at, offsetHours),
      saham: input.vivahSahamSign,
      parameters: analyzeMarriageTimingKNRao(input).parameters,
    };
  });
}

// Reuse the exact scored snapshot, including a live snapshot taken after noon.
// Earlier samples are descriptive only. Never merge them into a TimingParameter.
export function buildTimingEvidence(
  build: Builder, selected: ParametersById, at: Date, offsetHours: number,
) {
  const date = timingLocalDate(at, offsetHours);
  const prior = precedingTimingDays(build, date, offsetHours, 30);
  return {
    date,
    time: new Date(at.getTime() + offsetHours * 3600000).toISOString().slice(11, 16),
    offsetHours,
    rules: Object.values(selected).map(({ id, name, status, evidence }) => ({
      id, name, status, evidence,
      history: prior.map(day => ({
        date: day.date,
        status: day.parameters[id]?.status ?? "unavailable",
      })),
    })),
  };
}

export type TimingEvidence = ReturnType<typeof buildTimingEvidence>;
export type PriorDays = 7 | 15 | 30;

export function priorContacts(rule: TimingEvidence["rules"][number], days: PriorDays) {
  const samples = rule.history.slice(0, days);
  const datesFor = (status: TimingParameter["status"]) =>
    samples.filter(sample => sample.status === status).map(sample => sample.date);
  return {
    fulfilled: datesFor("fulfilled"),
    partial: datesFor("partial"),
    unavailable: datesFor("unavailable"),
  };
}
