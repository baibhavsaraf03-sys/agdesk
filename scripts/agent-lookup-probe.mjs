// Prints what the analyst's LOOKUP would add for a few sample questions (run on GitHub: Actions -> Analyst lookup probe).
import { lookupCountries, countriesIn } from "../lib/agent-facts.mjs";
const qs = process.argv.slice(2).length ? process.argv.slice(2) : [
  "how many palestinian people are remaining in the region of palestine",
  "what is palestines current economic output",
  "okay and what is the current economic output of nepal",
  "how has hong kong been performing this past year",
  "how has the middle east been performing"
];
for (const q of qs) {
  console.log(`\nQ: ${q}\n  countries: ${countriesIn([q]).join(", ") || "none"}`);
  console.log((await lookupCountries([q], null)) || "  (no lookup)");
}
