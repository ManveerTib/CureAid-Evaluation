import { describe, expect, it } from 'vitest'
import { classify } from '../../../src/engine/classify.js'
import { effectiveRule } from '../../../src/engine/evaluate.js'
import {
  CATEGORIES,
  CLASSIFICATIONS,
  INSURANCE_TYPES,
  OUTCOMES,
  match,
  normalizeMedication,
} from '../../../src/engine/index.js'
import { conditionMatches } from '../../../src/engine/relevance.js'
import { FPL, catalog, documented, program } from './fixtures.js'

const opts = { fpl: FPL }
const one = (prog, profile = {}, o = opts) => match(profile, [prog], o)[0]
const outcome = (result, rule) => result.checks.find((c) => c.rule === rule)?.outcome

describe('exports', () => {
  it('exposes frozen enumerations', () => {
    expect(CLASSIFICATIONS).toEqual(['potential_match', 'needs_info', 'unverified', 'funding_unavailable', 'conflict'])
    expect(INSURANCE_TYPES).toContain('underinsured')
    expect(CATEGORIES).toHaveLength(12)
    expect(OUTCOMES).toHaveLength(5)
    expect(Object.isFrozen(CLASSIFICATIONS)).toBe(true)
  })
  it('normalizeMedication is exported', () => {
    expect(normalizeMedication('zentrava', catalog()).matched).toBe(true)
  })
})

describe('result shape', () => {
  it('every result has the Contract 2 fields and every check the five keys', () => {
    for (const r of match({ medication: 'Zentrava', insurance: 'commercial' }, catalog(), opts)) {
      expect(Object.keys(r).sort()).toEqual(['checks', 'classification', 'confirm', 'missing', 'programId', 'rankKey', 'relevance'])
      for (const c of r.checks) {
        expect(Object.keys(c).sort()).toEqual(['detail', 'evidence', 'outcome', 'rule', 'source'])
        expect(OUTCOMES).toContain(c.outcome)
        expect(c.detail).not.toMatch(/\beligible|approved|guarantee/i)
      }
      expect(CLASSIFICATIONS).toContain(r.classification)
    }
  })
  it('programId is null when the program has no id', () => {
    const p = program()
    delete p.id
    expect(one(p).programId).toBeNull()
  })
})

describe('relevance gate', () => {
  it('no relevance fields → every program returned with relevance 0', () => {
    const rs = match({}, catalog(), opts)
    expect(rs).toHaveLength(5)
    expect(rs.every((r) => r.relevance === 0)).toBe(true)
  })
  it('medication only → only programs listing it', () => {
    const ids = match({ medication: 'zentrava' }, catalog(), opts).map((r) => r.programId).sort()
    expect(ids).toEqual(['zen-copay', 'zen-pap'])
  })
  it('unmatched medication → nothing', () => {
    expect(match({ medication: 'Nonexistium' }, catalog(), opts)).toEqual([])
  })
  it('medication, condition and query are ORed', () => {
    const ids = match({ medication: 'Lumiquel', condition: 'rheumatoid arthritis' }, catalog(), opts).map((r) => r.programId).sort()
    expect(ids).toEqual(['lumi-pap', 'ra-fund', 'zen-copay', 'zen-pap'])
  })
  it('need is ANDed with the others', () => {
    const ids = match({ medication: 'zentrava', need: 'copay_card' }, catalog(), opts).map((r) => r.programId)
    expect(ids).toEqual(['zen-copay'])
    expect(match({ need: 'transportation' }, catalog(), opts).map((r) => r.programId)).toEqual(['ride'])
  })
  it('condition matching is case-insensitive containment with a 4-char minimum', () => {
    expect(match({ condition: 'ARTHRITIS' }, catalog(), opts).map((r) => r.programId).sort()).toEqual(['ra-fund', 'zen-copay', 'zen-pap'])
    expect(match({ condition: 'rheumatoid arthritis, severe' }, catalog(), opts)).toHaveLength(3)
    expect(match({ condition: 'RA' }, catalog(), opts)).toEqual([])
    expect(conditionMatches('ra', 'rheumatoid arthritis')).toBe(false)
    expect(conditionMatches('gout flare', 'gout')).toBe(true)
    expect(conditionMatches('', 'gout')).toBe(false)
  })
  it('query matches brand, generic, condition, program name or sponsor (≥ 2 chars)', () => {
    const q = (query) => match({ query }, catalog(), opts).map((r) => r.programId).sort()
    expect(q('lumiquelide')).toEqual(['lumi-pap'])
    expect(q('Lumi Labs')).toEqual(['lumi-pap'])
    expect(q('relief fund')).toEqual(['ra-fund'])
    expect(q('psoriasis')).toEqual(['lumi-pap'])
    expect(q('rides')).toEqual(['ride'])
    expect(q('z')).toEqual([])
    expect(q('nothing at all')).toEqual([])
  })
  it('relevance scores: medication 3, condition 2, query 1, need 1', () => {
    const rel = (profile) => match(profile, catalog(), opts).map((r) => [r.programId, r.relevance])
    expect(rel({ medication: 'zentrava', condition: 'arthritis' })).toEqual(
      expect.arrayContaining([['zen-pap', 3], ['ra-fund', 2]]),
    )
    expect(rel({ query: 'ride' })).toEqual([['ride', 1]])
    expect(rel({ need: 'transportation' })).toEqual([['ride', 1]])
  })
  it('relevance checks are satisfied and explain what matched', () => {
    const r = match({ medication: 'Zentrava', query: 'base', need: 'manufacturer_pap', condition: 'arthritis' }, catalog(), opts)
      .find((x) => x.programId === 'zen-pap')
    expect(r.checks.slice(0, 4).map((c) => [c.rule, c.outcome])).toEqual([
      ['medication', 'satisfied'], ['condition', 'satisfied'], ['query', 'satisfied'], ['need', 'satisfied'],
    ])
    expect(r.checks[0].detail).toMatch(/Zentrava \(zentramab\)/)
  })
  it('fuzzy medication match explains itself and asks to confirm', () => {
    const r = match({ medication: 'Zentrvaa' }, catalog(), opts)[0]
    expect(r.checks[0].detail).toMatch(/spelling is close/)
    expect(r.confirm).toContain('Check that Zentrava is your medication.')
  })
  it('synonym medication match explains itself', () => {
    const progs = [program({ medications: [{ brand: null, generic: 'Acetaminophen' }] })]
    const r = match({ medication: 'paracetamol' }, progs, opts)[0]
    expect(r.checks[0].detail).toMatch(/another name for Acetaminophen/)
  })
  it('medication label falls back when names are missing', () => {
    const progs = [program({ medications: [{ brand: 'Solo' }, { brand: '', generic: '' }] })]
    expect(match({ medication: 'solo' }, progs, opts)[0].checks[0].detail).toMatch(/lists Solo\./)
  })
})

describe('classification precedence', () => {
  const conflictingEverything = program({
    funding: { status: 'closed' },
    rules: {
      insurance: { accepts: ['commercial'], ...documented },
      income: { type: 'fpl_percent', fplPercent: 100, ...documented },
    },
    geography: { scope: 'state', states: ['NY'], ...documented },
  })
  it('funding_unavailable beats conflict, needs_info and unverified', () => {
    const r = one(conflictingEverything, { insurance: 'medicare', state: 'CA' })
    expect(r.classification).toBe('funding_unavailable')
    expect(r.checks.find((c) => c.rule === 'funding').detail).toMatch(/closed/)
  })
  it('waitlist is funding_unavailable and says waitlist', () => {
    const r = one(program({ funding: { status: 'waitlist' } }))
    expect(r.classification).toBe('funding_unavailable')
    expect(r.checks.find((c) => c.rule === 'funding').detail).toMatch(/waitlist/)
  })
  it('conflict beats needs_info', () => {
    const p = { ...conflictingEverything, funding: { status: 'open' } }
    expect(one(p, { insurance: 'medicare' }).classification).toBe('conflict') // income + state missing too
  })
  it('geography conflict alone → conflict', () => {
    expect(one(program({ geography: { scope: 'state', states: ['NY'], ...documented } }), { state: 'CA' }).classification).toBe('conflict')
  })
  it('needs_info beats unverified', () => {
    const p = program({ rules: { insurance: { status: 'unknown' }, income: { type: 'absolute', annualMax: 1000, ...documented } } })
    const r = one(p, {})
    expect(outcome(r, 'insurance')).toBe('unverified')
    expect(r.classification).toBe('needs_info')
    expect(r.missing).toEqual(['income'])
  })
  it('unverified when insurance or income is unverified', () => {
    expect(one(program({ rules: { insurance: { status: 'unknown' } } })).classification).toBe('unverified')
    expect(one(program({ rules: { income: { type: 'unknown', status: 'unknown' } } }), { insurance: 'commercial' }).classification).toBe('unverified')
  })
  it('geography and funding unverified alone do not change potential_match', () => {
    const p = program({ geography: { scope: 'unknown' }, funding: { status: 'unknown' }, provenance: {} })
    const r = one(p, { insurance: 'commercial' })
    expect(outcome(r, 'geography')).toBe('unverified')
    expect(outcome(r, 'funding')).toBe('unverified')
    expect(outcome(r, 'source')).toBe('unverified')
    expect(r.classification).toBe('potential_match')
  })
  it('potential_match when documented rules are checked and none conflict', () => {
    expect(one(program(), { insurance: 'commercial' }).classification).toBe('potential_match')
  })
  it('classify handles a non-array', () => {
    expect(classify(null)).toBe('potential_match')
  })
})

describe('insurance scenarios through match()', () => {
  const allowlist = program({ rules: { insurance: { accepts: ['commercial'], excludes: [], ...documented } } })
  it('allowlist conflict: uninsured is not on a commercial-only list', () => {
    const r = one(allowlist, { insurance: 'uninsured' })
    expect(r.classification).toBe('conflict')
    expect(outcome(r, 'insurance')).toBe('conflict')
  })
  it('underinsured on an allowlist → needs_info with insurance missing', () => {
    const r = one(allowlist, { insurance: 'underinsured' })
    expect(r.classification).toBe('needs_info')
    expect(r.missing).toEqual(['insurance'])
  })
  it('missing insurance → needs_info', () => {
    expect(one(allowlist, {}).missing).toEqual(['insurance'])
  })
})

describe('income through match()', () => {
  const fplProg = program({ rules: { income: { type: 'fpl_percent', fplPercent: 250, householdBased: true, ...documented } } })
  const base = { insurance: 'commercial', state: 'TX' }
  it('at the limit → potential_match; $1 over → conflict', () => {
    expect(one(fplProg, { ...base, householdSize: 1, annualIncome: 25000 }).classification).toBe('potential_match')
    expect(one(fplProg, { ...base, householdSize: 1, annualIncome: 25001 }).classification).toBe('conflict')
  })
  it('straddling range → needs_info', () => {
    const r = one(fplProg, { ...base, householdSize: 2, incomeRange: [30000, 40000] })
    expect(r.classification).toBe('needs_info')
    expect(r.missing).toEqual(['income'])
  })
  it('no FPL table → unverified with a reason', () => {
    const r = one(fplProg, { ...base, householdSize: 1, annualIncome: 1 }, {})
    expect(r.classification).toBe('unverified')
    expect(r.checks.find((c) => c.rule === 'income').detail).toMatch(/no poverty-guideline table/)
  })
  it('missing state → AK/HI confirm note', () => {
    const r = one(fplProg, { insurance: 'commercial', householdSize: 1, annualIncome: 1 })
    expect(r.confirm.some((c) => /Alaska and Hawaii/.test(c))).toBe(true)
  })
  it('missing list is in canonical order', () => {
    const p = program({
      rules: { insurance: { accepts: ['commercial'], ...documented }, income: { type: 'fpl_percent', fplPercent: 100, ...documented } },
      geography: { scope: 'state', states: ['NY'], ...documented },
    })
    expect(one(p, {}).missing).toEqual(['insurance', 'income', 'householdSize', 'state'])
  })
})

describe('per-medication overrides (Contract 4)', () => {
  const multi = program({
    id: 'multi',
    medications: [
      { brand: 'Zentrava', generic: 'zentramab', rules: { income: { type: 'absolute', annualMax: 30000, ...documented } } },
      { brand: 'Orvanta', generic: 'orvantinib' },
      { brand: 'Pelzora', generic: 'zentramab', rules: { income: { type: 'absolute', annualMax: 90000, ...documented } } },
      { brand: 'Kexilor', generic: 'kexilorine', rules: 'bad' },
    ],
    rules: {
      insurance: { accepts: [], ...documented },
      income: { type: 'none', ...documented },
    },
  })
  const profile = { insurance: 'commercial', annualIncome: 50000 }
  it('the matched medication rule replaces the program rule', () => {
    const r = one(multi, { ...profile, medication: 'Zentrava' })
    expect(r.classification).toBe('conflict')
    expect(r.checks.find((c) => c.rule === 'income').detail).toMatch(/Terms for Zentrava \(zentramab\)/)
  })
  it('a medication without rules uses the program rule', () => {
    const r = one(multi, { ...profile, medication: 'Orvanta' })
    expect(outcome(r, 'income')).toBe('not_applicable')
    expect(r.classification).toBe('potential_match')
  })
  it('a malformed per-medication rules value is ignored', () => {
    expect(outcome(one(multi, { ...profile, medication: 'Kexilor' }), 'income')).toBe('not_applicable')
  })
  it('several matched medications with differing terms → unverified', () => {
    const r = one(multi, { ...profile, medication: 'zentramab' })
    expect(outcome(r, 'income')).toBe('unverified')
    expect(r.checks.find((c) => c.rule === 'income').detail).toMatch(/differ between the medications/)
    expect(r.classification).toBe('unverified')
  })
  it('no medication named → program rule plus a "terms differ by medication" confirm', () => {
    const r = one(multi, { ...profile, condition: 'arthritis' })
    expect(outcome(r, 'income')).toBe('not_applicable')
    expect(r.confirm).toContain("This program's income terms differ by medication; confirm the terms for yours.")
  })
  it('effectiveRule: identical override for several meds is used once', () => {
    const same = { type: 'none', ...documented }
    const p = program({ medications: [{ brand: 'A', rules: { income: same } }, { brand: 'B', rules: { income: same } }] })
    const eff = effectiveRule(p, 'income', p.medications)
    expect(eff.rule).toEqual(same)
    expect(eff.overriddenFor).toBe('A, B')
  })
  it('effectiveRule: program without rules', () => {
    const p = program({ medications: [{ brand: 'A' }] })
    p.rules = null
    expect(effectiveRule(p, 'income', p.medications).rule).toBeNull()
    p.medications = null
    expect(effectiveRule(p, 'income', []).rule).toBeNull()
  })
  it('override insurance rule too', () => {
    const p = program({
      medications: [{ brand: 'Zentrava', generic: 'zentramab', rules: { insurance: { accepts: ['medicare'], ...documented } } }],
    })
    expect(outcome(one(p, { medication: 'zentrava', insurance: 'commercial' }), 'insurance')).toBe('conflict')
  })
})

describe('exclusions become confirm items', () => {
  it('program and matched-medication exclusions are listed', () => {
    const p = program({
      medications: [{ brand: 'Zentrava', generic: 'zentramab', rules: { exclusions: [{ text: 'Not for trial participants' }] } }],
      rules: { exclusions: [{ text: 'US residents only' }, 'Must have a prescription', { text: '' }, 7] },
    })
    const r = one(p, { medication: 'zentrava' })
    expect(r.confirm).toEqual(expect.arrayContaining([
      'Check this program rule: US residents only',
      'Check this program rule: Must have a prescription',
      'Check this program rule: Not for trial participants',
    ]))
  })
})

describe('input hardening through match()', () => {
  it('never throws on hostile or malformed input', () => {
    const progs = [null, 7, 'x', [], { id: 'empty' }, program({ medications: [null, { brand: 5 }] }), ...catalog()]
    const profiles = [
      null, 'medication=x', { insurance: { toString: () => 'medicare' } }, { annualIncome: '1e400' },
      { householdSize: -1, incomeRange: [5, 'x'] }, { medication: 'ž'.repeat(100000) }, { state: '__proto__' },
      { query: '<script>', condition: {}, need: 'constructor' },
    ]
    for (const p of profiles) {
      expect(() => match(p, progs, opts)).not.toThrow()
      expect(() => match(p, progs, null)).not.toThrow()
    }
    expect(match({}, 'not an array', opts)).toEqual([])
  })
  it('a malformed program is unverified, not potential_match', () => {
    const r = match({}, [{ id: 'empty' }], opts)[0]
    expect(r.classification).toBe('unverified')
  })
  it('profile fields from URL strings are coerced', () => {
    const p = program({ rules: { income: { type: 'fpl_percent', fplPercent: 100, ...documented } } })
    const r = one(p, { insurance: 'Commercial', householdSize: '2', annualIncome: '15,000', state: 'ny' })
    expect(r.classification).toBe('potential_match')
  })
})

describe('ranking', () => {
  it('orders by classification, relevance, insurance, geography, income known, URL, verification date, name', () => {
    const doc = documented
    const make = (id, extra) => program({ id, name: id, ...extra })
    const progs = [
      make('conflict', { rules: { insurance: { accepts: ['medicare'], ...doc } } }),
      make('funding', { funding: { status: 'closed' } }),
      make('unverified', { rules: { insurance: { status: 'unknown' } } }),
      make('needs', { rules: { income: { type: 'absolute', annualMax: 9, ...doc } } }),
      make('z-no-url', { application: {} }),
      make('m-old', { provenance: { verificationMethod: 'official-page-review', lastSubstantiveVerification: '2098-01-01' } }),
      make('b-new', {}),
      make('a-new', {}),
      make('geo-unknown', { geography: { scope: 'unknown' } }),
      make('income-unknown', { rules: { income: { type: 'none', status: 'unknown' } } }),
      make('no-date', { provenance: {} }),
    ]
    // Both 'unverified' and 'income-unknown' classify as unverified with equal relevance.
    // Contract 3 ranks "insurance satisfied" next: income-unknown has a satisfied insurance
    // check, 'unverified' has an unverified one, so income-unknown sorts first.
    const ids = match({ insurance: 'commercial' }, progs, opts).map((r) => r.programId)
    expect(ids).toEqual([
      'a-new', 'b-new', 'm-old', 'no-date', 'z-no-url', 'geo-unknown',
      'needs',
      'income-unknown', 'unverified',
      'funding',
      'conflict',
    ])
  })
  it('relevance outranks rule quality within a classification', () => {
    const rs = match({ medication: 'zentrava', condition: 'arthritis', insurance: 'commercial' }, catalog(), opts)
    expect(rs.map((r) => [r.programId, r.classification])).toEqual([
      ['zen-copay', 'potential_match'], ['zen-pap', 'potential_match'], ['ra-fund', 'potential_match'],
    ])
  })
  it('rankKey explains the order and is deterministic', () => {
    const a = match({ medication: 'zentrava' }, catalog(), opts)
    const b = match({ medication: 'zentrava' }, [...catalog()].reverse(), opts)
    expect(a.map((r) => r.programId)).toEqual(b.map((r) => r.programId))
    expect(a[0].rankKey).toHaveLength(9)
    expect(a[0].rankKey[0]).toBe(CLASSIFICATIONS.indexOf(a[0].classification))
  })
  it('identical programs keep input order (stable) and sort by id', () => {
    const p1 = program({ id: 'b', name: 'Same' })
    const p2 = program({ id: 'a', name: 'Same' })
    expect(match({}, [p1, p2], opts).map((r) => r.programId)).toEqual(['a', 'b'])
    const n1 = program({ id: undefined, name: undefined })
    const n2 = program({ id: null, name: undefined })
    expect(match({}, [n1, n2], opts)).toHaveLength(2)
  })
})
