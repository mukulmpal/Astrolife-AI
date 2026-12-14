# Phase 2J · Frozen protocol

No verified holdout rows currently available. The empty arrays are intentional. Of 3,046 AstroBank marriage events, 2,973 belong to records with an explicit male/female field. None has event-level precision and ceremony provenance. Do not infer a ceremony from spouse-start dates. Do not send birth data to external services.

## Isolation

The exclusion file contains SHA-256 digests of lowercased trimmed name, a pipe and DOB. Reconstructed with scripts/rebuild-marriage-exclusions.mjs from the current bank (106 candidates, one incomplete, 105 retained). Historical identity hashes were unavailable. Matching counts alone cannot prove historical identity parity. Digests are pseudonymous. Screen both partners by key, normalized name and DOB separately. Conservative matches can exclude unrelated people. Before enrollment an independent reviewer must reconcile aliases, shared couples and all prior research exposure, including the book and manual review sets. One subject per couple. Do not use previously inspected examples.

Keep actual files outside the repository. The independent custodian provides a blinded JSON array with opaque id, coupleId, name, birthDate, birthTime, birthPlace, latitude, longitude, tz (hours), roddenRating (A or AA), sourceCitation, gender (male/female), genderSource, spouseName, spouseBirthDate and independentReview true. Include birthTimeConfirmed true for verified noon. Sources supplied to the forecaster should be opaque references without event details. Independently select one verified ceremony per couple before forecasting. The custodian retains a separate array with id, ceremonyDate (YYYY-MM-DD), datePrecision day, ceremonyVerified true, ceremonySource and reviewer. These attestations require source review. The script cannot establish authenticity by itself.

## Freeze and run from web

Verify freeze.sha256 before both steps with shasum -a 256 -c docs/phase2j/freeze.sha256. Record the forecast digest with the custodian before receiving outcomes. Do not rerun after unblinding.

1. node scripts/marriage-holdout.mjs predict /private/path/profiles.json /private/path/forecasts.json
2. node scripts/marriage-holdout.mjs score /private/path/forecasts.json /private/path/labels.json SEALED_DIGEST

Use all monthly origins from the month after age 18 through the last horizon ending November 2026. Birth-chart offset, local noon. No event-relative start, year or age supplied to ranking. Horizons 24 and 36 calendar months. Require complete P1–P8 daily evidence for a month. Rank positive monthly means, then lower mean Jupiter gap, then earlier month. Abstain if none qualifies. Frozen arms use Phase 2I expanded grade, arithmetic mean of existing O4 and O5 candidate grades (lean), and existing combined formula. No fitting. No other arms.

After unblinding evaluate only windows containing the ceremony. Average cumulative absolute month-error indicators per person first, then equally across couples. No qualifying windows means outside coverage. Overlapping windows are dependent. This measures conditional localization only and cannot estimate false positives in event-free periods.
