// Evaluation build only: turn every link that leaves the site (web, phone, email) into inert text, now and whenever the page changes.
// This is a belt-and-braces layer on top of the fictional dataset (which has no URLs) and the build step that strips URLs from the guides.
const TITLE = "External links are turned off in the evaluation build";
function isOutsideUrl(raw) {
  if (!raw || raw.startsWith("#")) return false;
  if (/^(mailto|tel|sms):/i.test(raw)) return true;
  try { return new URL(raw, location.href).origin !== location.origin; } catch { return true; }
}
function isOutside(a) {
  const raw = a.getAttribute("href");
  if (!raw || raw.startsWith("#")) return false;
  if (/^(mailto|tel|sms):/i.test(raw)) return true;
  try { return new URL(raw, location.href).origin !== location.origin; } catch { return true; }
}
function neutralize(root) {
  // Anything that can send the browser elsewhere: links, image-map areas, SVG links, and form actions.
  for (const f of root.querySelectorAll ? root.querySelectorAll("form[action]") : []) { if (isOutsideUrl(f.getAttribute("action"))) { f.removeAttribute("action"); f.setAttribute("data-disabled-action", "1"); } }
  for (const el of root.querySelectorAll ? root.querySelectorAll("[*|href]") : []) {
    const x = el.getAttributeNS("http://www.w3.org/1999/xlink", "href"); if (x != null) { el.removeAttributeNS("http://www.w3.org/1999/xlink", "href"); }
  }
  for (const a of root.querySelectorAll ? root.querySelectorAll("a[href],area[href]") : []) {
    if (!isOutside(a)) continue;
    a.dataset.disabledHref = "1"; a.removeAttribute("href"); a.removeAttribute("target");
    a.setAttribute("role", "link"); a.setAttribute("aria-disabled", "true"); a.setAttribute("title", TITLE);
    a.classList.add("demo-link-off");
    // The link no longer opens anything, so do not tell screen-reader users that it opens a new tab.
    for (const sr of a.querySelectorAll(".sr-only")) if (/opens/i.test(sr.textContent)) sr.textContent = " (turned off in the evaluation build)";
  }
}
export function installLinkGuard() {
  neutralize(document);
  // Neutralizing the parent as well covers an added node that is itself a link, area or form.
  new MutationObserver((muts) => { for (const m of muts) { if (m.type === "attributes") neutralize(m.target.parentNode || document); for (const n of m.addedNodes) if (n.nodeType === 1) { neutralize(n.parentNode || document); neutralize(n); } } })
    .observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["href"] });
  document.addEventListener("submit", (e) => { const f = e.target; if (f && (f.dataset?.disabledAction || isOutsideUrl(f.getAttribute?.("action")))) { e.preventDefault(); e.stopPropagation(); } }, true);
  document.addEventListener("click", (e) => { const a = e.target.closest?.("a"); if (a && (a.dataset.disabledHref || (a.hasAttribute("href") && isOutside(a)))) { e.preventDefault(); e.stopPropagation(); } }, true);
}
