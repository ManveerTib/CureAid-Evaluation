// Programs: search, filter, compact results, and the full program with its next step.
import { useMemo, useState } from "react";
import { AnimatePresence, motion as Motion, useReducedMotion } from "motion/react";
import { ArrowLeft, ArrowUpRight, Check, ChevronRight, CircleAlert, Phone, X } from "lucide-react";
import { PROGRAMS, STATS, CONDITION_GROUPS, LINK_CHECKED, GENERAL_STEPS, byId, search, plain, genericOf, programShort, priceOf, capOf, priceValue, hostOf, hoursOf, telOf, forCondition } from "../data/programs.js";
import { SearchBox, Disclosure } from "./ui.jsx";
import { EASE, linkTo, useMedia } from "./lib.js";
import { DEMO } from "../demo/mode.js";

const TYPES = [["all", "All programs"], ["Copay card", "Copay card"], ["Free medication", "Free medication"]];
const linkDate = new Date(LINK_CHECKED + "T12:00:00").toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

export function Programs({ params, go }) {
  const wide = useMedia("(min-width: 1024px)");
  const reduce = useReducedMotion();
  const [q, setQ] = useState(params.q || "");
  const [query, setQuery] = useState(params.q || "");
  const [cond, setCond] = useState(params.cond || "");
  const [cat, setCat] = useState(params.cat || "");
  const [type, setType] = useState("all");
  const [sort, setSort] = useState("name");
  const selected = params.id ? byId(params.id) : null;

  const list = useMemo(() => {
    let r = query ? search(query) : cond ? forCondition(cond) : cat ? (CONDITION_GROUPS.find(g => g.key === cat)?.programs || []) : PROGRAMS;
    if (type !== "all") r = r.filter(p => p.types.includes(type));
    r = [...r].sort(sort === "price" ? (a, b) => priceValue(a) - priceValue(b) : query || cond ? () => 0 : (a, b) => plain(a).localeCompare(plain(b)));
    return r;
  }, [query, cond, cat, type, sort]);

  const scope = query ? `for “${query}”` : cond ? `for ${cond}` : cat ? `· ${CONDITION_GROUPS.find(g => g.key === cat)?.label}` : "";
  const current = selected || (wide ? list[0] : null);
  const setParams = (next) => go("programs", { ...next }, { replace: true });
  const choose = (p) => go("programs", { q: query || undefined, cond: cond || undefined, cat: cat || undefined, id: p.id }, { replace: wide });
  const reset = () => { setQ(""); setQuery(""); setCond(""); setCat(""); setType("all"); setParams({}); };

  // Phone: a chosen program is its own page.
  if (!wide && selected) {
    return (
      <div className="m-page m-prog-page">
        <a className="m-back" {...linkTo(go, "programs", { q: query || undefined, cond: cond || undefined, cat: cat || undefined })}><ArrowLeft size={18} aria-hidden="true" />All results</a>
        <ProgramDetail p={selected} go={go} />
      </div>
    );
  }

  return (
    <div className="m-page">
      <section className="m-ph">
        <div className="m-ph-in">
          <h1>Find a program</h1>
          <p className="m-ph-lead">{STATS.programs} {DEMO ? "fictional" : "drugmaker"} assistance programs. Search by the medication on your label, or the condition it treats.</p>
          <SearchBox value={q} onChange={setQ} button="Search"
            onPick={(s) => { setQ(s.label); if (s.kind === "Condition") { setCond(s.label); setQuery(""); setCat(""); setParams({ cond: s.label }); } else { setQuery(s.label); setCond(""); setCat(""); setParams({ q: s.label }); } }}
            onSubmit={(t) => { setQuery(t); setCond(""); setCat(""); setParams({ q: t }); }} />
          <div className="m-filters">
            <div className="m-filter">
              <label htmlFor="m-cat">Condition area</label>
              <select id="m-cat" className="m-select" value={cat} onChange={e => { setCat(e.target.value); setQuery(""); setQ(""); setCond(""); setParams({ cat: e.target.value || undefined }); }}>
                <option value="">All areas</option>
                {CONDITION_GROUPS.map(g => <option key={g.key} value={g.key}>{g.label} ({g.programs.length})</option>)}
              </select>
            </div>
            <div className="m-filter">
              <span id="m-type-l">Program type</span>
              <div className="m-seg" role="radiogroup" aria-labelledby="m-type-l">
                {TYPES.map(([v, l]) => (
                  <button key={v} type="button" role="radio" aria-checked={type === v} className={type === v ? "on" : ""} onClick={() => setType(v)}>
                    {type === v && <Motion.span layoutId="m-type-ind" className="m-seg-ind" transition={reduce ? { duration: 0 } : { duration: 0.26, ease: EASE }} />}
                    <span>{l}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="m-results" aria-labelledby="m-res-h">
        <div className="m-res-head">
          <h2 id="m-res-h" aria-live="polite">{list.length} program{list.length === 1 ? "" : "s"} {scope}</h2>
          <div className="m-res-tools">
            {(query || cond || cat || type !== "all") && <button type="button" className="m-link-btn" onClick={reset}><X size={15} aria-hidden="true" />Clear</button>}
            <label className="m-sort"><span>Sort</span>
              <select className="m-select m-select-sm" value={sort} onChange={e => setSort(e.target.value)}>
                <option value="name">{query || cond ? "Best match" : "A to Z"}</option>
                <option value="price">Lowest listed cost</option>
              </select>
            </label>
          </div>
        </div>

        {list.length === 0 ? (
          <div className="m-empty">
            <h3>No program matches {query ? `“${query}”` : "these filters"} yet</h3>
            <p>Try the brand name on your prescription label, the generic name, or the condition it treats. CureAid’s programs are mostly for specialty and brand-name medications, so many generics won’t appear.</p>
            {DEMO ? <p>Our guide covers <a {...linkTo(go, "guide", { slug: "if-you-dont-qualify" })}>what to do if there’s no program</a>.</p> : <p>Other places that may help: <a href="https://www.needymeds.org" target="_blank" rel="noopener noreferrer">NeedyMeds<span className="sr-only"> (opens in a new tab)</span></a> lists assistance for many more medications, and our guide covers <a {...linkTo(go, "guide", { slug: "if-you-dont-qualify" })}>what to do if there’s no program</a>.</p>}
            <button type="button" className="m-btn m-btn-quiet" onClick={reset}>Show all programs</button>
          </div>
        ) : (
          <div className="m-md">
            <ol className="m-rows" aria-label="Programs">
              {list.map(p => <ProgramRow key={p.id} p={p} on={current?.id === p.id} onOpen={() => choose(p)} />)}
            </ol>
            {wide && current && (
              <div className="m-md-detail">
                <AnimatePresence mode="wait" initial={false}>
                  <Motion.div key={current.id} initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.08 } }} transition={{ duration: 0.22, ease: EASE }}>
                    <ProgramDetail p={current} go={go} />
                  </Motion.div>
                </AnimatePresence>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

function ProgramRow({ p, on, onOpen }) {
  const pr = priceOf(p.costNote);
  return (
    <li>
      <button type="button" className={`m-row${on ? " on" : ""}`} onClick={onOpen} aria-current={on ? "true" : undefined}>
        <span className="m-row-id">
          <b translate="no">{plain(p)}</b>
          <small><span translate="no">{programShort(p)}</span> · {p.manufacturer}</small>
          <span className="m-row-types">{p.types.map(t => <i key={t}>{t}</i>)}</span>
        </span>
        <span className="m-row-p">{pr ? <><small>{pr.label === "As low as" ? "as low as" : "lists"}</small><b>{pr.value}</b>{pr.unit && <i>{pr.unit}</i>}</> : <small>cost varies</small>}</span>
        <ChevronRight size={18} className="m-row-go" aria-hidden="true" />
      </button>
    </li>
  );
}

// The full program: what it costs, who it's for, and exactly how to take the next step.
export function ProgramDetail({ p, go }) {
  const pr = priceOf(p.costNote);
  const cap = capOf(p);
  const restrictions = p.termsLines;
  // Program-specific step text and FAQ answers belong to the manufacturer and are no longer reproduced here; the official page is linked instead.
  const steps = GENERAL_STEPS;
  return (
    <article className="m-pd" aria-labelledby={`pd-${p.id}`}>
      <header className="m-pd-head">
        <h2 id={`pd-${p.id}`} translate="no">{programShort(p)}</h2>
        <p className="m-pd-for">for <b translate="no">{plain(p)}</b>{genericOf(p) && <> ({genericOf(p)})</>} · {p.manufacturer}</p>
      </header>

      <div className="m-pd-price">
        <div className="m-pd-amt">{pr ? <>{pr.value}{pr.unit && <i>{pr.unit}</i>}</> : <span className="m-pd-amt-na">Cost varies</span>}</div>
        <div className="m-pd-qual">
          <b>{pr ? (pr.label === "As low as" ? (DEMO ? "As low as, invented for this demonstration" : "As low as, listed by the program") : (DEMO ? "Invented for this demonstration" : "Listed by the program")) : (DEMO ? "No price filled in for this fictional program" : "The program doesn’t list one price")}</b>
          <span>For people who qualify{cap ? ` · ${cap}` : ""}. What you pay depends on your plan and the program’s decision.</span>
        </div>
      </div>
      {p.types.length > 0 && <p className="m-pd-types">{p.types.map(t => <span key={t}><Check size={14} strokeWidth={2.4} aria-hidden="true" />{t}</span>)}</p>}


      <NextStep p={p} go={go} />

      <section className="m-pd-sec">
        <h3>Who it’s for</h3>
        <p className="m-note-soft">{DEMO ? "These terms are invented for the demonstration." : "Our summary of the program’s published terms. The program’s own page is the authority"}{!DEMO && p.link?.url && <>: <a href={p.link.url} target="_blank" rel="noopener noreferrer">read the full terms on its site</a></>}.</p>
        {restrictions.length > 0 && <ul className="m-notes">{restrictions.map(t => <li key={t}>{t}</li>)}</ul>}
      </section>

      <section className="m-pd-sec">
        <h3>How to apply</h3>
        <p className="m-note-soft">These are the usual steps. The program will tell you exactly what it needs; its own site has the official instructions.</p>
        <ol className="m-steps">{steps.map((t, i) => <li key={i}><span aria-hidden="true">{i + 1}</span><p>{t}</p></li>)}</ol>
        <Disclosure summary="What to have ready">
          <ul className="m-ready">
            <li>Your insurance card, front and back (if you have insurance)</li>
            <li>The exact medication name and dose from your prescription</li>
            <li>Your doctor’s name, office phone and fax</li>
            <li>For free-medication programs: proof of household income, such as last year’s tax return or recent pay stubs</li>
            <li>Paper and a pen for your case number and the name of the person you speak with</li>
          </ul>
        </Disclosure>
      </section>

      <p className="m-pd-source">{DEMO ? "Fictional demonstration program. Nothing here is real." : `${p.verifiedLabel}${p.verified ? ` (${p.verified})` : ""}. Official link last checked ${linkDate}. Terms change: confirm with the program before you rely on anything here.`}</p>
    </article>
  );
}

function NextStep({ p, go }) {
  const tel = telOf(p);
  return (
    <section className="m-next" aria-labelledby={`next-${p.id}`}>
      <h3 id={`next-${p.id}`}>Next step</h3>
      {p.link.url ? (
        <a className="m-btn m-btn-primary m-btn-lg m-next-go" href={p.link.url} target="_blank" rel="noopener noreferrer">
          <span>{p.link.kind === "site" ? `Open ${hostOf(p.link.url)}` : `Apply on ${hostOf(p.link.url)}`}</span><ArrowUpRight size={18} aria-hidden="true" /><span className="sr-only"> (opens the official site in a new tab)</span>
        </a>
      ) : (
        <p className="m-warn"><CircleAlert size={18} aria-hidden="true" /><span>{DEMO ? "This program is fictional and has no website. A real record would link to the program’s own site." : `The program’s website didn’t load when we last checked (${linkDate}). Call the program instead, or search for “${programShort(p)}” on the manufacturer’s site.`}</span></p>
      )}
      {p.link.kind === "site" && <p className="m-next-note">The program page we had on file has moved. This opens the official site’s home page; look for “savings” or “patient support”.</p>}
      <div className="m-next-row">
        {tel && <a className="m-btn m-btn-line" href={`tel:${tel}`}><Phone size={17} aria-hidden="true" /><span>{p.phone}</span></a>}
        {p.phoneNote && <span className="m-next-hours" role="note">{p.phoneNote}</span>}
        {p.hours && <span className="m-next-hours">{hoursOf(p)}</span>}
      </div>
      <a className="m-next-prep" {...linkTo(go, "prepare", { id: p.id })}>Prepare for the call<ChevronRight size={16} aria-hidden="true" /></a>
    </section>
  );
}

