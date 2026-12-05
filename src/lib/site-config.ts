export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://www.astrolife.io"
).replace(/\/+$/, "");

export const SITE_HOST = SITE_URL.replace(/^https?:\/\//, "");

export const EPHEMERIS_ATTRIBUTION = "Moshier Analytical Ephemeris";
export const EPHEMERIS_LABEL_PRECISION = "Moshier Analytical Ephemeris 0.01°";
