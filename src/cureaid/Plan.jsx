// Your plan: the programs you chose, each with what its official page says, a checklist and your own progress marks.
// Built in this browser from the bundled catalog. Print or save as PDF with the browser. Nothing is uploaded.
import { Printer, Trash2, ExternalLink } from "lucide-react";
import { byProgramId, isVerified, medsLabel, phoneView, statusText, verificationBadge } from "../data/catalog.js";
import { linkTo } from "./lib.js";
import { DEMO } from "../demo/mode.js";
import { usePlan } from "./plan/usePlan.js";
import { PROGRESS, removeFromPlan, setProgress, setPersist, clearPlan } from "./plan/store.js";
import { getLastMatch } from "./plan/session.js";

const PROGRESS_LABEL = { not_started: "Not started", preparing: "Preparing documents", contacted: "Contacted the program", started: "Application started", submitted: "Application submitted", decision: "Decision received" };
const ASK = [
  "Is funding open right now, and is there a waitlist?",
  "Do you accept my type of insurance, and does my household’s income fit?",
  "What documents do you need from me, and how do I send them?",
  "How long does a decision usually take, and how will you contact me?",
  "Does the benefit end or need renewing, and when?",
];
const list = (a) => (a && a.length ? a.join(", ").replace(/_/g, " ") : "none listed");

function RuleLine({ label, rule, p, field }) {
  if (!rule) return null;
  const detail = rule.accepts || rule.excludes ? `Accepts: ${list(rule.accepts)}. Doesn’t accept: ${list(rule.excludes)}.` : rule.type === "fpl_percent" ? `Income limit: ${rule.fplPercent}% of the federal poverty level.` : rule.type === "none" ? "No income limit stated." : rule.type === "absolute" ? `Income limit: $${rule.annualMax}.` : rule.scope ? `Area: ${rule.scope === "us" ? "United States" : rule.scope}.` : "";
  return <li><b>{label}:</b> {detail || "Not stated."} <em>{statusText(p, field, rule.status)}.</em></li>;
}

export function Plan({ go }) {
  const plan = usePlan();
  const results = getLastMatch() || [];
  const progs = plan.programIds.map(byProgramId).filter(Boolean);
  const today = new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
  return (
    <div className="m-page">
      <article className="m-article mx-plan">
        <h1>Your plan</h1>
        <p className="m-article-lead">The programs you chose, {DEMO ? "with its phone number and what to ask" : "with the official link and what to ask"}. It’s built in your browser and isn’t uploaded anywhere. Progress marks are your own notes; CureAid can’t see or confirm them.</p>
        <p className="mx-print-only">Prepared {today} on CureAid. Informational only, not a guarantee of eligibility, funding or approval. Confirm everything with each program.</p>
        {progs.length === 0 ? (
          <div className="mx-empty"><p>Your plan is empty. Add programs from your results.</p><a className="m-btn m-btn-primary" {...linkTo(go, "eligibility")}>Check what may apply</a></div>
        ) : (
          <>
            <div className="mx-actions mx-noprint">
              <button type="button" className="m-btn m-btn-primary" onClick={() => window.print()}><Printer size={14} aria-hidden="true" /> Print or save as PDF</button>
              <button type="button" className="m-btn m-btn-line" onClick={() => clearPlan()}><Trash2 size={14} aria-hidden="true" /> Clear plan</button>
            </div>
            <label className="mx-persist mx-noprint"><input type="checkbox" checked={plan.persist} onChange={e => setPersist(e.target.checked)} /> Keep this plan on this device after I close the tab. <span>Only program names and your progress marks are saved here, never your answers. Anyone using this browser could see them.</span></label>
            <ol className="mx-planlist">
              {progs.map(p => {
                const r = results.find(x => x.programId === p.id);
                const docs = p.application.documents || [];
                return (
                  <li key={p.id} className="mx-card">
                    <div className="mx-card-head"><div><h2 translate="no">{p.name}</h2><p className="mx-sub"><span translate="no">{p.sponsor.name}</span> · <span translate="no">{medsLabel(p)}</span></p></div>
                      <span className={`mx-badge ${isVerified(p) ? "ok" : ""}`}>{verificationBadge(p)}</span></div>
                    {r && <p className="mx-why"><b>Why it may match:</b> {r.checks.filter(c => c.outcome === "satisfied" && c.rule !== "source").map(c => c.detail).join(" ") || "It lists your search."}</p>}
                    <p><b>{DEMO ? "Where to apply:" : "Apply only here:"}</b> {p.application.url ? <a href={p.application.url} target="_blank" rel="noopener noreferrer">{p.application.url} <ExternalLink size={13} aria-hidden="true" /></a> : (DEMO ? "No link: this program is fictional." : "No official link on file.")}{(() => { const ph = phoneView(p); return ph.number ? <> · Phone <b>{ph.number}</b>{ph.hours && <> ({ph.hours})</>} <em>{ph.note}.</em></> : ph.note ? <> · <em>{ph.note}</em></> : null; })()}</p>
                    <ul className="mx-rules"><RuleLine label="Insurance" rule={p.rules.insurance} p={p} field="insurance" /><RuleLine label="Income" rule={p.rules.income} p={p} field="income" /><RuleLine label="Area" rule={p.geography} p={p} field="geography" />
                      <li><b>Funding:</b> {p.funding.status === "unknown" ? "Unknown. Ask whether the program is open." : p.funding.status}.</li></ul>
                    <h3>Documents</h3>
                    {docs.length ? <ul className="mx-docs">{docs.map((d, i) => <li key={i}>{d.item} <em>({d.status === "official" ? "read on the official page, not yet reviewed" : "mentioned in our earlier text, not confirmed"})</em></li>)}</ul>
                      : <p className="mx-sub">We haven’t confirmed which documents this program asks for. Ask them (see the questions below) before gathering anything.</p>}
                    <p className="mx-sub">For the steps and forms, use the program’s own site and phone line above.</p>
                    <label className="mx-prog mx-noprint">My progress (your own note)
                      <select value={plan.progress[p.id] || "not_started"} onChange={e => setProgress(p.id, e.target.value)}>{PROGRESS.map(s => <option key={s} value={s}>{PROGRESS_LABEL[s]}</option>)}</select></label>
                    <p className="mx-print-only">Progress: {PROGRESS_LABEL[plan.progress[p.id] || "not_started"]} (self-reported)</p>
                    <button type="button" className="m-btn m-btn-line mx-noprint" onClick={() => removeFromPlan(p.id)}>Remove</button>
                  </li>
                );
              })}
            </ol>
            <section><h2>Questions to ask any program</h2><ul className="m-dots">{ASK.map(t => <li key={t}>{t}</li>)}</ul></section>
            <p className="mx-legal">Limits: this plan is informational. CureAid doesn’t apply for you, collect documents or know your outcome. Terms change; the program’s own website and phone line are the authority.</p>
          </>
        )}
      </article>
    </div>
  );
}
