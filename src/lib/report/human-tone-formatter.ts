/**
 * P1 Human-Tone 4-Step Reading Formatter
 *
 * Structures any engine's reading into a consistent, empathetic 4-step flow:
 * 1. Aapke liye iska matlab (What it means for you)
 * 2. Kundli mein kyun dikh raha hai (Why it appears in your chart)
 * 3. Kya uncertain hai (What remains uncertain)
 * 4. Aap kya kar sakte hain (What you can do)
 */

export type ReadingLanguage = "en" | "hi" | "hinglish";

export interface HumanReadingInput {
  meaning: string;
  chartReason: string;
  uncertainty: string;
  nextStep: string;
  language?: ReadingLanguage;
  birthTimeUncertain?: boolean;
}

export interface HumanReadingStep {
  key: "meaning" | "chartReason" | "uncertainty" | "nextStep";
  heading: string;
  body: string;
}

export interface HumanReadingFlow {
  language: ReadingLanguage;
  steps: HumanReadingStep[];
}

const HEADINGS: Record<ReadingLanguage, Record<HumanReadingStep["key"], string>> = {
  hinglish: {
    meaning: "Aapke liye iska matlab",
    chartReason: "Kundli mein kyun dikh raha hai",
    uncertainty: "Kya uncertain hai",
    nextStep: "Aap kya kar sakte hain",
  },
  hi: {
    meaning: "आपके लिए इसका मतलब",
    chartReason: "कुंडली में क्यों दिख रहा है",
    uncertainty: "क्या अनिश्चित है",
    nextStep: "आप क्या कर सकते हैं",
  },
  en: {
    meaning: "What this means for you",
    chartReason: "Why it appears in your chart",
    uncertainty: "What remains uncertain",
    nextStep: "What you can do",
  },
};

const BIRTH_TIME_CAVEAT: Record<ReadingLanguage, string> = {
  hinglish: "Birth time exact na hone se Lagna aur KP Sub-Lord timing approximate hai.",
  hi: "जन्म समय सटीक न होने के कारण लग्न और के.पी. उप-स्वामी समय अनुमानित है।",
  en: "Because exact birth time is unknown, Lagna and KP Sub-Lord timing are approximate.",
};

function sanitizeText(value: string, fallback: string): string {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : fallback;
}

/**
 * Formats an engine reading into the standardized 4-step human-tone flow.
 */
export function formatHumanReadingFlow(input: HumanReadingInput): HumanReadingFlow {
  const language: ReadingLanguage = input.language ?? "hinglish";
  const labels = HEADINGS[language];

  const baseUncertainty = sanitizeText(
    input.uncertainty,
    "Exact real-world timing depends on personal context and active Dasha bounds."
  );
  const uncertaintyBody = input.birthTimeUncertain
    ? `${baseUncertainty} ${BIRTH_TIME_CAVEAT[language]}`
    : baseUncertainty;

  return {
    language,
    steps: [
      {
        key: "meaning",
        heading: labels.meaning,
        body: sanitizeText(input.meaning, "Chart indicators suggest a period of steady reflection."),
      },
      {
        key: "chartReason",
        heading: labels.chartReason,
        body: sanitizeText(input.chartReason, "Derived from planetary placements and active Dasha."),
      },
      {
        key: "uncertainty",
        heading: labels.uncertainty,
        body: uncertaintyBody,
      },
      {
        key: "nextStep",
        heading: labels.nextStep,
        body: sanitizeText(input.nextStep, "Focus on practical, grounded decisions."),
      },
    ],
  };
}
