#!/usr/bin/env node
// Prints what the engine returns for the five fictional scenarios on the fictional dataset, so the evaluation guide can be checked against
// the software. Uses the same profile rules as the Eligibility page.
import { readFileSync } from "node:fs";
import { match, alternatives, normalizeMedication } from "../../src/engine/index.js";

const cat = JSON.parse(readFileSync("data/demo/programs.app.json", "utf8")).programs;
const fpl = JSON.parse(readFileSync("src/engine/data/fpl-guidelines.json", "utf8"));
export const SCENARIOS = { A: ["Zentrava", "commercial", "TX", 3, 62000], B: ["psoriasis", "medicare", "OH", 1, 28000], C: ["brevinx", "uninsured", "NJ", 4, 52000], D: ["asthma", "underinsured", "TX", 2, 40000], E: ["Veltrix", "commercial", "", 2, 70000] };
export function run([q, insurance, state, size, income]) {
  const med = normalizeMedication(q, cat); const prof = { insurance, state: state || undefined, householdSize: size, annualIncome: income };
  if (med.matched) prof.medication = q; else prof.query = q;
  const results = match(prof, cat, { fpl });
  return { med, results, alts: alternatives(prof, cat, results, { fpl }) };
}
if (process.argv[1].endsWith("print-scenarios.mjs")) {
  for (const [k, s] of Object.entries(SCENARIOS)) {
    const { med, results, alts } = run(s);
    console.log(`\n== Scenario ${k}: "${s[0]}", ${s[1]}, ${s[2] || "no state"}, household ${s[3]}, $${s[4]} | medication matched: ${med.matched}${med.matched ? ` via ${med.via} -> ${med.brand}` : ""}`);
    for (const r of results) console.log("  ", r.classification.padEnd(20), r.programId.padEnd(32), r.checks.filter(c => ["insurance", "income", "geography", "funding"].includes(c.rule)).map(c => c.rule[0] + ":" + c.outcome).join(" "), r.missing.length ? "missing:" + r.missing : "");
    for (const a of alts) console.log("    alternative", a.reason.padEnd(15), a.programId);
  }
}
