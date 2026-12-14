// Defensive profile validation. Profiles may be built from untrusted URL parameters, so every
// field is type-checked and coerced; anything invalid is treated as not provided.

import {
  CATEGORIES,
  HOUSEHOLD_MAX,
  HOUSEHOLD_MIN,
  INSURANCE_TYPES,
  MAX_TEXT_LENGTH,
  US_STATES,
} from './constants.js'

const NUMERIC_STRING = /^\$?\s*\d{1,3}(,\d{3})+(\.\d+)?$|^\$?\s*\d+(\.\d+)?$/

/** Coerce a number or a plain numeric string ("52000", "$52,000.50") to a number; else NaN. */
export function toNumber(value) {
  if (typeof value === 'number') return value
  if (typeof value !== 'string') return NaN
  const trimmed = value.trim()
  if (trimmed.length > 20 || !NUMERIC_STRING.test(trimmed)) return NaN
  return Number(trimmed.replace(/[$,\s]/g, ''))
}

function cleanText(value) {
  if (typeof value !== 'string') return null
  const text = value.slice(0, MAX_TEXT_LENGTH).trim()
  return text ? text : null
}

function cleanIncome(value) {
  const n = toNumber(value)
  return Number.isFinite(n) && n >= 0 ? n : null
}

function cleanRangeBound(value, openValue) {
  if (value === null || value === undefined || value === '') return openValue
  if (value === Infinity && openValue === Infinity) return Infinity
  const n = toNumber(value)
  return Number.isFinite(n) && n >= 0 ? n : undefined
}

/**
 * incomeRange: [min, max]. A missing min reads as 0; a missing (null/undefined/"") or Infinity max
 * reads as open-ended (Infinity). Negative or non-numeric bounds invalidate the range. min > max
 * is swapped. A range with neither bound is treated as missing.
 */
function cleanRange(value) {
  if (!Array.isArray(value) || value.length !== 2) return null
  const [rawMin, rawMax] = value
  const minGiven = !(rawMin === null || rawMin === undefined || rawMin === '')
  const maxGiven = !(rawMax === null || rawMax === undefined || rawMax === '')
  if (!minGiven && !maxGiven) return null
  let min = cleanRangeBound(rawMin, 0)
  let max = cleanRangeBound(rawMax, Infinity)
  if (min === undefined || max === undefined || min === Infinity) return null
  if (min > max) [min, max] = [max, min]
  return [min, max]
}

function cleanHousehold(value) {
  const n = toNumber(value)
  return Number.isInteger(n) && n >= HOUSEHOLD_MIN && n <= HOUSEHOLD_MAX ? n : null
}

function cleanState(value) {
  if (typeof value !== 'string') return null
  const code = value.trim().toUpperCase()
  return US_STATES.includes(code) ? code : null
}

function cleanInsurance(value) {
  if (typeof value !== 'string') return 'unknown'
  const code = value.trim().toLowerCase()
  return INSURANCE_TYPES.includes(code) ? code : 'unknown'
}

function cleanNeed(value) {
  if (typeof value !== 'string') return null
  const code = value.trim().toLowerCase()
  return CATEGORIES.includes(code) ? code : null
}

/**
 * Return a new, validated profile. Never throws. Fields:
 * query, medication, condition (string|null), state (USPS code|null),
 * insurance (one of INSURANCE_TYPES; invalid → "unknown"), householdSize (int 1–20|null),
 * annualIncome (finite ≥ 0|null), incomeRange ([min,max]|null), need (category|null).
 */
// A relevance field (medication / condition / query) that was supplied but is not usable text (a number,
// an object...) must not silently widen the search to "everything": it is kept as an unusable value that matches nothing.
// Conservative decision for spec gap 10 (see docs/engineering/engine.md).
export const UNUSABLE = '\u0000'
function cleanRelevant(v) {
  if (v == null || v === '') return null
  return typeof v === 'string' ? cleanText(v) : UNUSABLE
}

export function sanitizeProfile(raw) {
  const p = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}
  return {
    query: cleanRelevant(p.query),
    medication: cleanRelevant(p.medication),
    condition: cleanRelevant(p.condition),
    state: cleanState(p.state),
    insurance: cleanInsurance(p.insurance),
    householdSize: cleanHousehold(p.householdSize),
    annualIncome: cleanIncome(p.annualIncome),
    incomeRange: cleanRange(p.incomeRange),
    need: cleanNeed(p.need),
  }
}
