// Check what may apply: your answers are compared with each program's documented terms by the deterministic engine in src/engine.
// Everything runs in this browser. Answers live in component state only (never stored, never sent, never in the address).
import { useEffect, useMemo, useState } from "react";
import { ExternalLink, Plus, Check } from "lucide-react";
import { match, alternatives, normalizeMedication } from "../engine/index.js";
import { CATALOG, FPL, US_STATES, byProgramId, isVerified, legacyIdOf, medsLabel, verificationBadge } from "../data/catalog.js";
import { SearchBox } from "./ui.jsx";
import { linkTo } from "./lib.js";
import { usePlan } from "./plan/usePlan.js";
import { addToPlan, removeFromPlan } from "./plan/store.js";
import { setLastMatch } from "./plan/session.js";
import { SCENARIOS, EXAMPLES, DEMO } from "../demo/mode.js";

const INSURANCE = [
  ["", "Prefer not to say"], ["commercial", "Insurance through an employer or a private plan"], ["medicare", "Medicare"], ["medicaid", "Medicaid"],
  ["other_government", "Other government coverage (VA, TRICARE and similar)"], ["uninsured", "No insurance"], ["underinsured", "Insurance, but it doesn’t cover this medication well"],
];
const NEEDS = [["", "Any kind of help"], ["copay_card", "Lower my copay"], ["manufacturer_pap", "Free medication from the maker"], ["bridge_supply", "A short-term supply"]];
const GROUPS = [
  ["potential_match", "May match", "Nothing in the program’s documented terms conflicts with your answers. Confirm the details with the program."],
  ["needs_info", "Needs more information", "The terms depend on something you left blank. Fill it in, or ask the program."],
  ["unverified", "Terms not verified", DEMO ? "This fictional program has no terms filled in, which is how the tool shows an incomplete record. For a real program, check its terms with the program before relying on this." : "We haven’t confirmed this program’s eligibility terms against its official page. Check them with the program before relying on this."],
  ["funding_unavailable", "Funding closed or waitlisted", "The program reports that it isn’t accepting new people right now."],
  ["conflict", "Conflicts with your answers", "A documented term doesn’t fit what you entered. Programs can make exceptions: confirm with them."],
];
const RULE_LABEL = { medication: "Medication", condition: "Condition", query: "Your search", need: "Type of help", insurance: "Insurance", income: "Income", geography: "Where you live", funding: "Funding", source: "Source" };
const OUTCOME_LABEL = { satisfied: "Fits", conflict: "Doesn’t fit", missing_info: "Needs your answer", unverified: "Not verified", not_applicable: "Not applicable" };
const ALT_WHY = {
  same_medication: "Another program that lists the same medication.",
  condition_fund: "A charity or fund that helps with this condition. Funds open and close, so check availability.",
  related_need: "Help with costs around treatment (travel, lodging or insurance premiums).",
};
const DEMOS = SCENARIOS;

function ResultCard({ r, p, plan }) {
  const inPlan = plan.programIds.includes(p.id);
  const verified = isVerified(p);
  const legacy = legacyIdOf(p);
  return (
    <li className="mx-card">
      <div className="mx-card-head">
        <div>
          <h3 translate="no">{p.name}</h3>
          <p className="mx-sub"><span translate="no">{p.sponsor.name}</span> · <span translate="no">{medsLabel(p)}</span></p>
        </div>
        <span className={`mx-badge ${verified ? "ok" : ""}`}>{verificationBadge(p)}</span>
      </div>
      <ul className="mx-checks" aria-label="How your answers compare with this program">
        {r.checks.filter(c => !["source"].includes(c.rule)).map((c, i) => (
          <li key={i} className={`mx-check ${c.outcome}`}>
            <b>{RULE_LABEL[c.rule] || c.rule}: {OUTCOME_LABEL[c.outcome]}.</b> {c.detail}
            {c.evidence && <details className="mx-ev"><summary>Program text</summary><q>{c.evidence}</q>{c.source && <> <a href={c.source} target="_blank" rel="noopener noreferrer">source</a></>}</details>}
          </li>
        ))}
      </ul>
      {r.confirm.length > 0 && <p className="mx-confirm"><b>Confirm with the program:</b> {r.confirm.join(" ")}</p>}
      <div className="mx-actions">
        {p.application.url && <a className="m-btn m-btn-primary" href={p.application.url} target="_blank" rel="noopener noreferrer">Official program site <ExternalLink size={14} aria-hidden="true" /></a>}
        {legacy && <a className="m-btn m-btn-line" href={`#programs?id=${legacy}`}>Program details</a>}
        <button type="button" className={`m-btn ${inPlan ? "m-btn-line" : "m-btn-line"}`} aria-pressed={inPlan} onClick={() => (inPlan ? removeFromPlan(p.id) : addToPlan(p.id))}>
          {inPlan ? <><Check size={14} aria-hidden="true" /> In your plan</> : <><Plus size={14} aria-hidden="true" /> Add to plan</>}
        </button>
      </div>
    </li>
  );
}

export function Eligibility({ go, params }) {
  const demo = DEMOS[params?.demo];
  const [q, setQ] = useState(demo?.q || "");
  const [committed, setCommitted] = useState(demo?.q || "");
  const [insurance, setInsurance] = useState(demo?.insurance || "");
  const [state, setState] = useState(demo?.state || "");
  const [size, setSize] = useState(demo?.size || "");
  const [income, setIncome] = useState(demo?.income || "");
  const [need, setNeed] = useState("");
  const plan = usePlan();

  const profile = useMemo(() => {
    const text = committed.trim();
    const med = text ? normalizeMedication(text, CATALOG) : null;
    const prof = { insurance: insurance || "unknown", state: state || undefined, need: need || undefined };
    if (text) { if (med?.matched) prof.medication = text; else prof.query = text; }
    if (size) prof.householdSize = Number(size);
    if (income !== "") prof.annualIncome = Number(income);
    return { prof, med };
  }, [committed, insurance, state, size, income, need]);

  const { results, alts } = useMemo(() => {
    const opts = { fpl: FPL };
    const res = profile.prof.medication || profile.prof.query ? match(profile.prof, CATALOG, opts) : [];
    return { results: res, alts: res.length || profile.prof.medication ? alternatives(profile.prof, CATALOG, res, opts) : [] };
  }, [profile]);
  useEffect(() => { setLastMatch(results); }, [results]);   // in memory only, for the plan page

  const grouped = GROUPS.map(([k, title, note]) => [k, title, note, results.filter(r => r.classification === k)]).filter(g => g[3].length);
  const searched = Boolean(committed.trim());
  return (
    <div className="m-page">
      <section className="m-ph m-ph-tight">
        <div className="m-ph-in">
          <h1>Check what may apply to you</h1>
          <p className="m-ph-lead">Search a medication or condition, add what you’re comfortable sharing, and see which programs’ published terms fit. Everything is worked out in your browser: your answers aren’t sent, saved or put in the address. Programs decide eligibility, not CureAid.</p>
        </div>
      </section>
      <div className="m-elig mx-wrap">
        <SearchBox value={q} onChange={setQ} onPick={(s) => { setQ(s.label); setCommitted(s.label); }} onSubmit={(t) => setCommitted(t)} label="Medication or condition" placeholder={`e.g. ${EXAMPLES.med}, or ${EXAMPLES.cond}`} button="Check" />
        <fieldset className="mx-fields">
          <legend>Optional: narrow it down</legend>
          <div className="mx-grid">
            <label>Insurance<select value={insurance} onChange={e => setInsurance(e.target.value)}>{INSURANCE.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
            <label>State<select value={state} onChange={e => setState(e.target.value)}><option value="">Prefer not to say</option>{US_STATES.map(s => <option key={s}>{s}</option>)}</select></label>
            <label>People in your household<input type="number" inputMode="numeric" min="1" max="20" value={size} onChange={e => setSize(e.target.value)} /></label>
            <label>Yearly household income (US$)<input type="number" inputMode="numeric" min="0" value={income} onChange={e => setIncome(e.target.value)} /></label>
            <label>What kind of help<select value={need} onChange={e => setNeed(e.target.value)}>{NEEDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
          </div>
          <p className="mx-hint">Leave anything blank. Income is compared with U.S. federal poverty guidelines ({FPL.year}) only when a program states an income limit.</p>
        </fieldset>

        <p className="mx-demo">Try a fictional example: {Object.entries(DEMOS).map(([k, d]) => <a key={k} {...linkTo(go, "eligibility", { demo: k })}>{d.label.split(":")[0]}</a>)}</p>

        <div aria-live="polite">
          {searched && profile.med && !profile.med.matched && profile.med.candidates && <p className="mx-note">“{committed}” could be more than one medication: {profile.med.candidates.join(", ")}. Pick one from the suggestions.</p>}
          {searched && <h2 className="mx-count">{results.length} program{results.length === 1 ? "" : "s"} found for “{committed.trim()}”</h2>}
          {searched && results.length === 0 && <p className="mx-note">No programs matched that search. Check the spelling, or try the generic name or the condition.</p>}
        </div>
        {grouped.map(([k, title, note, rs]) => (
          <section key={k} className={`mx-group mx-g-${k}`} aria-labelledby={`g-${k}`}>
            <h2 id={`g-${k}`}>{title} <span>({rs.length})</span></h2>
            <p className="mx-gnote">{note}</p>
            <ul className="mx-list">{rs.map(r => <ResultCard key={r.programId} r={r} p={byProgramId(r.programId)} plan={plan} />)}</ul>
          </section>
        ))}
        {alts.length > 0 && (
          <section className="mx-group" aria-labelledby="g-alts">
            <h2 id="g-alts">Other places that may help <span>({alts.length})</span></h2>
            <p className="mx-gnote">These aren’t suggestions to change your treatment. They’re other sources of financial help, shown with the reason.</p>
            <ul className="mx-list">
              {alts.slice(0, 8).map(a => { const p = byProgramId(a.programId); return (
                <li key={a.programId} className="mx-card mx-alt">
                  <h3 translate="no">{p.name}</h3>
                  <p className="mx-sub">{ALT_WHY[a.reason]} {a.detail}</p>
                  <div className="mx-actions">{p.application.url && <a className="m-btn m-btn-line" href={p.application.url} target="_blank" rel="noopener noreferrer">Official site <ExternalLink size={14} aria-hidden="true" /></a>}
                    <button type="button" className="m-btn m-btn-line" onClick={() => addToPlan(p.id)}><Plus size={14} aria-hidden="true" /> Add to plan</button></div>
                </li>); })}
            </ul>
          </section>
        )}
        {plan.programIds.length > 0 && <p className="mx-planbar"><a className="m-btn m-btn-primary" {...linkTo(go, "plan")}>View your plan ({plan.programIds.length})</a></p>}
        <p className="mx-legal">Informational only. CureAid isn’t a healthcare provider, doesn’t decide eligibility and can’t promise funding, savings or approval. Apply only on the program’s own site.</p>
      </div>
    </div>
  );
}
