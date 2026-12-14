import { precedingTimingDays, weddingNoon } from "./marriage-evidence";
import { analyzeMarriageTimingKNRao, type MarriageTimingInput, type TimingParameter } from "./marriage-timing-kn-rao";

const rules = ["P3_vivah_saham", "P5_piya_milan", "P8_ll_near_7h"] as const;

function researchContacts(parameters: Record<string, TimingParameter>) {
  return rules.map(id => {
    const { status, evidence } = parameters[id];
    return { id, status, evidence };
  });
}

// Book comparison uses the same dated samples as the dashboard.
export function compareMarriageContacts(
  build: (at: Date) => MarriageTimingInput,
  date: string,
  offsetHours: number,
  daysBefore: number,
) {
  const input = build(weddingNoon(date, offsetHours));
  return {
    selected: {
      date, saham: input.vivahSahamSign,
      contacts: researchContacts(analyzeMarriageTimingKNRao(input).parameters),
    },
    preceding: precedingTimingDays(build, date, offsetHours, daysBefore).map(day => ({
      date: day.date, saham: day.saham, contacts: researchContacts(day.parameters),
    })),
  };
}
