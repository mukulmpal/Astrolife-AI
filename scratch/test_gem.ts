import { calculateChart } from "../src/lib/astro-engine/calculations";
import { makeRudrakshaRecommendation } from "../src/lib/astro-engine/gemstone";

const chart = calculateChart("Rachna", "1994-04-11", "11:00", "Delhi");
const venus = chart.planets.Venus;
const rudraksha = makeRudrakshaRecommendation("Venus", {
  planet: "Venus",
  sign: venus.sign as "Aries" | "Taurus" | "Gemini" | "Cancer" | "Leo" | "Virgo" | "Libra" | "Scorpio" | "Sagittarius" | "Capricorn" | "Aquarius" | "Pisces",
  degree: venus.degree,
  house: venus.house,
  isRetrograde: venus.retrograde,
  nakshatra: venus.nakshatra,
  nakshatraPada: venus.pada,
});
console.log("Rudraksha recommendation:", JSON.stringify(rudraksha, null, 2));
