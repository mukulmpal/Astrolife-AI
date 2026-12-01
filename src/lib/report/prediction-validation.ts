/**
 * P2 Prediction Maturity & Outcome Validation Contract
 *
 * Explicitly separates astronomical calculation precision from
 * interpretive life-event prediction validation.
 */

export type OutcomeRating = "accurate" | "partial" | "inaccurate" | "pending";

export interface TimestampedForecast {
  forecastId: string;
  engine: string;
  eventDomain: string;
  summary: string;
  createdAtIso: string;
  windowStartIso: string;
  windowEndIso: string;
  calculationPrecision: "astronomical_ephemeris";
  optInTrackingEnabled: boolean;
}

export interface OutcomeFeedback {
  forecastId: string;
  rating: OutcomeRating;
  submittedAtIso: string;
  notes?: string;
}

export interface PredictionMaturitySummary {
  totalForecasts: number;
  validatedCount: number;
  accurateCount: number;
  partialCount: number;
  inaccurateCount: number;
  validationStatus: "unvalidated" | "opt_in_feedback_collected";
  calculationPrecisionNote: string;
  predictionAccuracyNote: string;
}

/**
 * Creates a timestamped forecast record with explicit calculation-vs-prediction framing.
 */
export function createTimestampedForecast(params: {
  forecastId: string;
  engine: string;
  eventDomain: string;
  summary: string;
  windowStartIso: string;
  windowEndIso: string;
  optInTrackingEnabled?: boolean;
  nowIso?: string;
}): TimestampedForecast {
  return {
    forecastId: params.forecastId.trim(),
    engine: params.engine.trim(),
    eventDomain: params.eventDomain.trim(),
    summary: params.summary.trim(),
    createdAtIso: params.nowIso ?? new Date().toISOString(),
    windowStartIso: params.windowStartIso,
    windowEndIso: params.windowEndIso,
    calculationPrecision: "astronomical_ephemeris",
    optInTrackingEnabled: params.optInTrackingEnabled ?? false,
  };
}

/**
 * Summarizes opt-in outcome feedback without fabricating unmeasured accuracy scores.
 */
export function summarizePredictionMaturity(
  forecasts: TimestampedForecast[],
  feedbacks: OutcomeFeedback[]
): PredictionMaturitySummary {
  const resolved = feedbacks.filter((f) => f.rating !== "pending");
  const accurateCount = resolved.filter((f) => f.rating === "accurate").length;
  const partialCount = resolved.filter((f) => f.rating === "partial").length;
  const inaccurateCount = resolved.filter((f) => f.rating === "inaccurate").length;

  return {
    totalForecasts: forecasts.length,
    validatedCount: resolved.length,
    accurateCount,
    partialCount,
    inaccurateCount,
    validationStatus: resolved.length > 0 ? "opt_in_feedback_collected" : "unvalidated",
    calculationPrecisionNote:
      "Planetary longitudes and Dasha boundaries are computed deterministically from ephemeris data.",
    predictionAccuracyNote:
      resolved.length > 0
        ? `Based on ${resolved.length} opt-in user outcome(s); interpretive predictions remain probabilistic.`
        : "No opt-in outcome validation collected yet; calculation precision does not imply guaranteed life-event accuracy.",
  };
}
