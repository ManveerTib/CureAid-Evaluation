// Builds the slim, quote-free copy of the dataset that ships in the website.
// ── App view ─────────────────────────────────────────────────────────────
/**
 * The slim copy of the dataset that ships in the website. It carries structured facts and statuses only: no quotes from
 * program pages (a short quote is still someone else's text), no notes, history or review ledger, and no cost figure unless it
 * matches the official-page read. The full dataset (data/programs.json) is internal and is used by the review tools.
 */
export function appView(programs) {
  const stripRule = (r) => { if (!r) return r; const { evidence, notes, byPathway, ...rest } = r; void evidence; void notes; void byPathway; return rest; };
  const cost = (a) => (a && a.status === "official" ? { published: a.published ?? null, cap: a.cap ?? null, status: "official" } : { published: null, cap: null, status: a?.status === "official" ? "official" : "unconfirmed" });
  const app = (a) => { if (!a) return a; const { notes, steps, documents, ...rest } = a; void notes; void steps; return { ...rest, documents: (documents || []).map((d) => ({ item: d.item, status: d.status })) }; };
  return programs.map((p) => ({
    id: p.id, legacyIds: p.legacyIds, name: p.name, sponsor: p.sponsor, categories: p.categories, conditions: p.conditions, specialty: p.specialty ?? null,
    geography: (({ evidence, notes, ...g }) => { void evidence; void notes; return g; })(p.geography),
    rules: { insurance: stripRule(p.rules.insurance), income: stripRule(p.rules.income) },
    assistance: cost(p.assistance), funding: { status: p.funding.status },
    application: app(p.application),
    medications: p.medications.map((m) => ({
      brand: m.brand, generic: m.generic ?? null, conditions: m.conditions, legacyId: m.legacyId,
      ...(m.rules ? { rules: Object.fromEntries(Object.entries(m.rules).map(([k, r]) => [k, k === "geography" ? (({ evidence, notes, ...g }) => { void evidence; void notes; return g; })(r) : stripRule(r)])) } : {}),
      ...(m.assistance ? { assistance: cost(m.assistance) } : {}),
      ...(m.application ? { application: app(m.application) } : {}),
    })),
    provenance: { lastSubstantiveVerification: p.provenance.lastSubstantiveVerification, lastLinkStatus: p.provenance.lastLinkStatus, lastLinkCheck: p.provenance.lastLinkCheck ?? null, lastAutomatedCheck: p.provenance.lastAutomatedCheck, humanReview: p.provenance.humanReview ?? null, sources: p.provenance.sources },
  }));
}


// ── Human review decisions ───────────────────────────────────────────────
export const REVIEW_FIELDS = ["phone", "hours", "cost", "insurance", "income", "geography", "link", "funding"];
const DECISIONS = ["confirm", "use_ours", "use_official", "edit", "reject", "skip"];
const UNKNOWN_RULE = { insurance: () => ({ accepts: [], excludes: [], status: "unknown", evidence: null, source: null }), income: () => ({ type: "unknown", fplPercent: null, annualMax: null, householdBased: null, status: "unknown", evidence: null, source: null }), geography: () => unknownGeography() };

/**
 * Apply decisions a person made with the review sheet (data/reviews/*.json). Only explicit decisions change anything; "skip" and
 * anything unlisted stay exactly as they were. Every applied decision is recorded in provenance.humanReview and the history.
 * files: [{ name, data: { reviewer, reviewedAt, decisions: [{ programId, field, decision, medication?, value?, source?, note? }] } }]
 */
export function applyReviews(programs, files) {
  const errors = [], applied = [];
  const out = programs.map((p) => structuredClone(p));
  for (const { name, data } of files) {
    if (!data || typeof data.reviewer !== "string" || !data.reviewer.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(data.reviewedAt || "") || !Array.isArray(data.decisions)) { errors.push(`${name}: needs reviewer, reviewedAt (YYYY-MM-DD) and decisions[]`); continue; }
    for (const [i, d] of data.decisions.entries()) {
      const at = `${name} decision ${i + 1}`;
      const p = out.find((x) => x.id === d.programId);
      if (!p) { errors.push(`${at}: unknown program "${d.programId}"`); continue; }
      if (!REVIEW_FIELDS.includes(d.field)) { errors.push(`${at}: unknown field "${d.field}"`); continue; }
      if (!DECISIONS.includes(d.decision)) { errors.push(`${at}: unknown decision "${d.decision}"`); continue; }
      if (d.decision === "skip") continue;
      const med = d.medication ? p.medications.find((m) => m.brand === d.medication) : null;
      if (d.medication && !med) { errors.push(`${at}: ${p.id} has no medication "${d.medication}"`); continue; }
      const led = (p.review || []).find((r) => r.field === d.field && (r.medication || null) === (d.medication || null));
      const drop = () => { if (led) p.review = p.review.filter((r) => r !== led); if (p.review && !p.review.length) delete p.review; };
      let ok = true;
      if (d.field === "phone" || d.field === "hours") {
        const obj = med ? (med.application = med.application || {}) : p.application;
        const key = d.field, st = `${d.field}Status`;
        let value;
        if (d.decision === "use_ours") value = led?.ours;
        else if (d.decision === "use_official") value = key === "phone" ? phonesIn(led?.official)[0] : led?.official;
        else if (d.decision === "edit") value = key === "phone" ? normalizePhone(d.value) : String(d.value || "").trim();
        else if (d.decision === "confirm") value = obj[key];
        else if (d.decision === "reject") value = null;
        if (d.decision !== "reject" && !value) { errors.push(`${at}: no ${key} value to use for "${d.decision}"`); ok = false; }
        else { obj[key] = value; obj[st] = value ? "human_confirmed" : "none"; drop(); }
      } else if (d.field === "cost") {
        const target = med || p;
        if (d.decision === "reject") target.assistance = { summary: null, published: null, cap: null, status: "unknown", source: null };
        else if (d.decision === "use_official" && led) { const [pub, cap] = String(led.official).split("; "); target.assistance = { summary: null, published: pub || null, cap: cap || null, status: "official", source: led.source }; }
        else if (d.decision === "edit" && d.value) target.assistance = { summary: null, published: String(d.value).trim(), cap: null, status: "official", source: d.source || null };
        else if (d.decision === "confirm" && (target.assistance || p.assistance).status === "official") { /* keep */ }
        else { errors.push(`${at}: "${d.decision}" does not apply to cost here`); ok = false; }
        if (ok) drop();
      } else if (d.field === "insurance" || d.field === "income" || d.field === "geography") {
        if (d.decision === "reject") { if (d.field === "geography") p.geography = UNKNOWN_RULE.geography(); else p.rules[d.field] = UNKNOWN_RULE[d.field](); }
        else if (d.decision !== "confirm") { errors.push(`${at}: only confirm or reject apply to ${d.field}; edit the data/verified file to change its content`); ok = false; }
      } else if (d.field === "link") {
        if (d.decision === "reject") p.provenance.lastLinkStatus = "broken"; else if (d.decision !== "confirm") { errors.push(`${at}: only confirm or reject apply to link`); ok = false; }
      } else if (d.field === "funding") {
        if (d.decision === "edit" && ["open", "closed", "waitlist", "unknown"].includes(d.value) && (d.value === "unknown" || /^https?:\/\//.test(d.source || ""))) p.funding = { status: d.value, checkedAt: data.reviewedAt, source: d.value === "unknown" ? null : d.source };
        else if (d.decision === "reject") p.funding = { status: "unknown", checkedAt: null, source: null };
        else if (d.decision !== "confirm") { errors.push(`${at}: funding needs edit with value (open|closed|waitlist|unknown) and, unless unknown, a source URL`); ok = false; }
      }
      if (!ok) continue;
      const hr = p.provenance.humanReview || { reviewer: data.reviewer.trim(), reviewedAt: data.reviewedAt, fields: [] };
      hr.reviewer = data.reviewer.trim(); hr.reviewedAt = data.reviewedAt;
      if (d.decision !== "reject" && !hr.fields.includes(d.field)) hr.fields.push(d.field);
      p.provenance.humanReview = hr;
      p.history.push({ date: data.reviewedAt, change: `Reviewed by a person: ${d.field} ${d.decision}${d.medication ? ` (${d.medication})` : ""}${d.note ? `. ${d.note}` : ""}`, by: `data/reviews/${name}`, source: d.source || p.application.url || "" });
      applied.push({ file: name, programId: p.id, field: d.field, decision: d.decision });
    }
  }
  return { programs: out, errors, applied };
}
