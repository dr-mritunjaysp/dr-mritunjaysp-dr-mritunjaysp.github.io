/**
 * Turns every formula in app/blockchain/maths into MathML, so that the browser needs no maths library.
 * Run after changing a formula:  npm install --no-save temml && node scripts/blockchain-formulas.mjs
 * The font public/fonts/stix-two-math-subset.woff2 holds only the signs in use. A new sign needs a new subset of STIX Two Math (pyftsubset).
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import temml from "temml";
import { formulasIn } from "../app/blockchain/markup.ts";

const folder = new URL("../app/blockchain/maths/", import.meta.url);
const out = {};
for (const file of readdirSync(folder).filter((name) => name.endsWith(".ts")).sort()) {
  const texts = Object.values(await import(new URL(file, folder)).then((module) => Object.values(module)[0]));
  for (const { key, tex, display } of texts.flatMap(formulasIn)) {
    out[key] = temml.renderToString(tex, { displayMode: display, throwOnError: true });
  }
}
writeFileSync(new URL("../app/blockchain/formulas.json", import.meta.url), `${JSON.stringify(out, null, 0).replaceAll('","', '",\n"')}\n`);
console.log(Object.keys(out).length, "formulas,", readFileSync(new URL("../app/blockchain/formulas.json", import.meta.url)).length, "bytes");
