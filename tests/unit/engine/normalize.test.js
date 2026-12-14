import { describe, expect, it } from 'vitest'
import {
  buildMedicationIndex,
  damerauLevenshtein,
  fuzzyThreshold,
  medicationPredicate,
  normalizeMedication,
  normalizeText,
} from '../../../src/engine/normalize.js'
import { SYNONYMS } from '../../../src/engine/synonyms.js'
import { program } from './fixtures.js'

const meds = (list) => [program({ id: 'x', medications: list })]

const CATALOG = [
  program({
    id: 'a',
    medications: [
      { brand: 'Zentrava', generic: 'zentramab' },
      { brand: 'Malvex', generic: 'malvexide' },
      { brand: 'Malvix', generic: 'malvixone' },
      { brand: 'Orvantaplex', generic: 'orvantinib' },
      { brand: 'Kex', generic: 'kexilorine' },
      { brand: 'Xarelto', generic: 'rivaroxaban' },
      { brand: null, generic: 'acetaminophen' },
      { brand: 'EpiPen', generic: 'epinephrine' },
    ],
  }),
  program({ id: 'b', medications: [{ brand: 'Zentrava-Biosim', generic: 'zentramab-abcd' }] }),
]

describe('normalizeText', () => {
  it('lowercases, trims and strips ® ™ ©', () => {
    expect(normalizeText('  ZENTRAVA®  ')).toBe('zentrava')
    expect(normalizeText('Zentrava™ Pen©')).toBe('zentrava pen')
  })
  it('removes apostrophes and turns punctuation into single spaces', () => {
    expect(normalizeText("Crohn's  Disease")).toBe('crohns disease')
    expect(normalizeText('zentramab-abcd')).toBe('zentramab abcd')
    expect(normalizeText('a.b,,c')).toBe('a b c')
  })
  it('strips diacritics and handles non-strings', () => {
    expect(normalizeText('Sjögren')).toBe('sjogren')
    expect(normalizeText(null)).toBe('')
    expect(normalizeText(42)).toBe('')
  })
  it('caps very long input', () => {
    expect(normalizeText('a'.repeat(10000)).length).toBe(120)
  })
})

describe('damerauLevenshtein', () => {
  it('computes classic distances', () => {
    expect(damerauLevenshtein('', 'abc')).toBe(3)
    expect(damerauLevenshtein('abc', '')).toBe(3)
    expect(damerauLevenshtein('kitten', 'sitting')).toBe(3)
    expect(damerauLevenshtein('same', 'same')).toBe(0)
  })
  it('counts an adjacent transposition as one edit', () => {
    expect(damerauLevenshtein('zentrava', 'zetnrava')).toBe(1)
  })
  it('is unrestricted (edits between transposed characters allowed)', () => {
    expect(damerauLevenshtein('ca', 'abc')).toBe(2)
  })
  it('treats non-strings as empty', () => {
    expect(damerauLevenshtein(null, 'ab')).toBe(2)
  })
  it('thresholds by length', () => {
    expect(fuzzyThreshold(3)).toBe(-1)
    expect(fuzzyThreshold(4)).toBe(1)
    expect(fuzzyThreshold(7)).toBe(1)
    expect(fuzzyThreshold(8)).toBe(2)
  })
})

describe('normalizeMedication', () => {
  it('matches exact brand case-insensitively with ®', () => {
    const r = normalizeMedication('ZENTRAVA®', CATALOG)
    expect(r).toMatchObject({ matched: true, via: 'brand', brand: 'Zentrava', generic: 'zentramab', input: 'ZENTRAVA®' })
  })
  it('matches exact generic', () => {
    const r = normalizeMedication('Zentramab', CATALOG)
    expect(r).toMatchObject({ matched: true, via: 'generic', generic: 'zentramab', brand: 'Zentrava' })
  })
  it('generic without a single brand returns brand null', () => {
    expect(normalizeMedication('acetaminophen', CATALOG)).toMatchObject({ via: 'generic', brand: null })
  })
  it('uses the synonym table', () => {
    expect(normalizeMedication('Paracetamol', CATALOG)).toMatchObject({ matched: true, via: 'synonym', generic: 'acetaminophen' })
    expect(normalizeMedication('Epi-Pen', CATALOG)).toMatchObject({ matched: true, via: 'synonym', brand: 'EpiPen' })
    expect(normalizeMedication('zeralto', CATALOG)).toMatchObject({ matched: true, via: 'synonym', brand: 'Xarelto' })
  })
  it('a synonym whose target is not in the catalog stays unmatched', () => {
    expect(normalizeMedication('salbutamol', CATALOG)).toMatchObject({ matched: false, via: 'none' })
  })
  it('fuzzy: distance 1 for a 4–7 character input', () => {
    const r = normalizeMedication('Malvez', CATALOG) // 6 chars, 1 from malvex, 2 from malvix
    expect(r).toMatchObject({ matched: true, via: 'fuzzy', brand: 'Malvex', distance: 1 })
  })
  it('fuzzy: distance 2 is rejected for a 4–7 character input', () => {
    expect(normalizeMedication('Zentrv', CATALOG).matched).toBe(false)
  })
  it('fuzzy: distance 2 for an input of 8+ characters', () => {
    const r = normalizeMedication('Zantrvaa', CATALOG)
    expect(damerauLevenshtein('zantrvaa', 'zentrava')).toBe(2)
    expect(r).toMatchObject({ matched: true, via: 'fuzzy', brand: 'Zentrava', distance: 2 })
  })
  it('fuzzy: distance 3 is rejected even for long input', () => {
    expect(normalizeMedication('Zxntrxvx', CATALOG).matched).toBe(false)
  })
  it('fuzzy transposition counts as 1', () => {
    expect(normalizeMedication('zetnrava', CATALOG)).toMatchObject({ matched: true, via: 'fuzzy', brand: 'Zentrava' })
  })
  it('short inputs (< 4 chars) get no fuzzy match but can match exactly', () => {
    expect(normalizeMedication('Kez', CATALOG)).toMatchObject({ matched: false, via: 'none' })
    expect(normalizeMedication('kex', CATALOG)).toMatchObject({ matched: true, via: 'brand', brand: 'Kex' })
  })
  it('a tie returns matched:false with candidates', () => {
    const r = normalizeMedication('Malvax', CATALOG)
    expect(r.matched).toBe(false)
    expect(r.via).toBe('none')
    expect(r.candidates.sort()).toEqual(['Malvex', 'Malvix'])
  })
  it('a biosimilar suffix is a different drug, not the reference brand', () => {
    const r = normalizeMedication('zentramab-abcd', CATALOG)
    expect(r).toMatchObject({ via: 'generic', generic: 'zentramab-abcd', brand: 'Zentrava-Biosim' })
  })
  it('empty and non-string input', () => {
    expect(normalizeMedication('', CATALOG)).toMatchObject({ matched: false, via: 'none' })
    expect(normalizeMedication(undefined, CATALOG)).toMatchObject({ matched: false, input: '' })
    expect(normalizeMedication('zentrava', null).matched).toBe(false)
  })
  it('accepts a prebuilt index', () => {
    const idx = buildMedicationIndex(CATALOG)
    expect(normalizeMedication('zentrava', idx).matched).toBe(true)
  })
  it('index skips malformed records', () => {
    const idx = buildMedicationIndex([null, 5, { medications: 'x' }, { medications: [null, { brand: 7 }] }])
    expect(idx.names).toEqual([])
  })
})

describe('synonym table', () => {
  it('never maps a biosimilar-suffixed name or a drug class', () => {
    for (const key of SYNONYMS.keys()) {
      expect(key).not.toMatch(/mab [a-z]{4}$/)
      expect(['glp1', 'statin', 'blood thinner']).not.toContain(key)
    }
  })
  it('keys and values are already normalized', () => {
    for (const [k, v] of SYNONYMS) {
      expect(normalizeText(k)).toBe(k)
      expect(normalizeText(v)).toBe(v)
      expect(k).not.toBe(v)
    }
  })
})

describe('medicationPredicate', () => {
  it('brand match covers brand-less entries with the same single generic, not other brands', () => {
    const list = meds([
      { brand: 'Zentrava', generic: 'zentramab' },
      { brand: null, generic: 'zentramab' },
      { brand: 'Other', generic: 'zentramab' },
    ])
    const idx = buildMedicationIndex([program({ medications: [{ brand: 'Zentrava', generic: 'zentramab' }] })])
    const pred = medicationPredicate(normalizeMedication('Zentrava', idx), idx)
    const m = list[0].medications
    expect(m.map(pred)).toEqual([true, true, false])
    expect(pred(null)).toBe(false)
  })
  it('generic match covers entries with that generic and generic-less entries of a known brand', () => {
    const idx = buildMedicationIndex(CATALOG)
    const pred = medicationPredicate(normalizeMedication('zentramab', idx), idx)
    expect(pred({ brand: 'Anything', generic: 'zentramab' })).toBe(true)
    expect(pred({ brand: 'Zentrava', generic: '' })).toBe(true)
    expect(pred({ brand: 'Zentrava-Biosim', generic: '' })).toBe(false)
    expect(pred({ brand: '', generic: '' })).toBe(false)
    expect(pred(null)).toBe(false)
  })
  it('unmatched result matches nothing', () => {
    const idx = buildMedicationIndex(CATALOG)
    expect(medicationPredicate(normalizeMedication('nothing', idx), idx)({ brand: 'nothing' })).toBe(false)
  })
})
