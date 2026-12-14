// Relevance gate (Contract 3): medication / condition / query are OR'd; `need` is AND'd with
// them when given. No relevance fields → every program is relevant (relevance 0).
// Relevance score: medication 3 > condition 2 > query or need 1.

import { normalizeText } from './normalize.js'

export const MIN_CONDITION_LENGTH = 4
export const MIN_QUERY_LENGTH = 2

/** Either string contains the other; the contained string must be ≥ 4 characters. */
export function conditionMatches(a, b) {
  if (!a || !b) return false
  if (a.includes(b) && b.length >= MIN_CONDITION_LENGTH) return true
  if (b.includes(a) && a.length >= MIN_CONDITION_LENGTH) return true
  return false
}

function medications(program) {
  return Array.isArray(program.medications) ? program.medications.filter((m) => m && typeof m === 'object') : []
}

function textList(value) {
  return Array.isArray(value) ? value.filter((v) => typeof v === 'string') : []
}

/** All condition strings on a program: program-level plus medication-level. */
export function programConditions(program) {
  const out = [...textList(program.conditions)]
  for (const med of medications(program)) out.push(...textList(med.conditions))
  return out
}

function medLabel(med) {
  const brand = typeof med.brand === 'string' && med.brand.trim() ? med.brand.trim() : null
  const generic = typeof med.generic === 'string' && med.generic.trim() ? med.generic.trim() : null
  if (brand && generic) return `${brand} (${generic})`
  return brand || generic || 'a listed medication'
}

export { medLabel }

function check(rule, detail) {
  return { rule, outcome: 'satisfied', detail, evidence: null, source: null }
}

/**
 * Prepare per-profile relevance context once per match() call.
 * medResult is the output of normalizeMedication; medPredicate from medicationPredicate.
 */
export function relevanceContext(profile, medResult, medPredicate) {
  const conditionKey = normalizeText(profile.condition)
  const queryKey = normalizeText(profile.query)
  return {
    medicationGiven: Boolean(profile.medication),
    medResult,
    medPredicate,
    conditionKey: conditionKey.length >= MIN_CONDITION_LENGTH ? conditionKey : '',
    conditionGiven: Boolean(profile.condition),
    queryKey: queryKey.length >= MIN_QUERY_LENGTH ? queryKey : '',
    queryGiven: Boolean(profile.query),
    need: profile.need,
  }
}

/**
 * evaluateRelevance(program, ctx) ->
 *   { relevant, relevance, checks, matchedMeds, confirm }
 */
export function evaluateRelevance(program, ctx) {
  const checks = []
  const confirm = []
  const meds = medications(program)

  // Medication
  const matchedMeds = ctx.medResult && ctx.medResult.matched ? meds.filter(ctx.medPredicate) : []
  const medMatch = matchedMeds.length > 0
  if (medMatch) {
    const names = matchedMeds.map(medLabel).join(', ')
    const r = ctx.medResult
    let how = ''
    if (r.via === 'fuzzy') {
      how = ` We read "${r.input.trim()}" as ${r.brand || r.generic} because the spelling is close.`
      confirm.push(`Check that ${r.brand || r.generic} is your medication.`)
    } else if (r.via === 'synonym') {
      how = ` "${r.input.trim()}" is another name for ${r.brand || r.generic}.`
    }
    checks.push(check('medication', `The program lists ${names}.${how}`))
  }

  // Condition
  let condMatch = false
  if (ctx.conditionKey) {
    const hit = programConditions(program).find((c) => conditionMatches(ctx.conditionKey, normalizeText(c)))
    if (hit) {
      condMatch = true
      checks.push(check('condition', `The program lists the condition ${hit.trim()}.`))
    }
  }

  // Free-text query: the query must appear inside one of these fields.
  let queryMatch = false
  if (ctx.queryKey) {
    const fields = []
    for (const med of meds) {
      if (typeof med.brand === 'string') fields.push(['medication', med.brand])
      if (typeof med.generic === 'string') fields.push(['medication', med.generic])
    }
    for (const c of programConditions(program)) fields.push(['condition', c])
    if (typeof program.name === 'string') fields.push(['program name', program.name])
    if (program.sponsor && typeof program.sponsor.name === 'string') fields.push(['sponsor', program.sponsor.name])
    const hit = fields.find(([, value]) => normalizeText(value).includes(ctx.queryKey))
    if (hit) {
      queryMatch = true
      checks.push(check('query', `Your search matches the ${hit[0]} "${hit[1].trim()}".`))
    }
  }

  // Need (category)
  let needMatch = true
  if (ctx.need) {
    const categories = Array.isArray(program.categories) ? program.categories : []
    needMatch = categories.includes(ctx.need)
    if (needMatch) checks.push(check('need', `The program offers ${ctx.need.replace(/_/g, ' ')} help.`))
  }

  const primaryGiven = ctx.medicationGiven || ctx.conditionGiven || ctx.queryGiven
  const primaryMatch = medMatch || condMatch || queryMatch
  const relevant = (!primaryGiven || primaryMatch) && needMatch
  let relevance = 0
  if (medMatch) relevance = 3
  else if (condMatch) relevance = 2
  else if (queryMatch || (ctx.need && needMatch)) relevance = 1

  return { relevant, relevance, checks, matchedMeds, confirm }
}
