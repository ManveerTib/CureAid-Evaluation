// Ranking (Contract 3): deterministic, explainable, stable.
//   1. classification: potential_match, needs_info, unverified, funding_unavailable, conflict
//   2. relevance: medication 3 > condition 2 > query/need 1 (> 0 when no relevance fields)
//   3. insurance check satisfied
//   4. geography check satisfied
//   5. income rule known (documented and type not "unknown")
//   6. has an application URL
//   7. newer provenance.lastSubstantiveVerification (missing sorts last)
//   8. name A→Z (case-insensitive, code-unit order so Node and browsers agree)
//   9. program id, then input position (final tie-breakers)
// No success probabilities and no dollar-value ranking.

import { CLASSIFICATIONS } from './constants.js'
import { dayNumber } from './rules.js'

/** Names of each rankKey position, for display/debugging. Lower values sort first. */
export const RANK_KEY_FIELDS = Object.freeze([
  'classification',
  'relevance',
  'insuranceSatisfied',
  'geographySatisfied',
  'incomeRuleKnown',
  'hasApplicationUrl',
  'verificationRecency',
  'name',
  'id',
])

const NO_DATE = Number.MAX_SAFE_INTEGER

/**
 * Build the rankKey for one result. Every element sorts ascending:
 * [classIndex, 3 − relevance, insurance ok ? 0 : 1, geography ok ? 0 : 1, income known ? 0 : 1,
 *  has URL ? 0 : 1, −verificationDay (or MAX_SAFE_INTEGER when missing), lowercased name, id]
 */
export function buildRankKey({ classification, relevance, checks, incomeKnown, program }) {
  const byRule = (rule) => checks.find((c) => c.rule === rule)
  const p = program && typeof program === 'object' ? program : {}
  const url = p.application && typeof p.application.url === 'string' && p.application.url.trim()
  const day = dayNumber(p.provenance && p.provenance.lastSubstantiveVerification)
  return [
    CLASSIFICATIONS.indexOf(classification),
    3 - relevance,
    byRule('insurance')?.outcome === 'satisfied' ? 0 : 1,
    byRule('geography')?.outcome === 'satisfied' ? 0 : 1,
    incomeKnown ? 0 : 1,
    url ? 0 : 1,
    day === null ? NO_DATE : -day,
    typeof p.name === 'string' ? p.name.trim().toLowerCase() : '',
    p.id === undefined || p.id === null ? '' : String(p.id),
  ]
}

/** Compare two rankKeys element by element (numbers numerically, strings by code unit). */
export function compareRankKeys(a, b) {
  const n = Math.min(a.length, b.length)
  for (let i = 0; i < n; i++) {
    const x = a[i]
    const y = b[i]
    if (x === y) continue
    if (typeof x === 'number' && typeof y === 'number') return x - y
    const sx = String(x)
    const sy = String(y)
    if (sx < sy) return -1
    if (sx > sy) return 1
  }
  return a.length - b.length
}

/** Sort results by rankKey; ties keep input order (Array.prototype.sort is stable). */
export function rankResults(results) {
  return [...results].sort((a, b) => compareRankKeys(a.rankKey, b.rankKey))
}
