import test from "node:test";
import assert from "node:assert/strict";
import { formatHumanReadingFlow } from "./human-tone-formatter";

test("P1 Human-Tone Formatter — produces 4-step Hinglish flow by default", () => {
  const flow = formatHumanReadingFlow({
    meaning: "Career mein steady growth ka phase chal raha hai.",
    chartReason: "10th cusp sub-lord Venus 6, 10, 11 se juda hai.",
    uncertainty: "Exact promotion month Dasha transit par depend karega.",
    nextStep: "Important pitch Tuesday ko schedule karein.",
  });

  assert.equal(flow.language, "hinglish");
  assert.equal(flow.steps.length, 4);
  assert.deepEqual(
    flow.steps.map((s) => s.heading),
    [
      "Aapke liye iska matlab",
      "Kundli mein kyun dikh raha hai",
      "Kya uncertain hai",
      "Aap kya kar sakte hain",
    ]
  );
});

test("P1 Human-Tone Formatter — appends birth-time uncertainty caveat when flagged", () => {
  const flow = formatHumanReadingFlow({
    language: "en",
    meaning: "Focus on communication.",
    chartReason: "Moon in 3rd house.",
    uncertainty: "Transit window is 2 weeks.",
    nextStep: "Keep notes clear.",
    birthTimeUncertain: true,
  });

  const uncertaintyStep = flow.steps.find((s) => s.key === "uncertainty");
  assert.ok(uncertaintyStep);
  assert.ok(uncertaintyStep.body.includes("exact birth time is unknown"));
});
