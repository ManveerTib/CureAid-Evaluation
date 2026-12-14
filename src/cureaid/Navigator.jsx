// Compare programs: a fast filterable list for navigators, social workers and caregivers, with side-by-side comparison.
// No patient records, no accounts, nothing stored. Filters work on the bundled catalog in this browser.
import { useMemo, useState } from "react";
import { ExternalLink } from "lucide-react";
import { CATALOG, DATA_VERSION, isVerified, medsLabel, phoneView, statusText, verificationBadge } from "../data/catalog.js";
import { linkTo } from "./lib.js";
import { DEMO } from "../demo/mode.js";
import { addToPlan } from "./plan/store.js";

const CAT = [["", "Any type"], ["copay_card", "Copay card (as described in program text)"], ["manufacturer_pap", "Free medication program"], ["bridge_supply", "Bridge supply"]];
const INS = [["", "Any"], ["commercial", "Commercial insurance"], ["medicare", "Medicare"], ["medicaid", "Medicaid"], ["uninsured", "Uninsured"]];
const codes = (a) => (a && a.length ? a.join(", ").replace(/_/g, " ") : "—");
const incomeText = (r) => r.type === "fpl_percent" ? `≤ ${r.fplPercent}% of poverty level` : r.type === "none" ? "no limit stated" : r.type === "absolute" ? `≤ $${r.annualMax}` : "not stated";

export function Navigator({ go }) {
  const [text, setText] = useState("");
  const [cat, setCat] = useState("");
  const [ins, setIns] = useState("");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [okLinks, setOkLinks] = useState(false);
  const [sel, setSel] = useState([]);

  const rows = useMemo(() => {
    const t = text.trim().toLowerCase();
    return CATALOG.filter(p => (!t || [p.name, p.sponsor.name, p.conditions.join(" "), p.medications.map(m => `${m.brand} ${m.generic || ""}`).join(" ")].join(" ").toLowerCase().includes(t))
      && (!cat || p.categories.includes(cat))
      && (!ins || p.rules.insurance.accepts.includes(ins))
      && (!verifiedOnly || isVerified(p))
      && (!okLinks || p.provenance.lastLinkStatus === "ok"));
  }, [text, cat, ins, verifiedOnly, okLinks]);
  const toggle = (id) => setSel(s => s.includes(id) ? s.filter(x => x !== id) : s.length < 3 ? [...s, id] : s);
  const chosen = sel.map(id => CATALOG.find(p => p.id === id)).filter(Boolean);

  return (
    <div className="m-page">
      <section className="m-ph m-ph-tight"><div className="m-ph-in">
        <h1>Compare programs</h1>
        <p className="m-ph-lead">For navigators, social workers and caregivers. Filter by medication, sponsor or insurance, then compare up to three programs side by side. This is a reference list: there are no patient records or accounts here, and nothing you type is saved. Try the <a {...linkTo(go, "eligibility", { demo: "a" })}>fictional examples</a> to see how matching works.</p>
      </div></section>
      <div className="m-elig mx-wrap">
        <fieldset className="mx-fields"><legend>Filter</legend>
          <div className="mx-grid">
            <label>Medication, condition or sponsor<input type="search" value={text} onChange={e => setText(e.target.value)} /></label>
            <label>Type of help<select value={cat} onChange={e => setCat(e.target.value)}>{CAT.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
            <label>Accepts (when stated)<select value={ins} onChange={e => setIns(e.target.value)}>{INS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
          </div>
          {!DEMO && <>
          <label className="mx-persist"><input type="checkbox" checked={verifiedOnly} onChange={e => setVerifiedOnly(e.target.checked)} /> Only programs whose official page was read (automated, not yet reviewed by a person)</label>
          <label className="mx-persist"><input type="checkbox" checked={okLinks} onChange={e => setOkLinks(e.target.checked)} /> Only programs whose official link loaded at the last link check</label>
          </>}
        </fieldset>
        <p className="mx-count" aria-live="polite">{rows.length} of {CATALOG.length} programs · data version {DATA_VERSION}</p>

        {chosen.length > 0 && (
          <section aria-labelledby="cmp-h" className="mx-compare">
            <h2 id="cmp-h">Side by side</h2>
            <div className="mx-scroll"><table>
              <caption className="mx-sr">Comparison of {chosen.length} selected programs</caption>
              <thead><tr><th scope="col">&nbsp;</th>{chosen.map(p => <th scope="col" key={p.id} translate="no">{p.name}</th>)}</tr></thead>
              <tbody>
                <tr><th scope="row">Sponsor</th>{chosen.map(p => <td key={p.id} translate="no">{p.sponsor.name}</td>)}</tr>
                <tr><th scope="row">Medications</th>{chosen.map(p => <td key={p.id} translate="no">{medsLabel(p)}</td>)}</tr>
                <tr><th scope="row">Insurance accepted</th>{chosen.map(p => <td key={p.id}>{codes(p.rules.insurance.accepts)}<small>{statusText(p, "insurance", p.rules.insurance.status)}</small></td>)}</tr>
                <tr><th scope="row">Insurance not accepted</th>{chosen.map(p => <td key={p.id}>{codes(p.rules.insurance.excludes)}</td>)}</tr>
                <tr><th scope="row">Income</th>{chosen.map(p => <td key={p.id}>{incomeText(p.rules.income)}<small>{statusText(p, "income", p.rules.income.status)}</small></td>)}</tr>
                <tr><th scope="row">Area</th>{chosen.map(p => <td key={p.id}>{p.geography.scope === "us" ? "United States" : p.geography.scope}{p.geography.territories?.length ? `, plus ${p.geography.territories.join(", ")}` : ""}{p.geography.includesDC === true ? ", including DC" : p.geography.includesDC === false ? ", not DC" : ""}{p.geography.territoryNote ? " (and unnamed territories)" : ""}<small>{statusText(p, "geography", p.geography.status)}</small></td>)}</tr>
                <tr><th scope="row">Funding</th>{chosen.map(p => <td key={p.id}>{p.funding.status === "unknown" ? "Unknown" : p.funding.status}</td>)}</tr>
                <tr><th scope="row">{DEMO ? "Source" : "Official page read"}</th>{chosen.map(p => <td key={p.id}>{DEMO ? "Fictional" : isVerified(p) ? p.provenance.lastSubstantiveVerification : "Not verified"}</td>)}</tr>
                <tr><th scope="row">Official link</th>{chosen.map(p => <td key={p.id}>{p.application.url ? <a href={p.application.url} target="_blank" rel="noopener noreferrer">Open <ExternalLink size={12} aria-hidden="true" /></a> : "—"}<small>last check: {p.provenance.lastLinkStatus}</small></td>)}</tr>
                <tr><th scope="row">Phone</th>{chosen.map(p => { const ph = phoneView(p); return <td key={p.id}>{ph.number || "—"}{ph.note && <small>{ph.note}</small>}</td>; })}</tr>
                <tr><th scope="row"><span className="mx-sr">Actions</span></th>{chosen.map(p => <td key={p.id}><button type="button" className="m-btn m-btn-line" onClick={() => addToPlan(p.id)}>Add to plan</button></td>)}</tr>
              </tbody>
            </table></div>
          </section>
        )}

        <ul className="mx-list mx-rows">
          {rows.slice(0, 60).map(p => (
            <li key={p.id} className="mx-card mx-row">
              <label className="mx-pick"><input type="checkbox" checked={sel.includes(p.id)} disabled={!sel.includes(p.id) && sel.length >= 3} onChange={() => toggle(p.id)} /> <span className="mx-sr">Compare </span><b translate="no">{p.name}</b></label>
              <span className="mx-sub"><span translate="no">{p.sponsor.name}</span> · <span translate="no">{medsLabel(p)}</span></span>
              <span className={`mx-badge ${isVerified(p) ? "ok" : ""}`}>{verificationBadge(p, false)}</span>
            </li>))}
        </ul>
        {rows.length > 60 && <p className="mx-hint">Showing the first 60. Narrow the filters to see the rest.</p>}
        <p className="mx-legal">Informational only. Terms change and are often only partly verified here. Confirm with each program before relying on any of it.</p>
      </div>
    </div>
  );
}
