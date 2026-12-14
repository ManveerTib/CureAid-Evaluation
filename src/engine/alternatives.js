// Alternatives (Contract 3). Offered only from programs NOT already shown as potential_match or
// needs_info, each with a reason code and `because` (the blocking program ids + what blocked them).
//
//   same_medication  another program listing the searched medication that is not conflict /
//                    funding_unavailable (Contract 3; offered whether or not another program is blocked).
//   condition_fund   a foundation_grant / other program covering a condition listed on the
//                    searched medication's records, not conflict / funding_unavailable.
//                    Offered when a program for that medication is blocked, or few
//                    medication-cost programs were surfaced.
//   related_need     transportation / lodging / premium_assistance programs that are not
//                    conflict / funding_unavailable, offered when few medication-cost programs
//                    were surfaced.
//
// Never suggests a different medication or treatment: a program that lists medications is
// offered only if one of them is the searched medication.

import {
  CONDITION_FUND_CATEGORIES,
  MEDICATION_COST_CATEGORIES,
  RELATED_NEED_CATEGORIES,
} from './constants.js'
import { evaluateProgram } from './evaluate.js'
import { buildMedicationIndex, medicationPredicate, normalizeMedication, normalizeText } from './normalize.js'
import { sanitizeProfile } from './profile.js'
import { compareRankKeys } from './rank.js'
import { conditionMatches, programConditions, relevanceContext } from './relevance.js'

/** Fewer surfaced medication-cost programs than this counts as "few". */
export const FEW_RESULTS = 3

export const ALTERNATIVE_REASONS = Object.freeze(['same_medication', 'condition_fund', 'related_need'])

const SURFACED = ['potential_match', 'needs_info']
const BLOCKED = ['conflict', 'funding_unavailable']

function isObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function categoriesOf(program) {
  return Array.isArray(program.categories) ? program.categories : []
}

function medsOf(program) {
  return Array.isArray(program.medications) ? program.medications.filter(isObject) : []
}

function describeBlocker(result) {
  const checks = Array.isArray(result.checks) ? result.checks : []
  return {
    programId: result.programId,
    classification: result.classification,
    blockedBy: checks
      .filter((c) => isObject(c) && c.outcome === 'conflict')
      .map((c) => ({ rule: c.rule, detail: c.detail })),
  }
}

/**
 * alternatives(profile, programs, results, opts?) -> Alt[]
 * Alt = { programId, reason, classification, detail, because: [{ programId, classification, blockedBy: [{ rule, detail }] }] }
 * opts: { fpl, now } — the same options given to match(), used to classify alternatives that were
 * not in `results`.
 */
export function alternatives(profile, programs, results, opts = {}) {
  const p = sanitizeProfile(profile)
  const list = Array.isArray(programs) ? programs.filter(isObject) : []
  const res = Array.isArray(results) ? results.filter(isObject) : []
  const options = isObject(opts) ? opts : {}
  const programById = new Map(list.map((prog) => [prog.id, prog]))
  const resultById = new Map(res.map((r) => [r.programId, r]))

  const index = buildMedicationIndex(list)
  const medResult = p.medication ? normalizeMedication(p.medication, index) : null
  const predicate = medicationPredicate(medResult, index)
  const ctx = { relevance: relevanceContext(p, medResult, predicate), fpl: options.fpl, now: options.now }

  const coversSearched = (program) => Boolean(medResult && medResult.matched) && medsOf(program).some(predicate)

  const blockers = res.filter((r) => BLOCKED.includes(r.classification))
  const medBlockers = blockers.filter((r) => {
    const prog = programById.get(r.programId)
    return prog ? coversSearched(prog) : false
  })
  const surfacedIds = new Set(res.filter((r) => SURFACED.includes(r.classification)).map((r) => r.programId))
  const surfacedMedCost = res.filter((r) => {
    if (!SURFACED.includes(r.classification)) return false
    const prog = programById.get(r.programId)
    return prog ? categoriesOf(prog).some((c) => MEDICATION_COST_CATEGORIES.includes(c)) : false
  }).length
  const few = surfacedMedCost < FEW_RESULTS

  // Conditions listed on the searched medication's records, across the catalog.
  const searchedConditions = new Map()
  if (medResult && medResult.matched) {
    for (const prog of list) {
      for (const med of medsOf(prog)) {
        if (!predicate(med) || !Array.isArray(med.conditions)) continue
        for (const c of med.conditions) {
          const key = normalizeText(c)
          if (key && !searchedConditions.has(key)) searchedConditions.set(key, c.trim())
        }
      }
    }
  }
  const medName = medResult && medResult.matched ? medResult.brand || medResult.generic : null

  const alts = []
  for (const program of list) {
    if (surfacedIds.has(program.id)) continue
    const existing = resultById.get(program.id)
    if (existing && BLOCKED.includes(existing.classification)) continue
    const covers = coversSearched(program)
    if (medsOf(program).length > 0 && !covers) continue // never another medication's program

    let reason = null
    let detail = ''
    let because = []
    const cats = categoriesOf(program)
    if (covers) {
      // Contract 3: any other program covering the searched medication that is not conflict / funding_unavailable.
      // `because` lists the blocked medication programs when there are any (it may be empty).
      reason = 'same_medication'
      detail = `This program also lists ${medName}.`
      because = medBlockers
    } else {
      const conditionHit =
        searchedConditions.size > 0 && cats.some((c) => CONDITION_FUND_CATEGORIES.includes(c))
          ? programConditions(program).find((c) => {
              const key = normalizeText(c)
              return [...searchedConditions.keys()].some((s) => conditionMatches(s, key))
            })
          : undefined
      if (conditionHit && (medBlockers.length > 0 || few)) {
        reason = 'condition_fund'
        detail = `This program helps people with ${conditionHit.trim()}, a condition listed for ${medName}.`
        because = medBlockers
      } else if (few && cats.some((c) => RELATED_NEED_CATEGORIES.includes(c))) {
        const kinds = cats.filter((c) => RELATED_NEED_CATEGORIES.includes(c)).map((c) => c.replace(/_/g, ' '))
        reason = 'related_need'
        detail = `Few medication-cost programs matched; this program offers ${kinds.join(' and ')} help.`
        because = blockers
      }
    }
    if (!reason) continue

    const evaluated = evaluateProgram(program, p, ctx, { ignoreRelevance: true })
    const classification = existing ? existing.classification : evaluated.classification
    if (BLOCKED.includes(classification)) continue
    alts.push({
      programId: program.id === undefined ? null : program.id,
      reason,
      classification,
      detail,
      because: because.map(describeBlocker),
      rankKey: evaluated.rankKey,
    })
  }

  alts.sort(
    (a, b) => ALTERNATIVE_REASONS.indexOf(a.reason) - ALTERNATIVE_REASONS.indexOf(b.reason) || compareRankKeys(a.rankKey, b.rankKey),
  )
  return alts
}
