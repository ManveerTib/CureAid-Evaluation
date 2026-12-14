#!/usr/bin/env node
// Builds the FICTIONAL dataset for the evaluation build: data/demo/programs.json (full records, validated against the production
// schema) and data/demo/programs.app.json (what the evaluation build ships). Fails if anything that looks like a real link,
// email address or real organization slips in. Never reads or writes the production data in data/.
import { writeFileSync } from "node:fs";
import { PROGRAMS, SPONSORS } from "../../data/demo/fictional-programs.mjs";
import { validateProgram } from "./schema.mjs";
import { appView } from "./app-view.mjs";

const NOTE = "Fictional demonstration value";
const DAY = "2026-12-13";
const FAKE_SOURCE = "https://example.invalid/fictional-demo-record";   // only in the internal full file (schema needs one); never shipped
const unknownIns = { accepts: [], excludes: [], status: "unknown", evidence: null, source: null };
const unknownInc = { type: "unknown", fplPercent: null, annualMax: null, householdBased: null, status: "unknown", evidence: null, source: null };
const income = (i) => i ? { type: i.type, fplPercent: i.fplPercent ?? null, annualMax: i.annualMax ?? null, householdBased: i.type === "none" ? null : (i.householdBased ?? false), status: "extracted", evidence: NOTE, source: null } : unknownInc;

const records = PROGRAMS.map((p) => {
  const legacy = [].concat(p.legacy);
  const meds = p.meds.map((m, i) => ({ brand: m.brand, generic: m.generic, conditions: m.conditions, legacyId: legacy[i] ?? legacy[0], ...(m.inc ? { rules: { income: income(m.inc) } } : {}) }));
  const conditions = p.conditions || [...new Set(p.meds.flatMap((m) => m.conditions))];
  const funded = p.funding !== "unknown";
  return {
    id: p.id, legacyIds: legacy, name: p.name, sponsor: SPONSORS[p.sponsor], categories: p.cats, medications: meds, conditions, ...(p.specialty ? { specialty: p.specialty } : {}),
    geography: p.geo ? { scope: p.geo.scope, states: p.geo.states, territories: null, status: "extracted", evidence: NOTE, source: null } : { scope: "unknown", states: [], territories: null, status: "unknown", evidence: null, source: null },
    rules: { insurance: p.ins ? { accepts: p.ins.accepts, excludes: p.ins.excludes, status: "extracted", evidence: NOTE, source: null } : unknownIns, income: income(p.inc), exclusions: [] },
    assistance: p.cost.published ? { summary: null, published: p.cost.published, cap: p.cost.cap, status: "official", source: FAKE_SOURCE } : { summary: null, published: null, cap: null, status: "unknown" },
    funding: { status: p.funding, checkedAt: funded ? DAY : null, source: funded ? FAKE_SOURCE : null },
    application: { url: null, copayUrl: null, rootUrl: null, phone: p.phone, hours: "Mon-Fri 9am-5pm ET (fictional)", steps: [], stepsStatus: "template", documents: [], phoneStatus: "matches_official", hoursStatus: "matches_official" },
    provenance: { sources: [], lastAutomatedCheck: null, lastLinkStatus: "unchecked", lastLinkCheck: null, lastDetectedChange: null, lastSubstantiveVerification: null, verificationMethod: "automated-extraction", confidence: "low", dataVersion: "0.0.1" },
    history: [{ date: DAY, change: "Fictional demonstration record. Not real, not verified, not for real decisions.", by: "scripts/demo/build-demo-data.mjs" }],
  };
});

const errors = records.flatMap((r) => validateProgram(r));
const ids = records.map((r) => r.id); if (new Set(ids).size !== ids.length) errors.push("duplicate program ids");
const legacy = records.flatMap((r) => r.legacyIds); if (new Set(legacy).size !== legacy.length || legacy.some((n) => n < 9000)) errors.push("legacy ids must be unique and start at 9000 so they can't collide with production");
const phones = records.map((r) => r.application.phone); if (phones.some((x) => !/^1-\d{3}-555-01\d\d$/.test(x))) errors.push("every phone must be in the reserved fictional 555-01xx range");

const app = { demo: true, dataVersion: "demo", generatedAt: "2026-12-13T00:00:00.000Z", counts: { programs: records.length, medications: records.reduce((n, r) => n + r.medications.length, 0), sponsors: new Set(records.map((r) => r.sponsor.id)).size, legacyIds: legacy.length }, programs: appView(records) };
const shipped = JSON.stringify(app);
if (/https?:\/\/|www\.|@[a-z0-9-]+\.[a-z]/i.test(shipped)) errors.push("the shipped dataset contains something that looks like a link or email address");
if (errors.length) { console.error("build-demo-data failed:\n  " + errors.join("\n  ")); process.exit(1); }

writeFileSync("data/demo/programs.json", JSON.stringify({ demo: true, programs: records }, null, 2) + "\n");
writeFileSync("data/demo/programs.app.json", shipped + "\n");
console.log(`demo dataset: ${records.length} fictional programs, ${app.counts.medications} fictional medications, ${app.counts.sponsors} fictional sponsors; no URLs; phones in the reserved 555-01xx range.`);
