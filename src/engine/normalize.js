// Text and medication-name normalization (Contract 3, "Medication normalization").
// Pure functions: no DOM, no network, no globals.

import { MAX_TEXT_LENGTH } from './constants.js'
import { SYNONYMS } from './synonyms.js'

/**
 * Normalize free text for comparison: remove ®/™/©, NFKD, strip diacritics, lowercase, remove
 * apostrophes, turn every other run of non-letter/non-digit characters into one space, trim.
 * Non-strings become "". Input is capped at MAX_TEXT_LENGTH characters before processing.
 */
export function normalizeText(value) {
  if (typeof value !== 'string') return ''
  return value
    .slice(0, MAX_TEXT_LENGTH)
    .replace(/[®™©℠]/g, '') // before NFKD, which would expand ™ to "TM"
    .normalize('NFKD')
    .replace(/\p{M}+/gu, '')
    .toLowerCase()
    .replace(/['’‘`]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
}

/**
 * Damerau–Levenshtein distance (unrestricted: insertions, deletions, substitutions and
 * transpositions of adjacent characters, with edits allowed between transposed characters).
 * Lowrance–Wagner algorithm, O(|a|·|b|). Works on code points.
 */
export function damerauLevenshtein(a, b) {
  const s = Array.from(typeof a === 'string' ? a : '')
  const t = Array.from(typeof b === 'string' ? b : '')
  const la = s.length
  const lb = t.length
  if (la === 0) return lb
  if (lb === 0) return la
  const INF = la + lb
  const lastRow = new Map()
  // d has (la + 2) rows and (lb + 2) columns; row/column 0 hold the sentinel INF.
  const d = []
  for (let i = 0; i <= la + 1; i++) d.push(new Array(lb + 2).fill(0))
  d[0][0] = INF
  for (let i = 0; i <= la; i++) {
    d[i + 1][0] = INF
    d[i + 1][1] = i
  }
  for (let j = 0; j <= lb; j++) {
    d[0][j + 1] = INF
    d[1][j + 1] = j
  }
  for (let i = 1; i <= la; i++) {
    let lastMatchCol = 0
    for (let j = 1; j <= lb; j++) {
      const i1 = lastRow.get(t[j - 1]) || 0
      const j1 = lastMatchCol
      let cost = 1
      if (s[i - 1] === t[j - 1]) {
        cost = 0
        lastMatchCol = j
      }
      d[i + 1][j + 1] = Math.min(
        d[i][j] + cost, // substitution / match
        d[i + 1][j] + 1, // insertion
        d[i][j + 1] + 1, // deletion
        d[i1][j1] + (i - i1 - 1) + 1 + (j - j1 - 1), // transposition
      )
    }
    lastRow.set(s[i - 1], i)
  }
  return d[la + 1][lb + 1]
}

/** Fuzzy threshold by normalized input length: none under 4, ≤1 for 4–7, ≤2 for ≥8. */
export function fuzzyThreshold(length) {
  if (length < 4) return -1
  if (length <= 7) return 1
  return 2
}

function addToSetMap(map, key, value) {
  if (!map.has(key)) map.set(key, new Set())
  if (value) map.get(key).add(value)
}

/**
 * Build a lookup index of every brand and generic name in a catalog.
 * Accepts anything; non-array input or malformed records are ignored.
 */
export function buildMedicationIndex(programs) {
  const brands = new Map() // brandKey -> Set<genericKey>
  const generics = new Map() // genericKey -> Set<brandKey>
  const display = new Map() // key -> first display spelling seen
  const list = Array.isArray(programs) ? programs : []
  for (const program of list) {
    if (!program || typeof program !== 'object' || !Array.isArray(program.medications)) continue
    for (const med of program.medications) {
      if (!med || typeof med !== 'object') continue
      const bKey = normalizeText(med.brand)
      const gKey = normalizeText(med.generic)
      if (bKey) {
        addToSetMap(brands, bKey, gKey)
        if (!display.has(`b:${bKey}`)) display.set(`b:${bKey}`, med.brand.trim())
      }
      if (gKey) {
        addToSetMap(generics, gKey, bKey)
        if (!display.has(`g:${gKey}`)) display.set(`g:${gKey}`, med.generic.trim())
      }
    }
  }
  const names = [...new Set([...brands.keys(), ...generics.keys()])].sort()
  return { brands, generics, display, names, isMedicationIndex: true }
}

function onlyValue(set) {
  return set && set.size === 1 ? [...set][0] : null
}

/** Resolve a normalized catalog name to { kind, key, brand, generic } or null. Brands win. */
function resolveKey(index, key) {
  if (index.brands.has(key)) {
    const gKey = onlyValue(index.brands.get(key))
    return {
      kind: 'brand',
      key,
      brand: index.display.get(`b:${key}`),
      generic: gKey ? index.display.get(`g:${gKey}`) : null,
    }
  }
  if (index.generics.has(key)) {
    const bKey = onlyValue(index.generics.get(key))
    return {
      kind: 'generic',
      key,
      brand: bKey ? index.display.get(`b:${bKey}`) : null,
      generic: index.display.get(`g:${key}`),
    }
  }
  return null
}

function displayName(index, key) {
  return index.display.get(`b:${key}`) || index.display.get(`g:${key}`) || key
}

/**
 * normalizeMedication(text, programsOrIndex) ->
 *   { input, brand|null, generic|null, matched, via: "brand|generic|synonym|fuzzy|none",
 *     kind: "brand"|"generic"|null, key: normalized matched name|null, distance?, candidates? }
 *
 * Order: exact brand → exact generic → synonym table → fuzzy (inputs ≥ 4 chars, unique best
 * candidate only). A tie returns matched:false with `candidates`. Never maps to a different drug.
 */
export function normalizeMedication(text, programs) {
  const index = programs && programs.isMedicationIndex ? programs : buildMedicationIndex(programs)
  const input = typeof text === 'string' ? text.slice(0, MAX_TEXT_LENGTH) : ''
  const norm = normalizeText(input)
  const none = { input, brand: null, generic: null, matched: false, via: 'none', kind: null, key: null }
  if (!norm) return none

  const exact = resolveKey(index, norm)
  if (exact) return { input, brand: exact.brand, generic: exact.generic, matched: true, via: exact.kind, kind: exact.kind, key: norm }

  const target = SYNONYMS.get(norm)
  if (target) {
    const viaSynonym = resolveKey(index, target)
    if (viaSynonym) {
      return { input, brand: viaSynonym.brand, generic: viaSynonym.generic, matched: true, via: 'synonym', kind: viaSynonym.kind, key: target }
    }
  }

  const length = Array.from(norm).length
  const threshold = fuzzyThreshold(length)
  if (threshold < 0) return none

  let best = Infinity
  let bestKeys = []
  for (const key of index.names) {
    if (Math.abs(Array.from(key).length - length) > threshold) continue
    const distance = damerauLevenshtein(norm, key)
    if (distance > threshold) continue
    if (distance < best) {
      best = distance
      bestKeys = [key]
    } else if (distance === best) {
      bestKeys.push(key)
    }
  }
  if (bestKeys.length === 1) {
    const hit = resolveKey(index, bestKeys[0])
    return { input, brand: hit.brand, generic: hit.generic, matched: true, via: 'fuzzy', kind: hit.kind, key: hit.key, distance: best }
  }
  if (bestKeys.length > 1) {
    return { ...none, candidates: bestKeys.map((k) => displayName(index, k)), distance: best }
  }
  return none
}

/**
 * Build a predicate that says whether one `medications[]` entry is the medication the profile
 * named. A brand match covers entries with that brand, plus brand-less entries whose generic is
 * the brand's (single) generic. A generic match covers entries with that generic, plus entries
 * of a brand known (from the catalog) to have that generic but whose own generic is blank.
 */
export function medicationPredicate(result, index) {
  if (!result || !result.matched || !result.key) return () => false
  if (result.kind === 'brand') {
    const gKey = onlyValue(index.brands.get(result.key))
    return (med) => {
      if (!med || typeof med !== 'object') return false
      const b = normalizeText(med.brand)
      if (b) return b === result.key
      return Boolean(gKey) && normalizeText(med.generic) === gKey
    }
  }
  const brandKeys = index.generics.get(result.key) || new Set()
  return (med) => {
    if (!med || typeof med !== 'object') return false
    const g = normalizeText(med.generic)
    if (g) return g === result.key
    const b = normalizeText(med.brand)
    return Boolean(b) && brandKeys.has(b)
  }
}
