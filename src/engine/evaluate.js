// Evaluate one program against one (already sanitized) profile and build a Contract 2 Result.

import { classify } from './classify.js'
import { MISSING_FIELDS } from './constants.js'
import { buildRankKey } from './rank.js'
import { evaluateRelevance, medLabel } from './relevance.js'
import {
  differingTermsCheck,
  evaluateFunding,
  evaluateGeography,
  evaluateIncome,
  evaluateInsurance,
  evaluateSource,
  isDocumented,
} from './rules.js'

function isObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function overrideFor(med, key) {
  return isObject(med.rules) && isObject(med.rules[key]) ? med.rules[key] : null
}

/**
 * Pick the insurance or income rule to evaluate (Contract 4, per-medication terms).
 * When the profile's medication matched entries that carry `rules[key]`, those replace the
 * program-level rule (the whole sub-rule is replaced, not merged). If several matched entries
 * resolve to different rules, the result is { differs: [names] }.
 */
export function effectiveRule(program, key, matchedMeds) {
  const programRule = isObject(program.rules) && isObject(program.rules[key]) ? program.rules[key] : null
  const meds = Array.isArray(program.medications) ? program.medications.filter(isObject) : []
  if (matchedMeds.length === 0) {
    const varies = meds.some((m) => overrideFor(m, key))
    return { rule: programRule, overriddenFor: null, varies }
  }
  if (!matchedMeds.some((m) => overrideFor(m, key))) return { rule: programRule, overriddenFor: null, varies: false }
  const options = new Map()
  for (const med of matchedMeds) {
    const rule = overrideFor(med, key) || programRule
    const sig = JSON.stringify(rule)
    if (!options.has(sig)) options.set(sig, { rule, meds: [] })
    options.get(sig).meds.push(med)
  }
  if (options.size > 1) return { differs: matchedMeds.map(medLabel) }
  const only = [...options.values()][0]
  const overridden = only.meds.some((m) => overrideFor(m, key))
  return { rule: only.rule, overriddenFor: overridden ? only.meds.map(medLabel).join(', ') : null, varies: false }
}

function incomeRuleKnown(rule) {
  return isObject(rule) && isDocumented(rule.status) && ['fpl_percent', 'absolute', 'none'].includes(rule.type)
}

function exclusionTexts(program, matchedMeds) {
  const lists = []
  if (isObject(program.rules) && Array.isArray(program.rules.exclusions)) lists.push(program.rules.exclusions)
  for (const med of matchedMeds) {
    if (isObject(med.rules) && Array.isArray(med.rules.exclusions)) lists.push(med.rules.exclusions)
  }
  const out = []
  for (const list of lists) {
    for (const ex of list) {
      const text = isObject(ex) ? ex.text : ex
      if (typeof text === 'string' && text.trim()) out.push(`Check this program rule: ${text.trim()}`)
    }
  }
  return out
}

/**
 * evaluateProgram(program, profile, ctx, { ignoreRelevance }) -> Result | null
 * Returns null when the program fails the relevance gate (unless ignoreRelevance).
 * ctx: { relevance: relevanceContext, fpl, now }
 */
export function evaluateProgram(program, profile, ctx, { ignoreRelevance = false } = {}) {
  const rel = evaluateRelevance(program, ctx.relevance)
  if (!rel.relevant && !ignoreRelevance) return null

  const checks = [...rel.checks]
  const missing = new Set()
  const confirm = [...rel.confirm]
  const add = (out) => {
    checks.push(out.check)
    out.missing.forEach((m) => missing.add(m))
    confirm.push(...out.confirm)
  }

  let incomeKnown = false
  for (const key of ['insurance', 'income']) {
    const eff = effectiveRule(program, key, rel.matchedMeds)
    if (eff.differs) {
      add(differingTermsCheck(key, eff.differs))
      continue
    }
    const note = eff.overriddenFor ? `(Terms for ${eff.overriddenFor}.)` : ''
    add(key === 'insurance' ? evaluateInsurance(eff.rule, profile, note) : evaluateIncome(eff.rule, profile, ctx.fpl, note))
    if (eff.varies) confirm.push(`This program's ${key} terms differ by medication; confirm the terms for yours.`)
    if (key === 'income') incomeKnown = incomeRuleKnown(eff.rule)
  }
  add(evaluateGeography(program.geography, profile))
  add(evaluateFunding(program.funding))
  add(evaluateSource(program.provenance, ctx.now))
  confirm.push(...exclusionTexts(program, rel.matchedMeds))

  const classification = classify(checks)
  const rankKey = buildRankKey({ classification, relevance: rel.relevance, checks, incomeKnown, program })
  return {
    programId: program.id === undefined ? null : program.id,
    classification,
    relevance: rel.relevance,
    rankKey,
    checks,
    missing: MISSING_FIELDS.filter((f) => missing.has(f)),
    confirm: [...new Set(confirm)],
  }
}
