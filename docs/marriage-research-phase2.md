# Marriage research • 14 December 2026

## Data quality

Run `node scripts/audit-marriage-research.mjs` from web to count quality flags and replay three examples without modifying data. The source snapshot has 17,809 profiles and 3,046 marriage events. Of those events, 2,588 have birth quality flags, 3,046 have no usable P6 gender and 3,046 lack documented day precision. Flags overlap. No events currently pass all three checks. That does not establish that their dates are wrong.

The APIs treat 15,312 AA labels carrying the legacy VedAstro bulk citation as unverified. Source records and indexes are unchanged. Existing ADB links may still carry old upgraded ratings. Check original sources before treating an eligible row as independently verified. Time, source citation, coordinates and offset all matter. A confirmed noon is allowed. The CSV importer no longer assigns ratings. Gender must come from an explicit field. Never infer it from names.

The Wikidata enrichment scripts accept Gregorian start qualifiers with day precision. A spouse start date is a research lead and can differ from the ceremony. Confirm the ceremony date and local time separately before calibration. The optional --refresh-marriages flag in enrich-wikidata-events.mjs selects older records with unknown precision. That importer writes the bank. No live refresh was performed.

## Case reconciliation

See marriage-reconciliation-129.csv. The 129 matched Lagna and D9 rows are a subset of printed cases 51–218, from the local scan of Astrology and Timing of Marriage, pp. 94–103. Case numbers are identifiers, not independent people verified against external records. Manual transcription, approximate city-centre coordinates and fixed birth offsets can affect comparisons. Book fields use 1 for a printed check. Noon uses the chart offset. Prior columns give the latest fulfilled contact in the 30 preceding daily noon samples, excluding the wedding day. Blank means no preceding full hit. This diagnostic horizon was chosen for the audit. It is not a classical duration.

|Rule|Printed checks|Also fulfilled at noon|Additional prior hits among missed checks|Still unmatched|Printed negatives that hit at noon or earlier|
|---|---:|---:|---:|---:|---:|
|P3|98|61|10|27|1 of 31|
|P5|127|68|53|6|2 of 2|
|P8|76|18|33|25|8 of 53|

- P3 uses the sum of both natal lord longitudes modulo 360. Cases 52, 53 and 56 reproduce the printed target signs Cancer, Aries and Capricorn. Case 52 still lacks a Jupiter contact. Review transit dates and source chart settings before changing aspects.
- P5 frequently connects in preceding weeks. In the earlier six-month comparison, a 30-day lookback hit in 125 of 129 comparison windows. It is a poor date selector alone.
- P8 distinguishes exact visits from adjacent houses. Of the 25 remaining misses, 16 are adjacent at noon. Five printed negatives also have adjacent-only contact at noon without a prior full hit. A blanket promotion would introduce disagreement.
- Earlier contacts and partial scores add zero to the selected date's fulfilled count. No change to production scoring. These comparisons measure agreement with printed rules, not predictive accuracy.

## Phase 2D • Paired date comparison

Run `node scripts/validate-marriage-controls.mjs`. Zero of 3,046 events passed marriageIssues. Verified accuracy and false-positive rates remain unknown. The following exploratory sample can overlap earlier audits and cannot serve as a holdout.

Use the earliest eligible recorded date per normalized name and DOB through 14 December 2026, age 18+, reliableBirth filter, excluding day 01 as a placeholder precaution. Compare noon at the stored birth offset on each date, clamping month ends and excluding known marriage controls. Of 106 candidates, one lacked complete P1–P8 results. Both P6 scenarios use the same 105 profiles. Historical KP fallback warnings occurred in delay indicators. Only fulfilled P1–P8 count here.

|P6 scenario|Event ≥6|−3 months|−6 months|−12 months|Event minus control mean|Event alone ≥6|
|---|---:|---:|---:|---:|---:|---:|
|Venus|43.81%|34.29%|38.10%|40.95%|+6.03 pp|12/105|
|Mars|46.67%|33.33%|34.29%|41.90%|+10.16 pp|9/105|

Among event hits, 34/46 and 40/49 respectively also hit on at least one earlier date. Neither ceremony dates nor control negatives were independently confirmed. Keep scoring unchanged. Before calibration, verify birth sources, P6 inputs, ceremony dates, places and local times, group couples together, freeze thresholds and reserve an independent test sample.

## Phase 2E • Local rule pass and source checks

The owner reports reviewing 150 charts. Individual rows were unavailable for replay. Do not pool them with the 105 profiles. The requested time limits are exploratory. P3 accepts 365 prior days, P5/P6 180 and P8 60. The scanner starts with 180 days of history, so early P3 coverage is shorter. Only exact prior hits are recorded, separately from the selected score. Dashboard scans 18 calendar months including the current month, dossier 24, legacy default 9, maximum 36.

After the P1 paired placement and P2 seventh-lord changes, the same 105 profiles produced the following descriptive results. O3 is separate from the eight-rule threshold.

|Scenario|Event ≥6|−3 months|−6 months|−12 months|Gap pp|Event alone ≥6|
|---|---:|---:|---:|---:|---:|---:|
|Venus|46.67%|39.05%|40.00%|43.81%|+5.71|9/105|
|Mars|51.43%|37.14%|36.19%|44.76%|+12.06|9/105|

Source review started with two records. [Isaacson, p. 360](https://cpcglobal.org/publications/Steve%20Jobs.pdf#page=378) supports the Jobs ceremony date of 18 March 1991 in Yosemite. A [secondary biography](https://hexaflexagons.bobnoordam.nl/biography/p000523.htm) agrees with 17 May 1923 for Dietrich, pending stronger documentation. Astro-Databank returned a browser challenge for both birth records. Neither row is cleared for calibration. No changes to source data. A verified holdout still requires original birth evidence, documented P6 input, ceremony details and couple grouping.

## Phase 2G • Experimental calendar-month comparison

The dashboard now uses the monthly index for an 18-month outlook. The predictive dossier uses 24 months. The first partial month is shown for context and cannot win. Selected-date diagnostics remain separate. Legacy bestWindow, ranges and peakScore remain available for comparison. Do not present them as recommended ceremony dates.

- Sample at chart-local noon using the stored fixed UTC offset, or the scan time if later on day one. Retain scanner eligibility checks. Missing rules contribute zero. P6 requires an explicit setting.
- Recheck expandable P3–P6 using actual occupied signs. Keep retrograde and sandhi expansion in a separate count. Retrograde days include any of Jupiter, Saturn, Lagna lord or seventh lord in retrograde. They can also have direct contacts.
- Index = 50 × (mean direct rule count / 8 + share of days with at least six direct rules). These are exploratory equal weights. Require a complete calendar month and at least one qualifying day. Abstain if no month qualifies.
- Break ties by smaller mean angular gap between Jupiter and its nearest conjunction or full aspect to Vivah Saham or the applicable natal P6 target. Use 0°, 120°, 180° and 240° with circular distance. A remaining tie favors the earlier month. No ±60/90-day bonus.
- Couple view uses the lower rule count on each matching calendar date and the larger angular gap. Partners can meet different rules. It measures calendar overlap, not simultaneous transits across time zones. Consecutive months among the top three surrounding the leader form the broader window.
- Run `node scripts/validate-marriage-controls.mjs --months` for the same Phase 2D proxy profiles. Scan January through December of the recorded year. Compare the month of the legacy peak with the top monthly index. Count absolute month error cumulatively, including abstentions as misses. The year is supplied. The exercise cannot establish performance on an unseen 18-month forecast, couple overlap, or verified ceremony dates. Historical KP fallback warnings can affect secondary legacy tie-breaking. Do not tune the index on these rows.

### Replay results • Counts out of 105 per row

|P6 and selector|Exact month|Within 1|Within 2|Within 3|No selection|
|---|---:|---:|---:|---:|---:|
|Venus legacy peak|12|30|44|56|0|
|Venus monthly|9|24|43|54|11|
|Mars legacy peak|13|29|45|57|0|
|Mars monthly|9|29|45|57|10|

The monthly method matched fewer exact months in both scenarios and never exceeded legacy counts at any tested tolerance. These are the same people under two settings. Keep this experimental and avoid production promotion pending independent verification.

## Phase 2H • Graded ranking and direct contacts

This local version supersedes the Phase 2G formula. Daily direct counts of 0–2, 3, 4, 5, 6, and 7–8 map to 0, 15, 40, 70, 90, and 100. The month averages these grades. For paired days weight the lower grade 80% and the higher grade 20% when both have at least four rules. Otherwise use 90% and 10%, capped at 25. These weights are experimental. Require all calendar days and at least one direct 6/8 day (both partners on the same date). Prior hits and expanded-only contacts contribute no ranking points. The Jupiter gap remains a tie-break. A missing P6 still limits available evidence.

The daily diagnostic now uses numeric specificity supplied by the evaluators. P4 split targets can fulfill P4 but carry zero shared-target bonus. A shared direct target gets two, a shared target requiring expansion gets one. The monthly winner determines strongestMonth and overallOutlook. Daily peaks stay available for comparisons.

Reproduction: node scripts/validate-marriage-controls.mjs --months. Compare the current peak selector, graded monthly, graded with expansion and a 6/8 gate, graded without degree tie-break, and the prior graded approach (expanded, positive index only). Same known-year proxy cohort as Phase 2G. No independent validation. A local couple example with nine expanded overlap days and zero direct overlap days illustrates a potential missed month under the gate.

### Replay • 105 profiles, counts include abstentions as misses

```text
Venus peak 105 abstain 0 within 0/1/2/3 months [ 12, 34, 46, 59 ]
Venus monthly 105 abstain 11 within 0/1/2/3 months [ 8, 23, 42, 54 ]
Venus expanded 105 abstain 2 within 0/1/2/3 months [ 11, 29, 44, 59 ]
Venus no-degree 105 abstain 11 within 0/1/2/3 months [ 8, 25, 43, 53 ]
Venus previous-graded 105 abstain 0 within 0/1/2/3 months [ 12, 30, 45, 62 ]
Mars peak 105 abstain 0 within 0/1/2/3 months [ 13, 31, 43, 58 ]
Mars monthly 105 abstain 10 within 0/1/2/3 months [ 7, 26, 44, 56 ]
Mars expanded 105 abstain 1 within 0/1/2/3 months [ 9, 25, 39, 62 ]
Mars no-degree 105 abstain 10 within 0/1/2/3 months [ 8, 28, 46, 57 ]
Mars previous-graded 105 abstain 0 within 0/1/2/3 months [ 9, 25, 39, 63 ]
```

Strict ranking lost exact and three-month matches against previous graded in both scenarios. The degree tie-break showed no consistent benefit. Keep the revised selector experimental and off production. Historical KP fallback warnings persisted.

## Phase 2I • Hybrid research, isolated from dashboard and dossier

Run `node scripts/validate-marriage-controls.mjs --hybrid`. Use the same 105 proxy profiles and known wedding years as 2H. Each scenario compares full months with positive mean grade. No 6/8 gate in any arm. Degree gap breaks ties, then earlier month. Direct here uses this common eligibility, so it is different from the gated Phase 2H selector. The old expanded graded selector is the reference. The replay uses daily inputs without lookback since historical contacts never add points.

- Hybrid averages direct and expanded daily grades. This halves the incremental effect of retrograde and entry sandhi together. It cannot isolate retrograde alone.
- Dasha adds emphasis to already-counted P1 and P2. Use 75% hybrid and 25% of the mean binary P1/P2 score on a 0–100 scale.
- Each observation alone uses 90% hybrid and 10% binary observation. Missing observation leaves the grade unchanged. Combined uses 65% hybrid, 25% Dasha and 10% mean of available observations, substituting hybrid when none is available. All weights are research assumptions.
- Sheet-based hypotheses, not verified classical definitions. O4 checks natal PD lord in D1 or D9 on the 1/7 axis, adjacent houses or casting a special aspect to that axis. O5 checks whether any nakshatra lord of LL, 7L or Vivah Saham occupies or aspects the transit axis relative to D1 Lagna. O6 checks transit 7L or Venus in 1/5/9 from the D1 Lagna lord's D1 or D9 sign. O7 checks Upapada sign aspect to a natal MD/AD/PD lord or Upapada lord identity with one of them. No extra points for overlapping observations within one rule.
- Same people evaluated twice with different P6 settings. No independent holdout, ceremony verification, couple test or unknown-year forecast. KP historical fallback warnings occurred in the delay layer, which has no role in these scores.

### Results per 105 profiles • Venus then Mars, exact / within 1 / 2 / 3 months

```text
o4 miss/hit/missing [ 7307, 31050, 0 ]
o5 miss/hit/missing [ 16991, 21366, 0 ]
o6 miss/hit/missing [ 13671, 24686, 0 ]
o7 miss/hit/missing [ 12706, 25651, 0 ]
expanded 12/30/45/62 9/25/39/63
direct 10/26/49/62 8/27/49/63
hybrid 11/29/48/62 9/30/50/65
dasha 11/30/49/63 9/30/50/65
o4 12/28/50/67 9/29/51/67
o5 14/29/48/62 13/29/49/65
o6 10/28/45/60 9/26/44/62
o7 10/28/46/61 8/29/48/65
combined 14/33/52/65 13/28/50/69
```

Combined gained 2 and 4 exact hits over expanded, and 3 and 6 within three months. O5 matched combined exact counts. Dasha alone changed few ranks. These small exploratory differences across multiple trials need replication on independent profiles before release.
