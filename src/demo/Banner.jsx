// Shown on every page of the evaluation build. Not part of the production build.
// It is sticky, so it reports its own height; the sticky navigation sits just below it and focused controls are scrolled clear of both.
import { useLayoutEffect, useRef } from "react";

export function DemoBanner() {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current; if (!el) return undefined;
    const set = () => document.documentElement.style.setProperty("--demo-banner-h", `${el.offsetHeight}px`);
    set();
    const ro = new ResizeObserver(set); ro.observe(el);
    return () => { ro.disconnect(); document.documentElement.style.removeProperty("--demo-banner-h"); };
  }, []);
  return (
    <div ref={ref} className="demo-banner" role="region" aria-label="Evaluation build notice">
      <b>EVALUATION BUILD of a student project.</b> CureAid is a student-made website, not a company or a professional service. Every program, sponsor, phone number and scenario here is <b>fictional</b>. For software evaluation only. Do not use it to make real healthcare or financial assistance decisions. External links are turned off, and nothing you type is sent anywhere.
    </div>
  );
}
