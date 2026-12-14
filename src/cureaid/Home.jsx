// Home: search on ivory; opposite it, the answer as a still life — the medication's bottle and its program summary.
import { useState, useRef, useLayoutEffect } from "react";
import { AnimatePresence, motion as Motion, useAnimate, useReducedMotion, useSpring } from "motion/react";
import { ArrowRight, ArrowUpRight, ChevronDown, ChevronRight, Phone, Search, Stethoscope, X } from "lucide-react";
import { EXAMPLES, DEMO } from "../demo/mode.js";
import { PROGRAMS, STATS, plain, genericOf, priceOf, capOf, hostOf, hoursOf, telOf, programShort, suggest, forCondition } from "../data/programs.js";
import { Mark } from "./ui.jsx";
import { useCombo, useMedia, linkTo, EASE, TAGLINE } from "./lib.js";
import "./home.css";

const POPULAR = EXAMPLES.popular;
const byName = (n) => PROGRAMS.find(p => plain(p).toLowerCase() === n.toLowerCase());

function BottleGlyph() {
  return (
    <svg viewBox="0 0 20 26" className="ca-glyph" aria-hidden="true">
      <rect x="3.5" y="1" width="13" height="5" rx="1.6" fill="#F1EBDF" stroke="#CDBFA6" strokeWidth=".8" />
      <rect x="2" y="6" width="16" height="19" rx="3.6" fill="#B06E28" />
      <rect x="2" y="11" width="16" height="8" fill="#FFFDF8" />
      <rect x="4" y="7.5" width="1.6" height="15" rx=".8" fill="#fff" opacity=".35" />
    </svg>
  );
}

// The signature bottle: drawn glass, cap and contents; the label is live text laid over the curve.
function BottleArt({ pillsRef, glintRef, light }) {
  return (
    <svg className="ca-b-svg" viewBox="0 0 200 300" aria-hidden="true">
      <defs>
        <linearGradient id="caGlass" x1="0" x2="1">
          <stop offset="0" stopColor="#5E300A" /><stop offset=".08" stopColor="#8A4B15" /><stop offset=".24" stopColor="#C07A2E" />
          <stop offset=".4" stopColor="#CF8B3D" /><stop offset=".62" stopColor="#B26B24" /><stop offset=".86" stopColor="#874613" /><stop offset="1" stopColor="#5A2C08" />
        </linearGradient>
        <linearGradient id="caCap" x1="0" x2="1">
          <stop offset="0" stopColor="#D9D0BE" /><stop offset=".18" stopColor="#F3EEE4" /><stop offset=".45" stopColor="#FBF8F2" /><stop offset=".8" stopColor="#E7DFCF" /><stop offset="1" stopColor="#CFC4AE" />
        </linearGradient>
        <linearGradient id="caShade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity=".28" /><stop offset=".14" stopColor="#000" stopOpacity="0" /><stop offset=".9" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".22" />
        </linearGradient>
        <pattern id="caRidge" width="6" height="10" patternUnits="userSpaceOnUse"><rect x="0" width="1.4" height="10" fill="#000" opacity=".09" /></pattern>
        <clipPath id="caBody"><path d="M20 78 Q20 66 34 64 H166 Q180 66 180 78 V272 Q180 292 158 292 H42 Q20 292 20 272 Z" /></clipPath>
        <filter id="caSoft" x="-50%" y="-10%" width="200%" height="120%"><feGaussianBlur stdDeviation="2.2" /></filter>
      </defs>
      <path d="M20 78 Q20 66 34 64 H166 Q180 66 180 78 V272 Q180 292 158 292 H42 Q20 292 20 272 Z" fill="url(#caGlass)" />
      <g clipPath="url(#caBody)">
        <g ref={pillsRef} opacity=".5">
          <rect x="36" y="250" width="42" height="17" rx="8.5" fill="#3D1C05" transform="rotate(-9 57 258)" />
          <rect x="74" y="256" width="42" height="17" rx="8.5" fill="#4A2408" transform="rotate(12 95 264)" />
          <rect x="112" y="252" width="42" height="17" rx="8.5" fill="#3D1C05" transform="rotate(-4 133 260)" />
          <rect x="54" y="236" width="42" height="17" rx="8.5" fill="#4A2408" transform="rotate(5 75 244)" />
          <rect x="98" y="238" width="42" height="17" rx="8.5" fill="#3D1C05" transform="rotate(-14 119 246)" />
        </g>
        <rect x="0" y="60" width="200" height="240" fill="url(#caShade)" />
        <rect x="20" y="280" width="160" height="14" fill="#3A1A04" opacity=".35" />
        <rect x="30" y="281" width="140" height="1.5" rx=".75" fill="#FFE2B8" opacity=".25" />
      </g>
      <rect x="30" y="54" width="140" height="14" rx="5" fill="#7A3F10" />
      <rect x="30" y="54" width="140" height="3" rx="1.5" fill="#B26B24" opacity=".7" />
      <rect x="24" y="8" width="152" height="50" rx="10" fill="url(#caCap)" />
      <rect x="24" y="8" width="152" height="50" rx="10" fill="url(#caRidge)" />
      <rect x="24" y="8" width="152" height="7" rx="5" fill="#fff" opacity=".7" />
      <rect x="24" y="50" width="152" height="8" rx="4" fill="#000" opacity=".08" />
      <Motion.g style={{ x: light }}>
        <rect x="38" y="84" width="9" height="190" rx="4.5" fill="#FFF3DE" opacity=".42" filter="url(#caSoft)" />
        <rect x="52" y="90" width="3" height="170" rx="1.5" fill="#FFF3DE" opacity=".22" />
      </Motion.g>
      <rect x="168" y="86" width="3" height="186" rx="1.5" fill="#FFD9A6" opacity=".28" />
      <g clipPath="url(#caBody)"><rect ref={glintRef} x="-60" y="60" width="34" height="240" fill="#FFF6E6" opacity="0" transform="skewX(-14)" /></g>
    </svg>
  );
}

export function Home({ go }) {
  const reduce = useReducedMotion();
  const wide = useMedia("(min-width: 1024px)");
  const finePointer = useMedia("(hover: hover) and (pointer: fine)");
  const fly = wide && !reduce;
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(() => byName(EXAMPLES.featured));
  const [via, setVia] = useState(null);
  const [hop, setHop] = useState(0);
  const [fromList, setFromList] = useState(false);
  const [miss, setMiss] = useState("");
  const [open, setOpen] = useState(false);
  const inputRef = useRef(null);
  const items = suggest(q, 6);

  const pick = (p, cond, list = false) => { setSel(p); setVia(cond); setMiss(""); setFromList(list); setOpen(false); setHop(h => h + 1); };
  const flyFrom = useRef(null), nameEl = useRef(null), flight = useRef(null);
  const choose = (s) => {
    const src = document.querySelector(".ca-list li.on .ca-opt b") || [...document.querySelectorAll(".ca-list .ca-opt b")].find(b => b.textContent === s.label);
    flyFrom.current = fly && src && s.kind !== "Condition" ? src.getBoundingClientRect() : null;
    setQ(s.label); pick(s.programs[0], s.kind === "Condition" ? s.label : null, true); inputRef.current?.blur();
  };
  const combo = useCombo(items, choose);
  const submit = (e) => {
    e.preventDefault();
    if (!q.trim()) { inputRef.current?.focus(); return; }
    if (combo.show && combo.active >= 0) return;
    const s = suggest(q, 1)[0];
    if (s) choose(s); else { setMiss(q.trim()); combo.setOpen(false); }
  };

  // Selection, in one sequence: the name flies onto the label; the bottle lifts and makes a small turn
  // (its label rolls over), then settles; a glint crosses the glass and the contents shift. The summary sheet updates alongside.
  const [rockRef, animate] = useAnimate();
  const pillsRef = useRef(null), glintRef = useRef(null), shadowRef = useRef(null);
  useLayoutEffect(() => {
    const from = flyFrom.current, el = nameEl.current;
    flyFrom.current = null;
    if (from && el) {
      flight.current?.cancel();
      const to = el.getBoundingClientRect();
      flight.current = el.animate(
        [{ transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.height / to.height})`, transformOrigin: "left top" }, { transform: "none", transformOrigin: "left top" }],
        { duration: 480, easing: "cubic-bezier(.23,1,.32,1)" });
    }
    if (!hop || reduce || !rockRef.current) return;
    const d = from ? 0.22 : 0;
    animate(rockRef.current, { y: [0, -16, 0], rotate: [0, -2.2, 1.2, 0], scaleX: [1, 0.94, 1.01, 1] }, { duration: 0.72, delay: d, ease: EASE, times: [0, 0.38, 0.78, 1] });
    if (shadowRef.current) animate(shadowRef.current, { scaleX: [1, 0.78, 1], opacity: [1, 0.55, 1] }, { duration: 0.72, delay: d, ease: EASE, times: [0, 0.38, 1] });
    if (pillsRef.current) animate(pillsRef.current, { x: [0, -4, 2, 0], y: [0, -3, 1, 0] }, { duration: 0.8, delay: d + 0.08, ease: EASE });
    if (glintRef.current) animate(glintRef.current, { x: [0, 300], opacity: [0, 0.6, 0] }, { duration: 0.7, delay: d + 0.12, ease: [0.4, 0, 0.2, 1] });
  }, [hop]); // eslint-disable-line react-hooks/exhaustive-deps

  // Pointer: light follows the pointer and the bottle leans a degree or two (fine pointers only).
  const tilt = useSpring(0, { stiffness: 140, damping: 18 });
  const lift = useSpring(0, { stiffness: 220, damping: 22 });
  const light = useSpring(0, { stiffness: 120, damping: 20 });
  const live = finePointer && !reduce;
  const onArtMove = (e) => { if (!live) return; const r = e.currentTarget.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - 0.5; tilt.set(x * 3); light.set(x * 22); };
  const onArtLeave = () => { tilt.set(0); light.set(0); lift.set(0); };

  const price = priceOf(sel.costNote);
  const cap = capOf(sel);
  const cond = via || sel.conditions[0];
  const others = forCondition(cond).filter(p => p.id !== sel.id).slice(0, 2);
  const enter = (d = 0) => (reduce ? { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.3, delay: d } }
    : { initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.7, ease: EASE, delay: d } });
  const sheetSwap = reduce
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0, transition: { duration: 0.12 } }, transition: { duration: 0.2 } }
    : { initial: { opacity: 0, x: 10, y: 12, rotate: 0.6 }, animate: { opacity: 1, x: 0, y: 0, rotate: 0 },
      exit: { opacity: 0, x: 14, y: 14, rotate: 0.8, transition: { duration: 0.2, ease: EASE } }, transition: { duration: 0.44, ease: EASE, delay: fromList && fly ? 0.1 : 0.04 } };
  const labelSwap = reduce
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.15 } }
    : { initial: { opacity: 0, x: 22 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: -22, transition: { duration: 0.16, ease: EASE } }, transition: { duration: 0.36, ease: EASE, delay: 0.14 } };
  const flyingName = fly && fromList && !via;
  const detail = linkTo(go, "programs", { id: sel.id });

  return (
    <div className="ca">
      <div className="ca-hero">
        <div className="ca-copy">
          <Motion.p className="ca-dateline" {...enter(0)}><b>{TAGLINE}</b><span>{STATS.medications} medications · {STATS.makers} drugmakers · free for patients</span></Motion.p>
          <Motion.h1 {...enter(0.05)}>Find the assistance program <em>that may help pay for your medication.</em></Motion.h1>
          <Motion.p className="ca-lead" {...enter(0.12)}>Drugmakers fund assistance for expensive prescriptions. For patients who qualify, many list a cost of $0 a month. Search your medication to see its program, who it’s for and how to apply.</Motion.p>

          <Motion.form className="ca-search" role="search" onSubmit={submit} {...enter(0.2)}>
            <label htmlFor="ca-q" className="ca-search-l">Search by medication or condition</label>
            <div className="ca-box">
              <Search size={20} className="ca-box-ic" aria-hidden="true" />
              <input id="ca-q" ref={inputRef} type="search" autoComplete="off" spellCheck={false} enterKeyHint="search" placeholder={`e.g. ${EXAMPLES.med}, or ${EXAMPLES.cond}`}
                aria-describedby="ca-q-hint" value={q} onChange={e => { setQ(e.target.value); setMiss(""); combo.setOpen(true); combo.setActive(-1); }} {...combo.input} />
              {q && <button type="button" className="ca-clear" aria-label="Clear search" onClick={() => { setQ(""); setMiss(""); inputRef.current?.focus(); }}><X size={16} aria-hidden="true" /></button>}
              <button type="submit" className="ca-go"><span>Find program</span><ArrowRight size={17} aria-hidden="true" /></button>
              <AnimatePresence>
                {combo.show && (
                  <Motion.ul className="ca-list" {...combo.list} aria-label="Suggestions"
                    initial={reduce ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.985 }} animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, transition: { duration: 0.1 } }} transition={{ duration: 0.18, ease: EASE }}>
                    {items.map((s, i) => {
                      const pr = priceOf(s.programs[0].costNote);
                      const med = s.kind !== "Condition";
                      const on = i === combo.active;
                      return (
                        <li key={s.key} {...combo.option(i)} className={on ? "on" : ""}>
                          {on && <Motion.span layoutId="ca-hl" className="ca-hl" transition={reduce ? { duration: 0 } : { duration: 0.18, ease: EASE }} />}
                          <span className="ca-ic">{med ? <BottleGlyph /> : <Stethoscope size={16} strokeWidth={1.75} aria-hidden="true" />}</span>
                          <span className="ca-opt"><b translate={med ? "no" : undefined}><Mark text={s.label} q={q} /></b><small>{med ? s.sub : `Condition · ${s.programs.length} program${s.programs.length > 1 ? "s" : ""}`}</small></span>
                          <span className="ca-opt-p">{pr ? <><small>{med ? "Lists" : "From"}</small>{pr.value}</> : <small>Cost varies</small>}</span>
                        </li>
                      );
                    })}
                  </Motion.ul>
                )}
              </AnimatePresence>
            </div>
            <p id="ca-q-hint" className="ca-hint">Use the brand or generic name on your prescription label.</p>
          </Motion.form>
          <Motion.div className="ca-pop" {...enter(0.26)}>
            <span>Popular</span>
            {POPULAR.map(t => <button key={t} type="button" aria-pressed={plain(sel) === t || via === t} onClick={() => { const s = suggest(t, 1)[0]; if (s) { setQ(""); pick(s.programs[0], s.kind === "Condition" ? s.label : null); } }}>{t}</button>)}
          </Motion.div>

          <div className="ca-answer" aria-live="polite">
            <AnimatePresence mode="popLayout" initial={false}>
              {miss ? (
                <Motion.p key="miss" {...labelSwap}>No program matches “{miss}” yet. Try the brand name on the label, or the condition it treats. <a {...linkTo(go, "programs", { q: miss })}>Search all programs<ArrowRight size={15} aria-hidden="true" /></a></Motion.p>
              ) : (
                <Motion.p key={sel.id} {...labelSwap}>
                  <span className="ca-ans-dot" aria-hidden="true" />{via ? <>For {via}, </> : null}<b translate="no">{programShort(sel)}</b> {price ? <>lists <b>{price.value}{price.unit}</b> for patients who qualify.</> : <>offers help with cost.</>}{" "}
                  <a {...detail}>See how to apply<ArrowRight size={15} aria-hidden="true" /></a>
                </Motion.p>
              )}
            </AnimatePresence>
          </div>
        </div>

        <div className="ca-art" onPointerMove={onArtMove} onPointerLeave={onArtLeave}>
          <div className="ca-scene">
            <Motion.div className="ca-bottle"
              {...(reduce ? { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.3, delay: 0.2 } }
                : { initial: { opacity: 0, y: -40, rotate: -6 }, animate: { opacity: 1, y: 0, rotate: 0 }, transition: { type: "spring", duration: 0.95, bounce: 0.22, delay: 0.5 } })}>
              <Motion.div className="ca-b-tilt" style={{ rotate: tilt, y: lift }} onPointerEnter={() => live && lift.set(-6)} onPointerLeave={() => live && lift.set(0)}>
                <div className="ca-b-rock" ref={rockRef}>
                  <BottleArt pillsRef={pillsRef} glintRef={glintRef} light={light} />
                  <div className="ca-b-label" aria-hidden="true">
                    <div className="ca-bl-top"><span>Rx</span><span>CureAid match</span></div>
                    <AnimatePresence mode="popLayout" initial={false}>
                      <Motion.b key={hop} ref={nameEl} className="ca-bl-name" translate="no" {...(flyingName ? { initial: false, exit: { opacity: 0, transition: { duration: 0.1 } } } : labelSwap)}>{plain(sel)}</Motion.b>
                    </AnimatePresence>
                    <AnimatePresence mode="popLayout" initial={false}>
                      <Motion.div key={sel.id} className="ca-bl-rest" {...labelSwap}>
                        <span className="ca-bl-gen">{genericOf(sel) || sel.specialty.split(" / ")[0]}</span>
                        <span className="ca-bl-prog"><i>Program</i>{programShort(sel)}</span>
                      </Motion.div>
                    </AnimatePresence>
                    <span className="ca-bl-lines"><i /><i /></span>
                  </div>
                </div>
              </Motion.div>
              <span className="ca-b-shadow" ref={shadowRef} aria-hidden="true" />
            </Motion.div>

            <Motion.div className="ca-stack" {...(reduce ? { initial: { opacity: 0 }, animate: { opacity: 1 } } : { initial: { opacity: 0, y: 30 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.8, ease: EASE, delay: 0.16 } })}>
              <div className="ca-paper">
                <span className="ca-sheet-back ca-sb2" aria-hidden="true" />
                <span className="ca-sheet-back ca-sb1" aria-hidden="true" />
                <AnimatePresence mode="popLayout" initial={false}>
                  <Motion.article key={sel.id} className="ca-sheet" aria-labelledby="ca-sh-h" {...sheetSwap}>
                    <header className="ca-sh-top"><span>Program summary</span><span>{sel.specialty.split(" / ")[0]}</span></header>
                    <div className="ca-sh-id">
                      <h2 id="ca-sh-h" translate="no">{programShort(sel)}</h2>
                      <p>for <b translate="no">{plain(sel)}</b> · {sel.manufacturer}</p>
                    </div>
                    <div className="ca-sh-price">
                      <span className={`ca-sh-amt${reduce ? "" : " ca-flash"}`}>{price ? price.value : "Varies"}{price?.unit && <i>{price.unit}</i>}</span>
                      <p><b>{price?.label === "As low as" ? "As low as, for" : "Listed for"} patients who qualify</b>{cap && <span>{cap}</span>}</p>
                    </div>
                    <div className="ca-sh-who">
                      <h3>Who it’s for</h3>
                      <p>{sel.termsLines[0]}</p>
                    </div>
                    <div className="ca-sh-acts">
                      <button type="button" className="ca-sh-open" aria-expanded={open} aria-controls="ca-sh-more" onClick={() => setOpen(o => !o)}>
                        How to apply<ChevronDown size={17} aria-hidden="true" />
                      </button>
                      {telOf(sel) && <a className="ca-sh-call" href={`tel:${telOf(sel)}`} aria-label={`Call ${programShort(sel)} at ${sel.phone}`}><Phone size={16} aria-hidden="true" /><span>{sel.phone}</span></a>}
                      {sel.phoneNote && <p className="ca-sh-phone-note" role="note">{sel.phoneNote}</p>}
                    </div>
                    {/* Grid rows 0fr→1fr: expands to its content without measuring, so switching programs can't leave it at a stale height. */}
                    <div id="ca-sh-more" className={`ca-sh-more${open ? " open" : ""}`} inert={!open}>
                      <div>
                        <ol className="ca-sh-steps">{([DEMO ? "These are generic steps. This build has no real program site." : "Open the official program site or call the number above.", "Ask which form to fill in, and what your doctor’s office completes."]).slice(0, 3).map((t, i) => <li key={i}><span>{i + 1}</span>{t}</li>)}</ol>
                        <dl className="ca-sh-facts">
                          {sel.hours && <div><dt>Hours</dt><dd>{hoursOf(sel)}</dd></div>}
                          <div><dt>{DEMO ? "Website" : "Official site"}</dt><dd>{sel.link.url ? <a href={sel.link.url} target="_blank" rel="noopener noreferrer">{hostOf(sel.link.url)}<ArrowUpRight size={14} aria-hidden="true" /><span className="sr-only"> (opens in a new tab)</span></a> : DEMO ? "None: this program is fictional" : "Not loading when last checked; call instead"}</dd></div>
                        </dl>
                        <a className="ca-sh-full" {...detail}>Full program details<ChevronRight size={15} aria-hidden="true" /></a>
                      </div>
                    </div>
                    <footer className="ca-sh-foot">{DEMO ? "Invented terms for the demonstration. Not real." : "From the program’s published terms. Not a guarantee of price or eligibility."}</footer>
                  </Motion.article>
                </AnimatePresence>
              </div>
              {others.length > 0 && (
                <Motion.aside className="ca-others" aria-label={`Other programs for ${cond}`}
                  {...(reduce ? { initial: { opacity: 0 }, animate: { opacity: 1 } } : { initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.6, ease: EASE, delay: 0.72 } })}>
                  <p>Also for {cond}</p>
                  <ul>
                    <AnimatePresence mode="popLayout" initial={false}>
                      {others.map((p, i) => {
                        const pr = priceOf(p.costNote);
                        return (
                          <Motion.li key={p.id} initial={reduce ? { opacity: 0 } : { opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, transition: { duration: 0.1 } }} transition={{ duration: 0.3, ease: EASE, delay: 0.2 + i * 0.05 }}>
                            <button type="button" onClick={() => pick(p, cond)}>
                              <span><b translate="no">{plain(p)}</b><small translate="no">{programShort(p)}</small></span>
                              <em>{pr ? pr.value : "Varies"}</em>
                            </button>
                          </Motion.li>
                        );
                      })}
                    </AnimatePresence>
                  </ul>
                </Motion.aside>
              )}
            </Motion.div>
          </div>
        </div>
      </div>

      <section className="ca-ways" aria-label="What you can do">
        <a {...linkTo(go, "programs")}><b>Find a program</b><span>Search {STATS.medications} medications across {STATS.makers} drugmakers.</span><ChevronRight size={18} aria-hidden="true" /></a>
        <a {...linkTo(go, "eligibility")}><b>Check what may apply</b><span>Add what you’re comfortable sharing and see which programs’ terms fit.</span><ChevronRight size={18} aria-hidden="true" /></a>
        <a {...linkTo(go, "help")}><b>Get ready to apply</b><span>Short guides and a checklist for the enrollment call.</span><ChevronRight size={18} aria-hidden="true" /></a>
      </section>
    </div>
  );
}
