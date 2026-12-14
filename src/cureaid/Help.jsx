// Help: a few dated guides, call preparation for a specific program, and an appeal-letter template.
import { useState } from "react";
import { ArrowLeft, ArrowUpRight, Check, ChevronRight, Copy, Printer } from "lucide-react";
import { GUIDES, RESOURCES, GUIDES_REVIEWED } from "../data/guides.js";
import { EXAMPLES, DEMO } from "../demo/mode.js";
import { byId, plain, programShort, hoursOf, telOf, hostOf, INSURANCE, suggest } from "../data/programs.js";
import { SearchBox, Checked } from "./ui.jsx";
import { linkTo } from "./lib.js";

export function Help({ go, params }) {
  return (
    <div className="m-page">
      <section className="m-ph m-ph-tight">
        <div className="m-ph-in">
          <h1>Help</h1>
          <p className="m-ph-lead">Short, plain-language guides to getting medication help, and two tools for the next step.</p>
          {params.from === "community" && <p className="m-callout">The community page has been retired. Its posts were examples, not real members. These guides cover the questions it was meant to answer.</p>}
        </div>
      </section>
      <div className="m-help">
        <section className="m-guides" aria-labelledby="h-guides">
          <h2 id="h-guides">Guides</h2>
          <ol>
            {GUIDES.map(g => (
              <li key={g.slug}>
                <a {...linkTo(go, "guide", { slug: g.slug })}>
                  <b>{g.title}</b><span>{g.summary}</span><small>{g.minutes} min read</small>
                  <ChevronRight size={18} aria-hidden="true" />
                </a>
              </li>
            ))}
          </ol>
          <Checked>{DEMO ? "General explainer text, not part of the fictional data" : `Guides reviewed ${GUIDES_REVIEWED}`}</Checked>
        </section>
        <aside className="m-tools" aria-labelledby="h-tools">
          <h2 id="h-tools">Tools</h2>
          <a className="m-tool" {...linkTo(go, "prepare")}>
            <b>Prepare for an enrollment call</b>
            <span>The program’s number, what to have ready, and what they’ll ask. Printable.</span>
            <ChevronRight size={18} aria-hidden="true" />
          </a>
          <a className="m-tool" {...linkTo(go, "appeal")}>
            <b>Draft an appeal letter</b>
            <span>A starting template for an insurance denial, for you and your doctor to complete.</span>
            <ChevronRight size={18} aria-hidden="true" />
          </a>
          <h2 className="m-tools-h2">Other places to get help</h2>
          <ul className="m-res-links">
            {RESOURCES.map(r => <li key={r.url}><a href={r.url} target="_blank" rel="noopener noreferrer"><b>{r.name}</b><span>{r.what}</span><ArrowUpRight size={15} aria-hidden="true" /><span className="sr-only"> (opens in a new tab)</span></a></li>)}
          </ul>
        </aside>
      </div>
    </div>
  );
}

export function Guide({ go, params }) {
  const g = GUIDES.find(x => x.slug === params.slug) || GUIDES[0];
  const i = GUIDES.indexOf(g), next = GUIDES[(i + 1) % GUIDES.length];
  return (
    <div className="m-page">
      <article className="m-article" aria-labelledby="g-title">
        <a className="m-back" {...linkTo(go, "help")}><ArrowLeft size={18} aria-hidden="true" />Help</a>
        <h1 id="g-title">{g.title}</h1>
        <p className="m-article-lead">{g.summary}</p>
        <Checked>{DEMO ? `General explainer text carried over from the real application. It is not part of the fictional data and is not advice. · ${g.minutes} min read` : `Reviewed ${g.reviewed} · ${g.minutes} min read`}</Checked>
        <div className="m-prose">
          {g.body.map((b, k) => typeof b === "string" ? <p key={k}>{b}</p>
            : b.h ? <h2 key={k}>{b.h}</h2>
            : b.list ? <ul key={k}>{b.list.map((t, n) => <li key={n}>{t}</li>)}</ul>
            : b.note ? <p key={k} className="m-callout">{b.note}</p> : null)}
        </div>
        {g.cta && <a className="m-btn m-btn-primary" {...linkTo(go, g.cta[1], g.cta[2])}>{g.cta[0]}<ChevronRight size={17} aria-hidden="true" /></a>}
        <section className="m-sources" aria-labelledby="g-src">
          <h2 id="g-src">Sources</h2>
          <ul>{g.sources.map(s => <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.name}<span className="sr-only"> (opens in a new tab)</span></a></li>)}</ul>
          <p>This guide is general information, not medical, legal or financial advice.</p>
        </section>
        <a className="m-next-guide" {...linkTo(go, "guide", { slug: next.slug })}><small>Next guide</small><b>{next.title}</b><ChevronRight size={18} aria-hidden="true" /></a>
      </article>
    </div>
  );
}

// ── Prepare for the call (replaces the old Call Coach) ──
const READY = [
  "Insurance card, front and back (if you have insurance)",
  "Prescription details: exact medication name, dose and how often",
  "Your doctor’s name, office phone and fax number",
  "Proof of household income, if applying for free medication (tax return, pay stubs or benefits letter)",
  "Photo ID and proof of address, if the program asks",
  "Paper and a pen for your case number and the name of the person you speak with",
];
const THEY_ASK = [
  "Your name, date of birth, address and phone",
  "Your insurance type and member details",
  "Your medication, dose and prescribing doctor",
  "Household size and yearly household income (for free-medication programs)",
  "Whether you already use another savings program",
];
const YOU_ASK = [
  "Which program fits my insurance: the copay card or free medication?",
  "What forms are needed, and what does my doctor’s office complete?",
  "How and when will I hear about the decision?",
  "Does my plan use a copay accumulator or maximizer, and does that change anything?",
  "When do I need to re-enroll?",
];

export function Prepare({ go, params, answers }) {
  const p = params.id ? byId(params.id) : null;
  const [q, setQ] = useState("");
  const [done, setDone] = useState({});
  const [useAnswers, setUseAnswers] = useState(false);
  const n = READY.filter((_, i) => done[i]).length;
  const hasAnswers = Boolean(answers.insurance || answers.condition);
  return (
    <div className="m-page">
      <article className="m-article m-prep">
        <a className="m-back" {...linkTo(go, p ? "programs" : "help", p ? { id: p.id } : undefined)}><ArrowLeft size={18} aria-hidden="true" />{p ? programShort(p) : "Help"}</a>
        <h1>Prepare for the call</h1>
        <p className="m-article-lead">Most programs enroll you by phone or online form. Ten minutes of preparation makes the call shorter and avoids a second one.</p>

        {!p ? (
          <div className="m-prep-pick">
            <SearchBox value={q} onChange={setQ} label="Which medication is the call about?" kinds={["Medication", "Generic"]} button="Choose" size="md"
              onPick={(s) => go("prepare", { id: s.programs[0].id }, { replace: true })}
              onSubmit={(t) => { const s = suggest(t, 1)[0]; if (s) go("prepare", { id: s.programs[0].id }, { replace: true }); }} />
            <p className="m-note-soft">Or keep reading for the general checklist.</p>
          </div>
        ) : (
          <section className="m-prep-prog" aria-label="Program to call">
            <div>
              <small>You’re calling</small>
              <b translate="no">{programShort(p)}</b>
              <span>for {plain(p)} · {p.manufacturer}</span>
            </div>
            <div className="m-prep-call">
              {telOf(p) && <a className="m-btn m-btn-primary" href={`tel:${telOf(p)}`}>{p.phone}</a>}
              {p.phoneNote && <span role="note">{p.phoneNote}</span>}
              <span>{hoursOf(p) || "Hours not listed"}</span>
              {p.link.url && <a href={p.link.url} target="_blank" rel="noopener noreferrer">{hostOf(p.link.url)}<ArrowUpRight size={14} aria-hidden="true" /><span className="sr-only"> (opens in a new tab)</span></a>}
            </div>
          </section>
        )}

        <section className="m-prep-sec" aria-labelledby="pr-ready">
          <div className="m-prep-h"><h2 id="pr-ready">Have these ready</h2><span aria-live="polite">{n} of {READY.length} ready</span></div>
          <ul className="m-check">
            {READY.map((t, i) => <li key={i}><label className={done[i] ? "on" : ""}><input type="checkbox" checked={Boolean(done[i])} onChange={e => setDone(d => ({ ...d, [i]: e.target.checked }))} /><span className="m-box" aria-hidden="true"><Check size={13} strokeWidth={3} /></span><span>{t}</span></label></li>)}
          </ul>
        </section>

        <div className="m-prep-cols">
          <section className="m-prep-sec"><h2>They’ll likely ask</h2><ul className="m-dots">{THEY_ASK.map(t => <li key={t}>{t}</li>)}</ul></section>
          <section className="m-prep-sec"><h2>Questions to ask them</h2><ul className="m-dots">{YOU_ASK.map(t => <li key={t}>{t}</li>)}</ul></section>
        </div>

        <section className="m-prep-sec" aria-labelledby="pr-script">
          <h2 id="pr-script">A simple way to start</h2>
          {hasAnswers && (
            <label className="m-toggle"><input type="checkbox" checked={useAnswers} onChange={e => setUseAnswers(e.target.checked)} /><span aria-hidden="true" />Use my answers from Eligibility (this page only)</label>
          )}
          <blockquote className="m-script">
            “Hi, I’m calling to enroll in {p ? programShort(p) : "your patient support program"}{p ? ` for ${plain(p)}` : ""}. My doctor has prescribed it{useAnswers && answers.condition ? ` for ${answers.condition}` : ""}.{" "}
            {useAnswers && answers.insurance && answers.insurance !== "unsure" ? `I have ${INSURANCE.find(x => x[0] === answers.insurance)[1].toLowerCase()}. ` : "I’d like to know which of your programs fits my insurance. "}
            Can you tell me what you need from me and from my doctor’s office?”
          </blockquote>
        </section>

        <p className="m-fine">CureAid doesn’t make calls or enroll you, and no one from CureAid joins the call. The program decides who qualifies.</p>
        <button type="button" className="m-btn m-btn-line" onClick={() => window.print()}><Printer size={17} aria-hidden="true" />Print this checklist</button>
      </article>
    </div>
  );
}

// ── Appeal letter: a template with blanks for the facts only you and your doctor know ──
const REASONS = [
  ["pa", "Prior authorization wasn’t approved"],
  ["step", "Step therapy: they want me to try another drug first"],
  ["necessity", "Not medically necessary"],
  ["formulary", "Not on my plan’s drug list (formulary)"],
  ["other", "Another reason"],
];
const REASON_TEXT = {
  pa: "denied prior authorization for",
  step: "denied coverage of",
  necessity: "determined that it is not medically necessary to cover",
  formulary: "denied coverage because it is not on the plan’s formulary for",
  other: "denied coverage of",
};
const REASON_ARG = {
  pa: "My doctor can provide the clinical information the plan requested: [list what your doctor is sending].",
  step: "[Describe the medications you have already tried, for how long, and what happened, or why your doctor says they are not appropriate for you.]",
  necessity: "[Your doctor’s explanation of why this medication is needed for your condition. Attach their letter of medical necessity.]",
  formulary: "I am requesting a formulary exception. [Your doctor’s explanation of why covered alternatives are not appropriate for you.]",
  other: "[Explain why you disagree with the decision, using the reason given in your denial letter.]",
};

export function Appeal({ go }) {
  const [med, setMed] = useState("");
  const [plan, setPlan] = useState("");
  const [reason, setReason] = useState("necessity");
  const [copied, setCopied] = useState(false);
  const drug = med.trim() || "[medication name]";
  const letter = `[Date]

${plan.trim() || "[Insurance company name]"}
Appeals Department
[Address from your denial letter]

Re: Appeal of denial for ${drug}
Member name: [Your name]
Member ID: [From your insurance card]
Claim or reference number: [From your denial letter]

To whom it may concern,

I am writing to appeal your decision dated [date of denial letter], which ${REASON_TEXT[reason]} ${drug}, prescribed by [doctor’s name] for [your condition].

${REASON_ARG[reason]}

I have enclosed [list enclosures, for example: my doctor’s letter of medical necessity, relevant medical records, and a copy of the denial letter]. Please review this appeal and contact me or my doctor’s office at [phone] if you need more information.

Sincerely,
[Your name]
[Phone]`;
  return (
    <div className="m-page">
      <article className="m-article m-appeal">
        <a className="m-back" {...linkTo(go, "help")}><ArrowLeft size={18} aria-hidden="true" />Help</a>
        <h1>Draft an appeal letter</h1>
        <p className="m-article-lead">A starting template when insurance denies a medication. The parts in brackets are for you and your doctor: CureAid doesn’t fill in medical facts.</p>
        <div className="m-appeal-grid">
          <form className="m-form" onSubmit={e => e.preventDefault()}>
            <div className="m-field"><label htmlFor="ap-med">Medication</label><input id="ap-med" className="m-input" value={med} onChange={e => setMed(e.target.value)} placeholder={`e.g. ${EXAMPLES.helpMed}`} autoComplete="off" /></div>
            <div className="m-field"><label htmlFor="ap-plan">Insurance company <span>optional</span></label><input id="ap-plan" className="m-input" value={plan} onChange={e => setPlan(e.target.value)} autoComplete="off" /></div>
            <fieldset className="m-field"><legend>Reason given in the denial letter</legend>
              <div className="m-choices m-choices-compact">
                {REASONS.map(([v, t]) => <label key={v} className={`m-choice${reason === v ? " on" : ""}`}><input type="radio" name="reason" value={v} checked={reason === v} onChange={() => setReason(v)} /><span className="m-choice-t"><b>{t}</b></span><span className="m-choice-dot" aria-hidden="true" /></label>)}
              </div>
            </fieldset>
            <a className="m-link" {...linkTo(go, "guide", { slug: "insurance-denied" })}>Read: what to do when insurance denies a medication<ChevronRight size={15} aria-hidden="true" /></a>
          </form>
          <section className="m-letter" aria-labelledby="ap-out">
            <div className="m-letter-h"><h2 id="ap-out">Your draft</h2>
              <button type="button" className="m-btn m-btn-line m-btn-sm" onClick={() => navigator.clipboard?.writeText(letter).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1800); })}>
                {copied ? <><Check size={15} aria-hidden="true" />Copied</> : <><Copy size={15} aria-hidden="true" />Copy</>}
              </button>
            </div>
            <pre className="m-letter-body" tabIndex={0} aria-label="Letter preview">{letter}</pre>
            <p className="m-fine">Check the deadline in your denial letter and send your appeal the way it says. Ask your doctor to review this draft and add a letter of medical necessity.</p>
          </section>
        </div>
      </article>
    </div>
  );
}
