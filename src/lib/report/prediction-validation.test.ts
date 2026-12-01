import test from "node:test";
import assert from "node:assert/strict";
import {
  createTimestampedForecast,
  summarizePredictionMaturity,
} from "./prediction-validation";

test("P2 Prediction Validation — separates calculation precision from unvalidated predictions", () => {
  const forecast = createTimestampedForecast({
    forecastId: "fc-001",
    engine: "kp-predictive",
    eventDomain: "career",
    summary: "Favorable window for role transition.",
    windowStartIso: "2026-12-01T00:00:00.000Z",
    windowEndIso: "2027-02-01T00:00:00.000Z",
    nowIso: "2026-12-01T00:00:00.000Z",
  });

  const summary = summarizePredictionMaturity([forecast], []);
  assert.equal(summary.validationStatus, "unvalidated");
  assert.equal(summary.validatedCount, 0);
  assert.ok(summary.predictionAccuracyNote.includes("does not imply guaranteed"));
});

test("P2 Prediction Validation — aggregates opt-in outcome feedback accurately", () => {
  const forecast = createTimestampedForecast({
    forecastId: "fc-002",
    engine: "kp-predictive",
    eventDomain: "finance",
    summary: "Steady cashflow period.",
    windowStartIso: "2026-12-01T00:00:00.000Z",
    windowEndIso: "2027-01-01T00:00:00.000Z",
    optInTrackingEnabled: true,
    nowIso: "2026-12-01T00:00:00.000Z",
  });

  const summary = summarizePredictionMaturity(
    [forecast],
    [
      {
        forecastId: "fc-002",
        rating: "accurate",
        submittedAtIso: "2027-01-05T00:00:00.000Z",
      },
    ]
  );

  assert.equal(summary.validationStatus, "opt_in_feedback_collected");
  assert.equal(summary.validatedCount, 1);
  assert.equal(summary.accurateCount, 1);
});
