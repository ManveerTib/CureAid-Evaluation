// CureAid program data for the Programs, Home and Help pages.
// ONE source: the structured catalog (data/programs.app.json, built by scripts/data/build-dataset.mjs), the same data the
// matching engine, the plan and the comparison page read. Nothing here comes from the original record files any more.
//
// Each page-facing record is one medication of one program. Contact details and costs are shown only as their status allows:
//   phone: shown when it matches the official page, or flagged "not confirmed"; never shown when the two sources disagree.
//   cost:  shown only when it matches the official-page read; otherwise left out ("see the program").
import { CATALOG, DATA_DATE } from "./catalog.js";
import { DEMO } from "../demo/mode.js";

export const TERMS_CHECKED = null;     // there is no dataset-wide "checked" date any more; each program shows its own
export const LINK_CHECKED = CATALOG.map(p => p.provenance.lastLinkCheck).filter(Boolean).sort().pop() || DATA_DATE.slice(0, 10);

export const plain = (p) => p.drugName.replace(/\s*\(.*\)\s*$/, "");
export const genericOf = (p) => (p.drugName.match(/\(([^)]+)\)/) || [])[1] || "";
export const hostOf = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };
export const hoursOf = (p) => (p.hours ? p.hours.replace(/(\w)-(\w)/g, "$1–$2") : "");
export const telOf = (p) => (p.phone || "").replace(/[^\d+]/g, "");
export const programShort = (p) => p.programName.split(" / ")[0];

// The leading price in a cost note that matched the official page. Null when there is none to show.
export function priceOf(note = "") {
  if (/^free\b/i.test(note)) return { label: "Listed as", value: "Free", unit: "", amount: 0 };
  const m = note.match(/^(as (?:low|little) as\s+)?(\$[\d,]+(?:\s*(?:to|-)\s*\$[\d,]+)?)/i);
  if (!m) return null;
  const unit = (note.slice(m[0].length, m[0].length + 32).match(/(?:\/|per\s+)(month|dose|injection|infusion|treatment|prescription|administration|fill)/i) || [])[1];
  const amount = Number((m[2].match(/\$([\d,]+)/) || [])[1]?.replace(/,/g, "")) || 0;
  return { label: m[1] ? "As low as" : "Listed cost", value: m[2].replace(/\s*-\s*/, "–"), unit: unit ? `/${unit.toLowerCase()}` : "", amount };
}
export const capOf = (p) => (priceOf(p.costNote) && p.cap) || "";
export const priceValue = (p) => { const h = priceOf(p.costNote); return h ? h.amount : Infinity; };

const TYPE_LABEL = { copay_card: "Copay card", manufacturer_pap: "Free medication", bridge_supply: "Bridge supply" };

// How a page should word a value's status.
export const CONTACT_NOTE = {
  matches_official: "",
  official_only: "Read from the program’s page; not yet reviewed.",
  unconfirmed: "Not confirmed. Check the official site first.",
  conflict: "",
  none: "",
};

const ruleLines = (p) => {
  const ins = p.rules.insurance, inc = p.rules.income, geo = p.geography;
  const tag = (r) => (r.status === "official" ? "read on the official page, not yet reviewed" : r.status === "extracted" ? "from our earlier text, not confirmed" : "not stated");
  const list = (a) => a.join(", ").replace(/_/g, " ");
  const out = [];
  if (ins.status !== "unknown" && (ins.accepts.length || ins.excludes.length)) out.push(`Insurance${ins.accepts.length ? `: accepts ${list(ins.accepts)}` : ""}${ins.excludes.length ? `; doesn’t accept ${list(ins.excludes)}` : ""} (${tag(ins)}).`);
  else out.push("Insurance rules: not confirmed. Ask the program which insurance it accepts.");
  if (inc.status === "official" && inc.type !== "unknown") out.push(inc.type === "fpl_percent" ? `Income: up to ${inc.fplPercent}% of the federal poverty level (${tag(inc)}).` : inc.type === "absolute" ? `Income: up to $${Number(inc.annualMax).toLocaleString("en-US")} (${tag(inc)}).` : `Income: no limit stated (${tag(inc)}).`);
  else out.push("Income limits: not confirmed. Ask the program.");
  if (geo.status !== "unknown") out.push(`Where: ${geo.scope === "us" ? "United States" : geo.scope}${geo.territories?.length ? `, plus ${geo.territories.join(", ")}` : ""}${geo.includesDC === true ? ", including Washington, DC" : geo.includesDC === false ? ", not Washington, DC" : ""}${geo.territoryNote ? `. The page also mentions territories without naming them` : ""} (${tag(geo)}).`);
  return out;
};

function toRecord(p, m) {
  const app = { ...p.application, ...(m.application || {}) };
  const cost = m.assistance || p.assistance;
  const costNote = cost.status === "official" && (cost.published || cost.cap) ? [cost.published, cost.cap].filter(Boolean).join("; ") : "";
  const phoneOk = app.phone && app.phoneStatus !== "conflict";
  const hoursOk = app.hours && app.hoursStatus !== "conflict";
  const status = p.provenance.lastLinkStatus;
  const link = status === "broken" ? { url: app.copayUrl || null, kind: app.copayUrl ? "program" : null, status: app.copayUrl ? "unchecked" : "broken" }
    : status === "root" ? { url: app.rootUrl || app.url, kind: "site", status: "root" }
    : { url: app.url, kind: "program", status: status === "ok" ? "ok" : "unchecked" };
  const types = p.categories.map(c => TYPE_LABEL[c]).filter(Boolean);
  return {
    id: m.legacyId, programId: p.id,
    drugName: m.generic ? `${m.brand} (${m.generic})` : m.brand,
    manufacturer: p.sponsor.name, conditions: m.conditions?.length ? m.conditions : p.conditions, specialty: p.specialty || "",
    programName: p.name,
    phone: phoneOk ? app.phone : "", phoneStatus: app.phoneStatus || "none",
    phoneNote: DEMO ? "Fictional number for demonstration only. Do not call." : app.phoneStatus === "conflict" ? "We found two different phone numbers and haven’t confirmed which is right, so none is shown. Use the official site." : CONTACT_NOTE[app.phoneStatus] || "",
    hours: hoursOk ? app.hours : "",
    costNote, cap: cost.status === "official" ? cost.cap || "" : "",
    types, link,
    verified: p.provenance.lastSubstantiveVerification || null,
    verifiedLabel: DEMO ? "Fictional demonstration program" : p.provenance.humanReview ? "Confirmed by a reviewer" : p.provenance.lastSubstantiveVerification ? "Read on the official page, not yet reviewed" : "Not verified",
    termsLines: ruleLines(p),
  };
}

export const PROGRAMS = CATALOG.flatMap(p => p.medications.map(m => toRecord(p, m)));
export const byId = (id) => PROGRAMS.find(p => String(p.id) === String(id));
export const STATS = {
  programs: CATALOG.length,
  medications: PROGRAMS.length,
  makers: new Set(CATALOG.map(p => p.sponsor.id)).size,
};
// Kept for Programs/Help wording that asks for a count of "programs": a medication is what people search for.
export const GENERAL_STEPS = [
  "Open the official program site or call the number on this page.",
  "Ask which form to fill in, and which part your doctor’s office completes.",
  "Have your insurance card, prescription details and, for free-medication programs, proof of household income.",
  "Ask how you’ll hear about the decision and who to call if it’s delayed.",
];

// Conditions people search for, grouped in plain language from each program's specialty.
export const CONDITION_GROUPS = [
  ["cancer", "Cancer", /oncology/i], ["neuro", "Brain & nerves", /neurology/i], ["skin", "Skin", /dermatology/i],
  ["joints", "Joints & arthritis", /rheumatology/i], ["lungs", "Lungs & asthma", /pulmonology|allergy|respiratory/i],
  ["heart", "Heart & blood vessels", /cardiology|vascular/i], ["blood", "Blood & kidneys", /hematology|nephrology/i],
  ["gut", "Digestive", /gastroenterology/i], ["eyes", "Eyes", /ophthalmology/i], ["diabetes", "Diabetes & weight", /endocrinology|diabetes|metabolic disease/i],
  ["rare", "Rare diseases", /rare disease|metabolic|genetic/i],
].map(([key, label, re]) => ({ key, label, programs: PROGRAMS.filter(p => re.test(p.specialty)) })).filter(g => g.programs.length);

// Type-ahead: medications, generics and conditions, each with the records it leads to (a listed cost first, then by name).
const byPrice = (a, b) => priceValue(a) - priceValue(b) || plain(a).localeCompare(plain(b));
const SUGG = (() => {
  const m = new Map();
  const add = (key, item, p) => { if (!m.has(key)) m.set(key, { ...item, key, programs: [] }); if (!m.get(key).programs.includes(p)) m.get(key).programs.push(p); };
  PROGRAMS.forEach(p => {
    add(plain(p).toLowerCase(), { kind: "Medication", label: plain(p), sub: programShort(p) }, p);
    const g = genericOf(p); if (g) add(g.toLowerCase(), { kind: "Generic", label: g, sub: `Generic name of ${plain(p)}` }, p);
    p.conditions.forEach(c => add(c.toLowerCase(), { kind: "Condition", label: c }, p));
  });
  const all = [...m.values()]; all.forEach(s => s.programs.sort(byPrice)); return all;
})();
const RANK = { Medication: 0, Generic: 1, Condition: 2 };
export function suggest(q, n = 6) {
  const t = q.trim().toLowerCase();
  if (t.length < 2) return [];
  return SUGG.filter(s => s.key.includes(t))
    .sort((a, b) => (b.key.startsWith(t) - a.key.startsWith(t)) || RANK[a.kind] - RANK[b.kind] || a.label.length - b.label.length)
    .slice(0, n);
}
// Programs for free text: exact suggestion first, else any field match (drug, generic, program, maker, condition).
export function search(q) {
  const t = q.trim().toLowerCase();
  if (!t) return [];
  const exact = SUGG.find(s => s.key === t);
  if (exact) return exact.programs;
  return PROGRAMS.filter(p => [p.drugName, p.programName, p.manufacturer, ...p.conditions].some(f => f.toLowerCase().includes(t))).sort(byPrice);
}
// Same condition, allowing for wording differences ("Atopic Dermatitis" ⊂ "Moderate-to-Severe Atopic Dermatitis (Eczema)").
export function forCondition(condition) {
  const k = condition.toLowerCase().replace(/\s*\(.*\)\s*$/, "");
  return PROGRAMS.filter(p => p.conditions.some(c => { const x = c.toLowerCase().replace(/\s*\(.*\)\s*$/, ""); return x.includes(k) || k.includes(x); })).sort(byPrice);
}

export const INSURANCE = [
  ["commercial", "Insurance through work or the marketplace", "Also called commercial or private insurance"],
  ["medicare", "Medicare", "Including Medicare Advantage and Part D"],
  ["medicaid", "Medicaid", "State coverage based on income"],
  ["none", "No insurance", "You pay for prescriptions yourself"],
  ["unsure", "Not sure", "We’ll show what to ask"],
];
