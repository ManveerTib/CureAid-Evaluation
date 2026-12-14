// Classification (Contract 3). First that applies wins:
//   funding_unavailable → conflict → needs_info → unverified → potential_match
// (the relevance gate runs before this, in relevance.js).
// Geography/funding/source `unverified` alone never change the classification.

/** Classify a list of checks. Returns one of CLASSIFICATIONS. */
export function classify(checks) {
  const list = Array.isArray(checks) ? checks : []
  if (list.some((c) => c.rule === 'funding' && c.outcome === 'conflict')) return 'funding_unavailable'
  if (list.some((c) => c.outcome === 'conflict')) return 'conflict'
  if (list.some((c) => c.outcome === 'missing_info')) return 'needs_info'
  if (list.some((c) => (c.rule === 'insurance' || c.rule === 'income') && c.outcome === 'unverified')) return 'unverified'
  return 'potential_match'
}
