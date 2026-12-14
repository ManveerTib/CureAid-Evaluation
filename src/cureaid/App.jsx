// CureAid: find assistance for a medication, see whether it may apply, and take the next step.
import { useEffect, useRef, useState } from "react";
import { motion as Motion, useReducedMotion } from "motion/react";
import { Nav, Footer } from "./ui.jsx";
import { BRAND, TAGLINE, parseHash, hrefFor } from "./lib.js";
import { Home } from "./Home.jsx";
import { Programs } from "./Programs.jsx";
import { Eligibility } from "./Match.jsx";
import { Plan } from "./Plan.jsx";
import { Navigator } from "./Navigator.jsx";
import { Help, Guide, Prepare, Appeal } from "./Help.jsx";
import { About, Privacy, Terms, Corrections } from "./Pages.jsx";
import { byId, programShort } from "../data/programs.js";
import { GUIDES } from "../data/guides.js";
import "./cureaid.css";
import { DEMO } from "../demo/mode.js";
import { DemoBanner } from "../demo/Banner.jsx";

// Old addresses keep working.
function resolve({ page, params }) {
  switch (page) {
    case "search": return params.tab === "match" ? { page: "eligibility", params: {} } : { page: "programs", params: { q: params.q, cat: params.cat } };
    case "coach": return { page: "prepare", params: {} };
    case "ailab": return { page: params.tab === "f4" ? "appeal" : "help", params: {} };
    case "community": return { page: "help", params: { from: "community" } };
    case "dashboard": case "login": case "signin": case "signup": case "account": return { page: "home", params: {} };   // accounts were removed
    case "concept-a": case "concept-b": case "concept-c": return { page: "home", params: {} };
    default: return { page, params };
  }
}
const PAGES = ["home", "programs", "eligibility", "help", "guide", "prepare", "appeal", "about", "privacy", "terms", "corrections", "plan", "navigator"];

function titleFor(page, params) {
  const t = {
    programs: params.id && byId(params.id) ? programShort(byId(params.id)) : "Find a program",
    eligibility: "Check what may apply", help: "Help", prepare: "Prepare for the call", appeal: "Draft an appeal letter",
    guide: GUIDES.find(g => g.slug === params.slug)?.title || "Guide", about: "About", privacy: "Privacy", terms: "Terms of use", corrections: "Send a correction", plan: "Your plan", navigator: "Compare programs", 
  }[page];
  return t ? `${t} · ${BRAND}` : `${BRAND}: ${TAGLINE}`;
}

export default function App() {
  const reduce = useReducedMotion();
  const initial = resolve(parseHash());
  const [route, setRoute] = useState(PAGES.includes(initial.page) ? initial : { page: "home", params: {} });
  const [nav, setNav] = useState(0);
  const [answers, setAnswers] = useState({});        // eligibility answers, this session only
  const mainRef = useRef(null);
  const last = useRef(window.location.hash);

  const go = (page, params = {}, { replace = false } = {}) => {
    const h = hrefFor(page, params);
    last.current = h;
    if (replace) window.history.replaceState(window.history.state, "", h); else window.location.hash = h;
    const samePage = page === route.page;
    setRoute({ page, params: params || {} });
    if (!replace || !samePage) { setNav(n => n + 1); if (!replace) window.scrollTo({ top: 0 }); }
  };

  useEffect(() => {
    // Redirected legacy addresses are rewritten once.
    const h = hrefFor(route.page, route.params);
    if (route.page !== "home" && window.location.hash !== h) window.history.replaceState(null, "", h);
    const on = () => {
      if (window.location.hash === last.current) return;
      last.current = window.location.hash;
      const r = resolve(parseHash());
      setRoute(PAGES.includes(r.page) ? r : { page: "home", params: {} }); setNav(n => n + 1);
    };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Each navigation names the page and moves focus to it, so screen readers and keyboards land in the right place.
  const focused = useRef(0);
  useEffect(() => {
    document.title = (DEMO ? "[EVALUATION, fictional] " : "") + titleFor(route.page, route.params);
    if (focused.current === nav) return;
    focused.current = nav;
    mainRef.current?.focus({ preventScroll: true });
  }, [route, nav]);

  const { page, params } = route;
  const props = { go, params, answers, setAnswers };
  const view = {
    home: <Home {...props} />, programs: <Programs {...props} />, eligibility: <Eligibility {...props} />, help: <Help {...props} />,
    guide: <Guide {...props} />, prepare: <Prepare {...props} />, appeal: <Appeal {...props} />, about: <About {...props} />, privacy: <Privacy {...props} />, terms: <Terms {...props} />, corrections: <Corrections {...props} />, plan: <Plan {...props} />, navigator: <Navigator {...props} />,
  }[page];

  return (
    <>
      {DEMO && <DemoBanner />}
      <a className="m-skip" href="#main" onClick={e => { e.preventDefault(); mainRef.current?.focus(); }}>Skip to content</a>
      <Nav page={page} go={go} />
      <Motion.main id="main" ref={mainRef} tabIndex={-1} key={`${page}-${nav}`} className="m-main"
        initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}>
        {view}
      </Motion.main>
      <Footer go={go} />
    </>
  );
}
