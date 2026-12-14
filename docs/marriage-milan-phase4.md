# Marriage matching update

Implemented locally on 14 December 2026.

The shared Milan engine now supplies the Quick Milan page, the Marriage Timing partner comparison and the Master Marriage Report. Full charts supply Moon pada and sign-half information. Manual entries are checked for overlapping nakshatra, sign and pada spans. Ambiguous Sagittarius and Capricorn entries require the Moon's sign half.

The update corrects Bharani and Rohini Gana assignments and replaces abbreviated Vashya, Yoni and Gana logic with complete tables. Direction follows known male/female pairing. Otherwise, person 1 occupies the groom position by an explicit input-order convention. This is a scoring convention and does not infer the person's gender.

Raw points remain on the 36-point scale. Nadi, Bhakut and Gana exceptions carry their reason separately and clear the applicable active flag. They do not add points. The Master Report uses the same exceptions and no longer adds an independent eight-point Nadi bonus.

Mangal comparison uses the existing Mangal engine's balance classification and traditional malefic counts. The Master Report no longer forces extra points from a direct Lagna Mars check. Missing critical natal data prevents a fabricated comparison. Partial live-transit coverage remains possible in the existing Mangal engine.

## Adopted reference convention

Tables and exception choices follow the North Indian convention described in [KundliScore methodology](https://kundliscore.com/methodology). Nakshatra assignments were cross-checked against [VedicBirth's nakshatra table](https://www.vedicbirth.ai/learn/nakshatras).

These are secondary references. Schools differ on directional tables and exceptions. This implementation documents one convention and does not establish a universal classical standard or predictive accuracy. Independent practitioner review remains useful before presenting the rules as authoritative.

## Verification

- Marriage and Mangal regression run passed 34 tests.
- The new tests exercise all 11,664 ordered pada pairs and check score bounds, sums and symmetric koots.
- Named examples cover Gana direction, Yoni enmity, sign-half boundaries, Nadi exceptions and shared report results.
- Project TypeScript output remains at the existing 28 errors in scratch files and VedicCosmos.
- Browser interaction and production deployment have not been verified in this phase.
