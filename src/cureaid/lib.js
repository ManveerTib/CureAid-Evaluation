// Shared CureAid helpers: brand constants, hash routing, media queries and the combobox hook.
import { useEffect, useId, useState } from "react";

export const EASE = [0.23, 1, 0.32, 1];
export const BRAND = "CureAid";
export const TAGLINE = "A clearer path to care.";
// TODO(owner): set a confirmed, monitored contact email (e.g. at cureaid.org) before launch. While this is null the
// site shows that no address is set up yet and offers no mailto: link, so nobody writes to a mailbox that may not exist.
export const CONTACT = null;

// ── Routing (hash routes keep searches and programs shareable) ──
export function parseHash() {
  const [path, query = ""] = window.location.hash.replace(/^#\/?/, "").split("?");
  return { page: path || "home", params: Object.fromEntries(new URLSearchParams(query)) };
}
export function hrefFor(page, params) {
  const qs = params ? new URLSearchParams(Object.entries(params).filter(([, v]) => v != null && v !== "")).toString() : "";
  return `#${page}${qs ? `?${qs}` : ""}`;
}
// Real links (open in new tab with modifier keys); a plain click navigates in place.
export function linkTo(go, page, params) {
  return { href: hrefFor(page, params), onClick: (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return; e.preventDefault(); go(page, params); } };
}

export function useMedia(q) {
  const [m, setM] = useState(() => window.matchMedia(q).matches);
  useEffect(() => { const mq = window.matchMedia(q); const on = () => setM(mq.matches); mq.addEventListener("change", on); return () => mq.removeEventListener("change", on); }, [q]);
  return m;
}

// ── Accessible combobox (WAI-ARIA 1.2 list autocomplete) ──
export function useCombo(items, onPick) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const id = useId().replace(/:/g, "");
  const show = open && items.length > 0;
  const pick = (i) => { onPick(items[i], i); setOpen(false); setActive(-1); };
  return {
    show, active, setActive, setOpen,
    input: {
      role: "combobox", "aria-expanded": show, "aria-controls": `${id}-l`, "aria-autocomplete": "list",
      "aria-activedescendant": show && active >= 0 ? `${id}-${active}` : undefined,
      onFocus: () => setOpen(true), onBlur: () => setTimeout(() => setOpen(false), 120),
      onKeyDown: (e) => {
        if (!show) { if (e.key === "ArrowDown" && items.length) { setOpen(true); setActive(0); e.preventDefault(); } return; }
        if (e.key === "ArrowDown") { e.preventDefault(); setActive(a => (a + 1) % items.length); }
        else if (e.key === "ArrowUp") { e.preventDefault(); setActive(a => (a <= 0 ? items.length - 1 : a - 1)); }
        else if (e.key === "Escape") { e.preventDefault(); setOpen(false); setActive(-1); }   // closing the list must not also clear what was typed (a search input clears itself on Escape)
        else if (e.key === "Enter" && active >= 0) { e.preventDefault(); pick(active); }
      },
    },
    list: { id: `${id}-l`, role: "listbox" },
    option: (i) => ({ id: `${id}-${i}`, role: "option", "aria-selected": i === active, onMouseDown: (e) => e.preventDefault(), onClick: () => pick(i), onPointerEnter: () => setActive(i) }),
  };
}

