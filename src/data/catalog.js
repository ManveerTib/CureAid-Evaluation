// Structured catalog (data/programs.json, built by scripts/data/build-dataset.mjs) for the matching engine and plan.
// Everything here is read-only and bundled; nothing is fetched at runtime.
import data from "../../data/programs.app.json";   // slim copy: no quotes, notes, history or review items
import fpl from "../engine/data/fpl-guidelines.json";
import { DEMO } from "../demo/mode.js";

export const CATALOG = data.programs;
export const DATA_VERSION = data.dataVersion;
export const GENERATED_AT = data.generatedAt;
export const DATA_DATE = data.generatedAt;
export const FPL = fpl;
export const byProgramId = (id) => CATALOG.find((p) => p.id === id);
/** Old numeric ids (#programs?id=12) still resolve. */
export const byLegacyId = (n) => CATALOG.find((p) => (p.legacyIds || []).includes(Number(n)));
export const isVerified = (p) => Boolean(p?.provenance?.lastSubstantiveVerification);
export const legacyIdOf = (p) => (p.legacyIds || [])[0];
export const medsLabel = (p) => p.medications.map((m) => m.brand).join(", ");
export const US_STATES = "AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY".split(" ");

// One wording for how sure we are, used by every page. Nothing is called "confirmed" unless a person confirmed it.
export const statusText = (p, field, status) =>
  DEMO ? "Fictional demonstration value"
    : p.provenance.humanReview?.fields?.includes(field) ? "Confirmed by a reviewer"
    : status === "official" ? "Read on the official page; not yet reviewed by a person"
    : status === "extracted" ? "From our earlier text; not confirmed"
    : "Not stated or not checked";

// A phone number as it may be shown: never when our two sources disagreed, and labelled unless it is confirmed.
export function phoneView(p, med) {
  if (DEMO) { const a0 = { ...p.application, ...((med && p.medications.find(m => m.brand === med)?.application) || {}) }; return { number: a0.phone || "", note: "Fictional number for demonstration only. Do not call.", hours: a0.hours || "" }; }
  const a = { ...p.application, ...((med && p.medications.find(m => m.brand === med)?.application) || {}) };
  if (a.phoneStatus === "conflict") return { number: "", note: "We found two different numbers and haven’t confirmed which is right. Use the official site." };
  if (!a.phone) return { number: "", note: "" };
  const note = a.phoneStatus === "human_confirmed" ? "Confirmed by a reviewer" : a.phoneStatus === "matches_official" ? "Matches the program’s page (not yet reviewed by a person)"
    : a.phoneStatus === "official_only" ? "From the program’s page; not yet reviewed" : "Not confirmed. Check the official site first.";
  return { number: a.phone, note, hours: a.hoursStatus === "conflict" ? "" : a.hours || "" };
}

// The short badge on each program.
export const verificationBadge = (p, long = true) => DEMO ? "Fictional program"
  : isVerified(p) ? (long ? `Official page read ${p.provenance.lastSubstantiveVerification}, not yet reviewed` : "Page read, unreviewed") : (long ? "Terms not verified" : "Not verified");
