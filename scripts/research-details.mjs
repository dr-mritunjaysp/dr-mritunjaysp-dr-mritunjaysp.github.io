/**
 * Writes public/data/research-details.json: what the official page of each call says, for the opened call on /research-calls.
 * A page is read once, when its call is new. node scripts/research-details.mjs [most pages for each source] [minutes]
 */
import { readFileSync, writeFileSync } from "node:fs";
import { addDetails } from "./calls/details.mjs";

const data = (name) => new URL(`../public/data/${name}.json`, import.meta.url);
const read = (name, otherwise) => {
  try {
    return JSON.parse(readFileSync(data(name), "utf8"));
  } catch {
    return otherwise;
  }
};

const [limit = 40, minutes = 6] = process.argv.slice(2).map(Number);
const { items } = read("research-calls");
// Springer turns GitHub's machines away, and Grants.gov is read only there.
const skip = [process.env.GITHUB_ACTIONS ? "springer" : "grants-gov"];
const details = await addDetails(items, read("research-details", {}), { limit, skip, stopAt: Date.now() + minutes * 60_000 });
const lines = Object.keys(details).sort().map((id) => `${JSON.stringify(id)}: ${JSON.stringify(details[id])}`);
writeFileSync(data("research-details"), `{\n${lines.join(",\n")}\n}\n`);
console.log(`${lines.length} calls with details`);
