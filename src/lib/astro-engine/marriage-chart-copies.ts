import type { ChartData } from "./calculations";
import { resolveMarriageGender } from "./marriage-inputs";

type Identity = Pick<ChartData, "name" | "dob" | "tob" | "city">;
const clean = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");
export function sameBirth(a: Identity, b: Identity) {
  const time = (s: string) => s.replace(/^(\d\d:\d\d):00$/, "$1");
  return !!a.name.trim() && !!a.city.trim() && !!a.dob && !!a.tob &&
    clean(a.name) === clean(b.name) && a.dob === b.dob &&
    time(a.tob) === time(b.tob) && clean(a.city) === clean(b.city);
}

// Only reconcile P6 for matching chart inputs. Never persist inferred metadata.
export function reconcileP6(chart: ChartData, copies: ChartData[]) {
  const matches = copies.filter(c => sameBirth(chart, c) &&
    ([ "lat", "lon", "tz", "lagnaLon" ] as const).every(k =>
      Number.isFinite(chart[k]) && chart[k] === c[k]));
  const genders = new Set([chart, ...matches].map(c => resolveMarriageGender(c.gender)).filter(Boolean));
  const gender = genders.size === 1 ? [...genders][0] : undefined;
  const note = genders.size > 1 ? "P6 unavailable · matching charts disagree."
    : gender && !resolveMarriageGender(chart.gender) ? "P6 from a matching chart · preview only." : "";
  return { chart: gender === chart.gender ? chart : { ...chart, gender }, note };
}

// Suggestions only. Do not write inferred values into a person's birth record.
const maleNames = new Set("mukul rahul amit rohit ravi ankit vikas anil rajesh deepak abhishek ashish prashant manish gaurav mohit saurabh akash aditya arjun karan vikram suraj आदित्य मुकुल राहुल अमित रोहित".split(" "));
const femaleNames = new Set("manisha priya anjali pooja puja neha shreya sneha ritu kavita jyoti priyanka divya swati aarti shruti simran anushka nidhi pallavi radhika shweta laxmi मनीषा प्रिया पूजा नेहा अंजलि".split(" "));

export function suggestP6(name: string) {
  const first = clean(name).split(" ")[0];
  if (maleNames.has(first)) return "male";
  if (femaleNames.has(first)) return "female";
  return undefined;
}
