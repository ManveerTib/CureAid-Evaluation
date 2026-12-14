// One evaluator per rule (Contract 3, "Per-rule check outcomes").
// Every evaluator returns { check, missing, confirm } where
//   check   = { rule, outcome, detail, evidence, source }
//   missing = profile field names the check needs (only for missing_info outcomes)
//   confirm = plain-language items to confirm with the program
// Evaluators never claim eligibility; details describe what the documented rule says.

import { DOCUMENTED_STATUSES, INSURANCE_TYPES, US_TERRITORIES } from './constants.js'
import { fplLimit, isValidFplTable, regionFigures, regionForState } from './fpl.js'

/** Tolerance for floating-point income comparisons. Income exactly at a limit is within it (≤). */
export const INCOME_EPSILON = 1e-6

/** Days after which a substantive verification is reported as old (source check only). */
export const STALE_VERIFICATION_DAYS = 365

const INSURANCE_LABELS = {
  commercial: 'commercial (private or employer) insurance',
  medicare: 'Medicare',
  medicaid: 'Medicaid',
  uninsured: 'no insurance',
  underinsured: 'underinsured coverage',
  other_government: 'other government coverage (such as VA or TRICARE)',
}

export function isDocumented(status) {
  return DOCUMENTED_STATUSES.includes(status)
}

function str(value) {
  return typeof value === 'string' && value.trim() ? value.trim() : null
}

function makeCheck(rule, outcome, detail, evidence = null, source = null) {
  return { rule, outcome, detail, evidence: str(evidence), source: str(source) }
}

function result(check, missing = [], confirm = []) {
  return { check, missing, confirm }
}

/** "$62,600" — whole dollars, US grouping, no locale dependence. */
export function money(n) {
  if (n === Infinity) return 'no upper limit'
  const rounded = Math.round(n)
  return `$${String(rounded).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`
}

function listLabels(codes) {
  const labels = codes.map((c) => INSURANCE_LABELS[c] || c)
  if (labels.length <= 1) return labels.join('')
  return `${labels.slice(0, -1).join(', ')} or ${labels[labels.length - 1]}`
}

function insuranceList(value) {
  if (!Array.isArray(value)) return []
  return [...new Set(value.filter((v) => typeof v === 'string' && INSURANCE_TYPES.includes(v) && v !== 'unknown'))]
}

// ---------------------------------------------------------------------------------------------
// Insurance
// ---------------------------------------------------------------------------------------------

/**
 * rules.insurance. Status not official/extracted → unverified. Profile insurance unknown →
 * missing_info. In excludes → conflict. accepts non-empty is an allowlist: listed → satisfied;
 * underinsured and not listed → missing_info ("which kind of coverage"); else conflict.
 * accepts empty and not excluded → satisfied.
 */
export function evaluateInsurance(rule, profile, note = '') {
  const suffix = note ? ` ${note}` : ''
  if (!rule || typeof rule !== 'object' || !isDocumented(rule.status)) {
    return result(
      makeCheck('insurance', 'unverified', `Which insurance types this program accepts is not documented.${suffix}`, rule?.evidence, rule?.source),
      [],
      ['Ask whether the program accepts your type of insurance.'],
    )
  }
  const evidence = rule.evidence
  const source = rule.source
  const ins = profile.insurance
  if (ins === 'unknown') {
    return result(
      makeCheck('insurance', 'missing_info', `Add your insurance type to compare with this program's insurance rules.${suffix}`, evidence, source),
      ['insurance'],
    )
  }
  const accepts = insuranceList(rule.accepts)
  const excludes = insuranceList(rule.excludes)
  const label = INSURANCE_LABELS[ins]
  if (excludes.includes(ins)) {
    return result(makeCheck('insurance', 'conflict', `The program's rules exclude people with ${label}.${suffix}`, evidence, source))
  }
  if (accepts.length > 0) {
    if (accepts.includes(ins)) {
      return result(makeCheck('insurance', 'satisfied', `The program's rules list ${label} as accepted.${suffix}`, evidence, source))
    }
    if (ins === 'underinsured') {
      return result(
        makeCheck(
          'insurance',
          'missing_info',
          `The program accepts ${listLabels(accepts)}. Which kind of coverage do you have?${suffix}`,
          evidence,
          source,
        ),
        ['insurance'],
        [`Confirm whether your coverage counts as ${listLabels(accepts)}.`],
      )
    }
    return result(
      makeCheck('insurance', 'conflict', `The program accepts only ${listLabels(accepts)}; ${label} is not listed.${suffix}`, evidence, source),
    )
  }
  const confirm = []
  if (ins === 'underinsured' && excludes.length > 0) {
    confirm.push(`Confirm your coverage is not ${listLabels(excludes)}, which the program excludes.`)
  }
  return result(
    makeCheck('insurance', 'satisfied', `The program's rules do not exclude ${label}.${suffix}`, evidence, source),
    [],
    confirm,
  )
}

// ---------------------------------------------------------------------------------------------
// Income
// ---------------------------------------------------------------------------------------------

/** Compare the profile's income (annualIncome wins over incomeRange) with a dollar limit. */
export function compareIncome(profile, limit) {
  if (profile.annualIncome !== null) {
    return profile.annualIncome <= limit + INCOME_EPSILON ? 'within' : 'over'
  }
  const [min, max] = profile.incomeRange
  if (max <= limit + INCOME_EPSILON) return 'within'
  if (min > limit + INCOME_EPSILON) return 'over'
  return 'straddles'
}

function describeIncome(profile) {
  if (profile.annualIncome !== null) return `Your income of ${money(profile.annualIncome)}`
  const [min, max] = profile.incomeRange
  if (max === Infinity) return `Your income range (${money(min)} or more)`
  return `Your income range (${money(min)}–${money(max)})`
}

function incomeOutcome(profile, limit, limitText, evidence, source, suffix) {
  const cmp = compareIncome(profile, limit)
  const who = describeIncome(profile)
  if (cmp === 'within') {
    return result(makeCheck('income', 'satisfied', `${who} is at or under the program's limit of ${limitText}.${suffix}`, evidence, source))
  }
  if (cmp === 'over') {
    return result(makeCheck('income', 'conflict', `${who} is over the program's limit of ${limitText}.${suffix}`, evidence, source))
  }
  return result(
    makeCheck('income', 'missing_info', `${who} crosses the program's limit of ${limitText}.${suffix}`, evidence, source),
    ['income'],
    ['Confirm your exact yearly household income with the program.'],
  )
}

function hasIncome(profile) {
  return profile.annualIncome !== null || profile.incomeRange !== null
}

/**
 * rules.income. Status not official/extracted → unverified. type none → not_applicable;
 * unknown/other → unverified. fpl_percent needs income + householdSize (else missing_info) and an
 * FPL table (else unverified). absolute compares with annualMax. Income at the limit is within it.
 */
export function evaluateIncome(rule, profile, fplTable, note = '') {
  const suffix = note ? ` ${note}` : ''
  if (!rule || typeof rule !== 'object') {
    return result(
      makeCheck('income', 'unverified', `Whether this program has an income limit is not documented.${suffix}`),
      [],
      ['Ask whether the program has an income limit.'],
    )
  }
  const { evidence, source, type } = rule
  if (!isDocumented(rule.status)) {
    return result(
      makeCheck('income', 'unverified', `This program's income rules are not documented from a source.${suffix}`, evidence, source),
      [],
      ['Ask whether the program has an income limit.'],
    )
  }
  if (type === 'none') {
    return result(makeCheck('income', 'not_applicable', `The program lists no income limit.${suffix}`, evidence, source))
  }
  if (type === 'fpl_percent') {
    const pct = rule.fplPercent
    if (typeof pct !== 'number' || !Number.isFinite(pct) || pct <= 0) {
      return result(
        makeCheck('income', 'unverified', `The program has an income limit but its percentage is not recorded.${suffix}`, evidence, source),
        [],
        ['Ask what the program\'s income limit is.'],
      )
    }
    if (!isValidFplTable(fplTable)) {
      return result(
        makeCheck(
          'income',
          'unverified',
          `The limit is ${pct}% of the federal poverty guideline, but no poverty-guideline table was supplied to compute it.${suffix}`,
          evidence,
          source,
        ),
        [],
        [`Ask the program what ${pct}% of the poverty guideline is for your household.`],
      )
    }
    const confirm = []
    if (!profile.state) {
      confirm.push('Income limits are higher in Alaska and Hawaii; tell the program which state you live in.')
    }
    const missing = []
    if (!hasIncome(profile)) missing.push('income')
    if (profile.householdSize === null) missing.push('householdSize')
    if (missing.length > 0) {
      const words = missing.map((m) => (m === 'income' ? 'yearly household income' : 'household size')).join(' and ')
      return result(
        makeCheck('income', 'missing_info', `Add your ${words} to compare with the program's limit of ${pct}% of the poverty guideline.${suffix}`, evidence, source),
        missing,
        confirm,
      )
    }
    const region = regionForState(profile.state)
    if (!regionFigures(fplTable, region)) {
      return result(
        makeCheck('income', 'unverified', `The poverty-guideline table has no figures for ${region === 'AK' ? 'Alaska' : 'Hawaii'}.${suffix}`, evidence, source),
        [],
        [`Ask the program what ${pct}% of the poverty guideline is for your household.`],
      )
    }
    const limit = fplLimit(pct, profile.householdSize, region, fplTable)
    const year = fplTable.year ? `${fplTable.year} ` : ''
    const where = region === 'contiguous' ? '' : region === 'AK' ? ', Alaska' : ', Hawaii'
    const limitText = `${money(limit)} (${pct}% of the ${year}poverty guideline for a household of ${profile.householdSize}${where})`
    const out = incomeOutcome(profile, limit, limitText, evidence, source, suffix)
    out.confirm = [...confirm, ...out.confirm]
    return out
  }
  if (type === 'absolute') {
    const max = rule.annualMax
    if (typeof max !== 'number' || !Number.isFinite(max) || max <= 0) {
      return result(
        makeCheck('income', 'unverified', `The program has an income limit but the amount is not recorded.${suffix}`, evidence, source),
        [],
        ['Ask what the program\'s income limit is.'],
      )
    }
    if (!hasIncome(profile)) {
      return result(
        makeCheck('income', 'missing_info', `Add your yearly household income to compare with the program's limit of ${money(max)}.${suffix}`, evidence, source),
        ['income'],
      )
    }
    return incomeOutcome(profile, max, `${money(max)} a year`, evidence, source, suffix)
  }
  return result(
    makeCheck('income', 'unverified', `Whether this program has an income limit is not documented.${suffix}`, evidence, source),
    [],
    ['Ask whether the program has an income limit.'],
  )
}

/** Unverified income/insurance check used when matched medications carry different terms. */
export function differingTermsCheck(ruleName, medNames) {
  return result(
    makeCheck(ruleName, 'unverified', `This program's ${ruleName} terms differ between the medications that matched (${medNames.join(', ')}).`),
    [],
    [`Confirm which ${ruleName} terms apply to your medication.`],
  )
}

// ---------------------------------------------------------------------------------------------
// Geography
// ---------------------------------------------------------------------------------------------

function stateList(value) {
  if (!Array.isArray(value)) return []
  return value.filter((s) => typeof s === 'string').map((s) => s.trim().toUpperCase())
}

/**
 * geography. scope us → satisfied; state: blank → missing_info, listed → satisfied, else conflict;
 * unknown → unverified. Undocumented status → unverified (an undocumented rule cannot conflict).
 * scope local: blank → missing_info, state not listed → conflict, otherwise unverified (we do not
 * collect city/county).
 */
export function evaluateGeography(geo, profile) {
  if (!geo || typeof geo !== 'object' || !['us', 'state', 'local'].includes(geo.scope)) {
    return result(
      makeCheck('geography', 'unverified', 'Where this program operates is not documented.', geo?.evidence, geo?.source),
      [],
      ['Ask whether the program serves people where you live.'],
    )
  }
  const { evidence, source, scope } = geo
  if (!isDocumented(geo.status)) {
    return result(
      makeCheck('geography', 'unverified', 'The area this program serves is not documented from a source.', evidence, source),
      [],
      ['Ask whether the program serves people where you live.'],
    )
  }
  const state = profile.state
  if (scope === 'us') {
    const confirm = []
    if (state && US_TERRITORIES.includes(state) && geo.territories !== true) {
      confirm.push('Ask whether the program serves residents of US territories.')
    }
    return result(makeCheck('geography', 'satisfied', 'The program serves people across the US.', evidence, source), [], confirm)
  }
  const states = stateList(geo.states)
  if (!state) {
    return result(makeCheck('geography', 'missing_info', 'Add your state: this program serves only some areas.', evidence, source), ['state'])
  }
  if (states.length > 0 && !states.includes(state)) {
    return result(makeCheck('geography', 'conflict', `The program serves only ${states.join(', ')}.`, evidence, source))
  }
  if (scope === 'state' && states.includes(state)) {
    return result(makeCheck('geography', 'satisfied', `The program serves residents of ${state}.`, evidence, source))
  }
  if (scope === 'state') {
    return result(
      makeCheck('geography', 'unverified', 'The program serves only some states, but which ones is not recorded.', evidence, source),
      [],
      ['Ask whether the program serves people in your state.'],
    )
  }
  return result(
    makeCheck('geography', 'unverified', 'The program serves only certain local areas.', evidence, source),
    [],
    ['Ask whether the program serves your city or county.'],
  )
}

// ---------------------------------------------------------------------------------------------
// Funding
// ---------------------------------------------------------------------------------------------

/**
 * funding. open → satisfied; closed / waitlist → conflict outcome (classification becomes
 * funding_unavailable); anything else → unverified, shown as "unknown", never assumed open.
 */
export function evaluateFunding(funding) {
  const f = funding && typeof funding === 'object' ? funding : {}
  const source = f.source
  const when = typeof f.checkedAt === 'string' && f.checkedAt ? ` (checked ${f.checkedAt.slice(0, 10)})` : ''
  if (f.status === 'open') {
    return result(makeCheck('funding', 'satisfied', `Funding was reported open${when}.`, null, source))
  }
  if (f.status === 'closed') {
    return result(
      makeCheck('funding', 'conflict', `Funding is closed${when}.`, null, source),
      [],
      ['Ask when the program expects to reopen.'],
    )
  }
  if (f.status === 'waitlist') {
    return result(
      makeCheck('funding', 'conflict', `The program has a waitlist${when}.`, null, source),
      [],
      ['Ask how to join the waitlist and how long it is.'],
    )
  }
  return result(
    makeCheck('funding', 'unverified', 'Funding status is unknown.', null, source),
    [],
    ['Ask whether the program is accepting applications now.'],
  )
}

// ---------------------------------------------------------------------------------------------
// Source (informational; never changes classification)
// ---------------------------------------------------------------------------------------------

/** Parse "YYYY-MM-DD…" to a UTC day number, or null. */
export function dayNumber(value) {
  if (typeof value !== 'string') return null
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(value)
  if (!m) return null
  const ms = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  return Number.isFinite(ms) ? Math.floor(ms / 86400000) : null
}

function nowDay(now) {
  if (now instanceof Date) {
    const ms = now.getTime()
    return Number.isFinite(ms) ? Math.floor(ms / 86400000) : null
  }
  if (typeof now === 'number' && Number.isFinite(now)) return Math.floor(now / 86400000)
  return dayNumber(now)
}

/**
 * provenance. satisfied when a person checked the terms against the official page
 * (verificationMethod "official-page-review" with a lastSubstantiveVerification date), unless
 * `now` is given and that date is more than STALE_VERIFICATION_DAYS old. Otherwise unverified.
 */
export function evaluateSource(provenance, now) {
  const p = provenance && typeof provenance === 'object' ? provenance : {}
  const source = Array.isArray(p.sources) ? p.sources.find((s) => typeof s === 'string' && s) || null : null
  const verifiedDay = dayNumber(p.lastSubstantiveVerification)
  if (p.verificationMethod === 'official-page-review' && verifiedDay !== null) {
    const date = p.lastSubstantiveVerification.slice(0, 10)
    const today = nowDay(now)
    if (today !== null && today - verifiedDay > STALE_VERIFICATION_DAYS) {
      return result(
        makeCheck('source', 'unverified', `Terms were last checked against the official page on ${date}, over a year ago.`, null, source),
        [],
        ['Confirm the current terms on the official program page.'],
      )
    }
    return result(makeCheck('source', 'satisfied', `Terms were checked against the official page on ${date}.`, null, source))
  }
  return result(
    makeCheck('source', 'unverified', 'These terms have not been checked by a person against the official program page.', null, source),
    [],
    ['Confirm the current terms on the official program page.'],
  )
}
