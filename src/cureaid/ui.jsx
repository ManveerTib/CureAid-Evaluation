// Shared CureAid building blocks: routing, navigation, footer, search combobox, disclosure.
import { useId, useLayoutEffect, useRef, useState } from "react";
import { EASE, BRAND, TAGLINE, linkTo, useCombo } from "./lib.js";
import { AnimatePresence, motion as Motion, useReducedMotion } from "motion/react";
import { Pill, Search, Stethoscope, X } from "lucide-react";
import { suggest, priceOf } from "../data/programs.js";
import { EXAMPLES } from "../demo/mode.js";

export function Mark({ text, q }) {
  const i = text.toLowerCase().indexOf(q.trim().toLowerCase());
  if (!q.trim() || i < 0) return text;
  const n = q.trim().length;
  return <>{text.slice(0, i)}<mark>{text.slice(i, i + n)}</mark>{text.slice(i + n)}</>;
}

// Medication search with suggestions. onPick(suggestion) when a suggestion is chosen; onSubmit(text) otherwise.
export function SearchBox({ value, onChange, onPick, onSubmit, label = "Search by medication or condition", placeholder = `e.g. ${EXAMPLES.med}, or ${EXAMPLES.cond}`, kinds, size = "lg", button = "Search", hint, autoFocus }) {
  const reduce = useReducedMotion();
  const inputRef = useRef(null);
  const items = suggest(value, 7).filter(s => !kinds || kinds.includes(s.kind)).slice(0, 6);
  const combo = useCombo(items, (s) => { onPick(s); inputRef.current?.blur(); });
  const id = useId();
  return (
    <form className={`m-search m-search-${size}`} role="search" onSubmit={e => { e.preventDefault(); if (combo.show && combo.active >= 0) return; if (!value.trim()) { inputRef.current?.focus(); return; } combo.setOpen(false); onSubmit?.(value.trim()); }}>
      <label htmlFor={id} className="m-search-l">{label}</label>
      <div className="m-search-box">
        <Search size={size === "lg" ? 20 : 18} className="m-search-ic" aria-hidden="true" />
        <input id={id} ref={inputRef} type="search" autoComplete="off" spellCheck={false} enterKeyHint="search" placeholder={placeholder} autoFocus={autoFocus}
          aria-describedby={hint ? `${id}-h` : undefined} value={value} {...combo.input}
          onChange={e => { onChange(e.target.value); combo.setOpen(true); combo.setActive(-1); }} />
        {value && <button type="button" className="m-search-x" aria-label="Clear search" onClick={() => { onChange(""); inputRef.current?.focus(); }}><X size={16} aria-hidden="true" /></button>}
        {button && <button type="submit" className="m-btn m-btn-primary m-search-go">{button}</button>}
        <AnimatePresence>
          {combo.show && (
            <Motion.ul className="m-sugg" {...combo.list} aria-label="Suggestions"
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.99 }} animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.1 } }} transition={{ duration: 0.16, ease: EASE }}>
              {items.map((s, i) => {
                const pr = priceOf(s.programs[0].costNote);
                const cond = s.kind === "Condition";
                return (
                  <li key={s.key} {...combo.option(i)} className={i === combo.active ? "on" : ""}>
                    <span className="m-sugg-ic">{cond ? <Stethoscope size={16} strokeWidth={1.8} aria-hidden="true" /> : <Pill size={16} strokeWidth={1.8} aria-hidden="true" />}</span>
                    <span className="m-sugg-t"><b translate={cond ? undefined : "no"}><Mark text={s.label} q={value} /></b><small>{cond ? `Condition · ${s.programs.length} program${s.programs.length > 1 ? "s" : ""}` : s.sub}</small></span>
                    <span className="m-sugg-p">{pr ? <><small>{cond ? "from" : "lists"}</small>{pr.value}</> : <small>cost varies</small>}</span>
                  </li>
                );
              })}
            </Motion.ul>
          )}
        </AnimatePresence>
      </div>
      {hint && <p id={`${id}-h`} className="m-search-hint">{hint}</p>}
    </form>
  );
}

// Disclosure that expands in place (grid rows 0fr → 1fr: no measuring, so it can't get stuck at a stale height).
export function Disclosure({ summary, children, defaultOpen = false, className = "" }) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  return (
    <div className={`m-disc${open ? " open" : ""} ${className}`}>
      <button type="button" className="m-disc-btn" aria-expanded={open} aria-controls={id} onClick={() => setOpen(o => !o)}>
        <span>{summary}</span><svg className="m-disc-chev" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
      <div id={id} className="m-disc-panel" inert={!open}><div>{children}</div></div>
    </div>
  );
}

export function Wordmark({ go, compact }) {
  return (
    <a className="m-mark" {...linkTo(go, "home")} aria-label={`${BRAND} home`}>
      <img src={`${import.meta.env.BASE_URL}CureAid_Logo.png`} alt="" width="28" height="28" />{!compact && <span translate="no">{BRAND}</span>}
    </a>
  );
}

const NAV = [["programs", "Programs"], ["eligibility", "Eligibility"], ["help", "Help"]];
export function Nav({ page, go }) {
  const reduce = useReducedMotion();
  const section = { program: "programs", prepare: "help", appeal: "help", guide: "help", other: "help" }[page] || page;
  const listRef = useRef(null);
  const [ind, setInd] = useState(null);
  useLayoutEffect(() => {
    const measure = () => { const el = listRef.current?.querySelector("[aria-current='page']"); setInd(el ? { x: el.offsetLeft, w: el.offsetWidth } : null); };
    measure(); window.addEventListener("resize", measure); document.fonts?.ready?.then(measure);
    return () => window.removeEventListener("resize", measure);
  }, [section]);
  return (
    <header className="m-nav">
      <Wordmark go={go} />
      <nav aria-label="Main">
        <ul ref={listRef} className="m-nav-l">
          {NAV.map(([p, l]) => <li key={p}><a {...linkTo(go, p)} aria-current={section === p ? "page" : undefined}>{l}</a></li>)}
          {ind && <Motion.span className="m-nav-ind" aria-hidden="true" initial={false} animate={{ x: ind.x, width: ind.w }} transition={reduce ? { duration: 0 } : { duration: 0.32, ease: EASE }} />}
        </ul>
      </nav>
    </header>
  );
}

export function Footer({ go }) {
  return (
    <footer className="m-foot">
      <div className="m-foot-in">
        <div className="m-foot-brand">
          <Wordmark go={go} />
          <p className="m-foot-tag">{TAGLINE}</p>
          <p>Free for patients. CureAid helps you find drugmaker assistance programs and take the next step. It isn’t insurance, a pharmacy or a medical provider, and it can’t promise you’ll qualify for anything.</p>
        </div>
        <nav className="m-foot-nav" aria-label="Footer">
          <ul>
            <li><a {...linkTo(go, "programs")}>Programs</a></li>
            <li><a {...linkTo(go, "eligibility")}>Eligibility</a></li>
            <li><a {...linkTo(go, "help")}>Help &amp; guides</a></li>
          </ul>
          <ul>
            <li><a {...linkTo(go, "about")}>About</a></li>
            <li><a {...linkTo(go, "privacy")}>Privacy</a></li>
                        <li><a {...linkTo(go, "plan")}>Your plan</a></li>
            <li><a {...linkTo(go, "navigator")}>Compare programs</a></li>
            <li><a {...linkTo(go, "terms")}>Terms</a></li>
            <li><a {...linkTo(go, "corrections")}>Send a correction</a></li>
          </ul>
        </nav>
      </div>
      <p className="m-foot-fine">Program terms belong to each manufacturer and can change. CureAid doesn’t decide eligibility or give medical advice. Rankings use only your answers; any sponsorship will be disclosed and will never change which programs are shown. A student-led project from Frisco, Texas. © 2026 {BRAND}.</p>
    </footer>
  );
}

// Small inline status line used under headings ("Checked May 2026").
export function Checked({ children }) {
  return <p className="m-checked"><span aria-hidden="true" />{children}</p>;
}
