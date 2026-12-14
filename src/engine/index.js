// CureAid matching engine — public API (Contract 2, docs/engineering/PLAN.md).
// Pure ES module: no React, no DOM, no network. Runs in Node and the browser.
// The FPL table is a parameter (opts.fpl); the engine never imports it.
//
// The engine reports what documented program rules say about a profile. It never states that
// anyone is eligible, approved or guaranteed, and never estimates a chance of approval.

import { evaluateProgram } from './evaluate.js'
import { buildMedicationIndex, medicationPredicate, normalizeMedication as normalizeMedicationImpl } from './normalize.js'
import { sanitizeProfile } from './profile.js'
import { rankResults } from './rank.js'
import { relevanceContext } from './relevance.js'

export { CATEGORIES, CLASSIFICATIONS, INSURANCE_TYPES, OUTCOMES } from './constants.js'
export { povertyLine, incomeAsFplPercent, regionForState } from './fpl.js'
export { alternatives, ALTERNATIVE_REASONS } from './alternatives.js'
export { RANK_KEY_FIELDS, compareRankKeys } from './rank.js'
export { sanitizeProfile } from './profile.js'

/**
 * match(profile, programs, opts) -> Result[]
 * opts: { fpl: FPL table (Contract 3 shape), now: Date | epoch ms | "YYYY-MM-DD" }
 * Result: { programId, classification, relevance, rankKey, checks, missing, confirm }
 * Programs failing the relevance gate are omitted. Output is sorted by rankKey.
 */
export function match(profile, programs, opts = {}) {
  const p = sanitizeProfile(profile)
  const list = Array.isArray(programs) ? programs.filter((x) => x && typeof x === 'object' && !Array.isArray(x)) : []
  const options = opts && typeof opts === 'object' ? opts : {}
  const index = buildMedicationIndex(list)
  const medResult = p.medication ? normalizeMedicationImpl(p.medication, index) : null
  const ctx = {
    relevance: relevanceContext(p, medResult, medicationPredicate(medResult, index)),
    fpl: options.fpl,
    now: options.now,
  }
  const results = []
  for (const program of list) {
    const r = evaluateProgram(program, p, ctx)
    if (r) results.push(r)
  }
  return rankResults(results)
}

/**
 * normalizeMedication(text, programs) ->
 *   { input, brand|null, generic|null, matched, via: "brand|generic|synonym|fuzzy|none", kind, key, candidates? }
 */
export function normalizeMedication(text, programs) {
  return normalizeMedicationImpl(text, programs)
}
