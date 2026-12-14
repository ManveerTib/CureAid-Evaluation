import { describe, expect, it } from 'vitest'
import { sanitizeProfile } from '../../../src/engine/profile.js'
import {
  dayNumber,
  differingTermsCheck,
  evaluateFunding,
  evaluateGeography,
  evaluateIncome,
  evaluateInsurance,
  evaluateSource,
  money,
} from '../../../src/engine/rules.js'
import { FPL, documented } from './fixtures.js'

const P = (raw) => sanitizeProfile(raw)
const ins = (rule, raw) => evaluateInsurance(rule, P(raw))
const inc = (rule, raw, fpl = FPL) => evaluateIncome(rule, P(raw), fpl)
const fplRule = (pct) => ({ type: 'fpl_percent', fplPercent: pct, householdBased: true, ...documented })

function expectCheckShape(out) {
  expect(Object.keys(out.check).sort()).toEqual(['detail', 'evidence', 'outcome', 'rule', 'source'])
  expect(typeof out.check.detail).toBe('string')
  expect(out.check.detail.length).toBeGreaterThan(0)
  expect(out.check.detail).not.toMatch(/eligible|approved|guarantee/i)
}

describe('insurance', () => {
  const allow = { accepts: ['commercial'], excludes: ['medicare'], ...documented }
  it('undocumented or missing rule → unverified (even with no profile insurance)', () => {
    for (const rule of [null, { accepts: ['commercial'], status: 'unknown' }, { accepts: [] }, 'x']) {
      const out = ins(rule, {})
      expectCheckShape(out)
      expect(out.check.outcome).toBe('unverified')
      expect(out.confirm.length).toBe(1)
    }
  })
  it('profile insurance unknown → missing_info with "insurance" missing', () => {
    const out = ins(allow, { insurance: 'unknown' })
    expect(out.check.outcome).toBe('missing_info')
    expect(out.missing).toEqual(['insurance'])
    expect(out.check.evidence).toBe('Quoted text')
    expect(out.check.source).toBe('https://example.org/terms')
  })
  it('excluded → conflict', () => {
    expect(ins(allow, { insurance: 'medicare' }).check.outcome).toBe('conflict')
  })
  it('allowlist: listed → satisfied, not listed → conflict', () => {
    expect(ins(allow, { insurance: 'commercial' }).check.outcome).toBe('satisfied')
    const out = ins(allow, { insurance: 'uninsured' })
    expect(out.check.outcome).toBe('conflict')
    expect(out.check.detail).toMatch(/accepts only/)
  })
  it('allowlist: underinsured not listed → missing_info asking which coverage', () => {
    const out = ins(allow, { insurance: 'underinsured' })
    expect(out.check.outcome).toBe('missing_info')
    expect(out.check.detail).toMatch(/Which kind of coverage/)
    expect(out.missing).toEqual(['insurance'])
    expect(out.confirm[0]).toMatch(/commercial/)
  })
  it('allowlist listing underinsured → satisfied', () => {
    expect(ins({ accepts: ['commercial', 'underinsured'], ...documented }, { insurance: 'underinsured' }).check.outcome).toBe('satisfied')
  })
  it('underinsured excluded → conflict', () => {
    expect(ins({ accepts: [], excludes: ['underinsured'], ...documented }, { insurance: 'underinsured' }).check.outcome).toBe('conflict')
  })
  it('empty accepts, not excluded → satisfied; underinsured gets a confirm about exclusions', () => {
    const rule = { accepts: [], excludes: ['medicare', 'medicaid'], ...documented }
    expect(ins(rule, { insurance: 'uninsured' }).check.outcome).toBe('satisfied')
    const out = ins(rule, { insurance: 'underinsured' })
    expect(out.check.outcome).toBe('satisfied')
    expect(out.confirm[0]).toMatch(/Medicare or Medicaid/)
    expect(ins({ ...documented }, { insurance: 'medicaid' }).check.outcome).toBe('satisfied')
  })
  it('ignores invalid codes inside accepts/excludes; lists three labels', () => {
    const rule = { accepts: ['commercial', 'medicare', 'medicaid', 'bogus', 7], excludes: 'medicare', ...documented }
    const out = ins(rule, { insurance: 'uninsured' })
    expect(out.check.outcome).toBe('conflict')
    expect(out.check.detail).toContain('Medicare or Medicaid')
    expect(out.check.detail).not.toContain('bogus')
  })
  it('appends a per-medication note', () => {
    expect(evaluateInsurance(allow, P({ insurance: 'commercial' }), '(Terms for X.)').check.detail).toMatch(/Terms for X/)
    expect(evaluateInsurance(null, P({}), '(Terms for X.)').check.detail).toMatch(/Terms for X/)
  })
})

describe('income', () => {
  it('missing rule, undocumented status, unknown/other type → unverified', () => {
    expect(inc(null, {}).check.outcome).toBe('unverified')
    expect(inc({ type: 'fpl_percent', fplPercent: 400, status: 'unknown' }, { annualIncome: 1, householdSize: 1 }).check.outcome).toBe('unverified')
    expect(inc({ type: 'unknown', ...documented }, {}).check.outcome).toBe('unverified')
    expect(inc({ type: 'weird', ...documented }, {}).check.outcome).toBe('unverified')
  })
  it('type none → not_applicable', () => {
    const out = inc({ type: 'none', ...documented }, {})
    expectCheckShape(out)
    expect(out.check.outcome).toBe('not_applicable')
  })
  it('fpl_percent without an FPL table → unverified with explanation', () => {
    const out = inc(fplRule(400), { annualIncome: 1000, householdSize: 1 }, null)
    expect(out.check.outcome).toBe('unverified')
    expect(out.check.detail).toMatch(/no poverty-guideline table/)
    expect(inc(fplRule(400), { annualIncome: 1000, householdSize: 1 }, { regions: {} }).check.outcome).toBe('unverified')
  })
  it('fpl_percent with a bad percent → unverified', () => {
    expect(inc({ ...fplRule(0) }, { annualIncome: 1, householdSize: 1 }).check.outcome).toBe('unverified')
    expect(inc({ ...fplRule('400') }, { annualIncome: 1, householdSize: 1 }).check.outcome).toBe('unverified')
  })
  it('fpl_percent missing income and/or household → missing_info listing both', () => {
    expect(inc(fplRule(400), { state: 'CA' }).missing).toEqual(['income', 'householdSize'])
    expect(inc(fplRule(400), { annualIncome: 5, state: 'CA' }).missing).toEqual(['householdSize'])
    const out = inc(fplRule(400), { householdSize: 2, state: 'CA' })
    expect(out.check.outcome).toBe('missing_info')
    expect(out.missing).toEqual(['income'])
    expect(out.confirm).toEqual([])
  })
  it('exactly at the limit is within it; $1 over conflicts (household 1)', () => {
    expect(inc(fplRule(400), { annualIncome: 40000, householdSize: 1, state: 'CA' }).check.outcome).toBe('satisfied')
    const over = inc(fplRule(400), { annualIncome: 40001, householdSize: 1, state: 'CA' })
    expect(over.check.outcome).toBe('conflict')
    expect(over.check.detail).toMatch(/\$40,001 is over the program's limit of \$40,000 \(400% of the 2099 poverty guideline for a household of 1\)/)
  })
  it('household 8 and 9+', () => {
    expect(inc(fplRule(200), { annualIncome: 90000, householdSize: 8, state: 'CA' }).check.outcome).toBe('satisfied')
    expect(inc(fplRule(200), { annualIncome: 90001, householdSize: 8, state: 'CA' }).check.outcome).toBe('conflict')
    expect(inc(fplRule(200), { annualIncome: 100000, householdSize: 9, state: 'CA' }).check.outcome).toBe('satisfied')
    expect(inc(fplRule(200), { annualIncome: 100001, householdSize: 9, state: 'CA' }).check.outcome).toBe('conflict')
    expect(inc(fplRule(200), { annualIncome: 130000, householdSize: 12, state: 'CA' }).check.outcome).toBe('satisfied')
  })
  it('AK and HI use their own figures', () => {
    // 100% for household 1: contiguous 10,000; AK 12,500; HI 11,500
    expect(inc(fplRule(100), { annualIncome: 12500, householdSize: 1, state: 'AK' }).check.outcome).toBe('satisfied')
    expect(inc(fplRule(100), { annualIncome: 12501, householdSize: 1, state: 'AK' }).check.outcome).toBe('conflict')
    expect(inc(fplRule(100), { annualIncome: 11500, householdSize: 1, state: 'HI' }).check.detail).toMatch(/Hawaii/)
    expect(inc(fplRule(100), { annualIncome: 12500, householdSize: 1, state: 'AK' }).check.detail).toMatch(/Alaska/)
    expect(inc(fplRule(100), { annualIncome: 11501, householdSize: 1, state: 'HI' }).check.outcome).toBe('conflict')
    expect(inc(fplRule(100), { annualIncome: 12500, householdSize: 1, state: 'CA' }).check.outcome).toBe('conflict')
  })
  it('missing state uses contiguous figures and adds the AK/HI confirm note', () => {
    const out = inc(fplRule(100), { annualIncome: 10000, householdSize: 1 })
    expect(out.check.outcome).toBe('satisfied')
    expect(out.confirm[0]).toMatch(/Alaska and Hawaii/)
    expect(inc(fplRule(100), {}).confirm[0]).toMatch(/Alaska and Hawaii/)
  })
  it('a table without AK figures → unverified for an Alaskan', () => {
    const table = { regions: { contiguous: FPL.regions.contiguous } }
    expect(inc(fplRule(100), { annualIncome: 1, householdSize: 1, state: 'AK' }, table).check.outcome).toBe('unverified')
    expect(inc(fplRule(100), { annualIncome: 1, householdSize: 1, state: 'HI' }, table).check.detail).toMatch(/Hawaii/)
  })
  it('incomeRange: below, above, straddling, touching the limit, open-ended', () => {
    const r = (range) => inc(fplRule(400), { incomeRange: range, householdSize: 1, state: 'CA' })
    expect(r([20000, 40000]).check.outcome).toBe('satisfied')
    expect(r([40001, 50000]).check.outcome).toBe('conflict')
    const s = r([30000, 50000])
    expect(s.check.outcome).toBe('missing_info')
    expect(s.missing).toEqual(['income'])
    expect(s.check.detail).toMatch(/crosses/)
    expect(r([40000, 60000]).check.outcome).toBe('missing_info')
    expect(r([30000, null]).check.outcome).toBe('missing_info')
    expect(r([30000, null]).check.detail).toMatch(/or more/)
    expect(r([50000, null]).check.outcome).toBe('conflict')
  })
  it('annualIncome wins over incomeRange', () => {
    expect(inc(fplRule(400), { annualIncome: 1, incomeRange: [90000, 99999], householdSize: 1, state: 'CA' }).check.outcome).toBe('satisfied')
  })
  it('absolute limit: within, at, over, missing, bad amount; no household needed', () => {
    const rule = { type: 'absolute', annualMax: 50000, ...documented }
    expect(inc(rule, { annualIncome: 50000 }).check.outcome).toBe('satisfied')
    expect(inc(rule, { annualIncome: 50001 }).check.outcome).toBe('conflict')
    expect(inc(rule, { incomeRange: [40000, 60000] }).check.outcome).toBe('missing_info')
    const missing = inc(rule, {})
    expect(missing.check.outcome).toBe('missing_info')
    expect(missing.missing).toEqual(['income'])
    expect(inc({ ...rule, annualMax: null }, { annualIncome: 1 }).check.outcome).toBe('unverified')
    expect(inc(rule, { annualIncome: 1 }, null).check.outcome).toBe('satisfied')
  })
  it('floating point: 138% of 15,650 is exactly 21,597', () => {
    const table = { year: 1, regions: { contiguous: { sizes: [15650, 2, 3, 4, 5, 6, 7, 8], perAdditional: 1 } } }
    expect(inc(fplRule(138), { annualIncome: 21597, householdSize: 1, state: 'NY' }, table).check.outcome).toBe('satisfied')
    expect(inc(fplRule(138), { annualIncome: 21598, householdSize: 1, state: 'NY' }, table).check.outcome).toBe('conflict')
  })
  it('table without year still produces text', () => {
    const table = { regions: FPL.regions }
    expect(inc(fplRule(100), { annualIncome: 1, householdSize: 1, state: 'CA' }, table).check.detail).toMatch(/of the poverty guideline/)
  })
})

describe('geography', () => {
  const g = (geo, raw) => evaluateGeography(geo, P(raw))
  it('missing/unknown scope → unverified', () => {
    expect(g(null, {}).check.outcome).toBe('unverified')
    expect(g({ scope: 'unknown', ...documented }, {}).check.outcome).toBe('unverified')
    expect(g({ scope: 'mars', ...documented }, {}).check.outcome).toBe('unverified')
  })
  it('undocumented status → unverified, never conflict', () => {
    expect(g({ scope: 'state', states: ['NY'], status: 'unknown' }, { state: 'CA' }).check.outcome).toBe('unverified')
  })
  it('us → satisfied; territory gets a confirm unless territories:true', () => {
    expect(g({ scope: 'us', ...documented }, {}).check.outcome).toBe('satisfied')
    expect(g({ scope: 'us', ...documented }, { state: 'PR' }).confirm.length).toBe(1)
    expect(g({ scope: 'us', territories: true, ...documented }, { state: 'PR' }).confirm.length).toBe(0)
  })
  it('state: blank → missing_info, listed → satisfied, not listed → conflict, none recorded → unverified', () => {
    const geo = { scope: 'state', states: ['ny', 'NJ'], ...documented }
    const blank = g(geo, {})
    expect(blank.check.outcome).toBe('missing_info')
    expect(blank.missing).toEqual(['state'])
    expect(g(geo, { state: 'NY' }).check.outcome).toBe('satisfied')
    expect(g(geo, { state: 'CA' }).check.outcome).toBe('conflict')
    expect(g({ scope: 'state', states: null, ...documented }, { state: 'CA' }).check.outcome).toBe('unverified')
  })
  it('local: blank → missing_info, other state → conflict, same state → unverified', () => {
    const geo = { scope: 'local', states: ['TX'], ...documented }
    expect(g(geo, {}).check.outcome).toBe('missing_info')
    expect(g(geo, { state: 'CA' }).check.outcome).toBe('conflict')
    const tx = g(geo, { state: 'TX' })
    expect(tx.check.outcome).toBe('unverified')
    expect(tx.confirm[0]).toMatch(/city or county/)
  })
})

describe('funding', () => {
  it('open → satisfied; closed/waitlist → conflict; unknown/missing → unverified', () => {
    expect(evaluateFunding({ status: 'open', checkedAt: '2099-02-03T00:00:00Z' }).check).toMatchObject({ outcome: 'satisfied', detail: 'Funding was reported open (checked 2099-02-03).' })
    expect(evaluateFunding({ status: 'closed' }).check.outcome).toBe('conflict')
    const w = evaluateFunding({ status: 'waitlist' })
    expect(w.check.outcome).toBe('conflict')
    expect(w.check.detail).toMatch(/waitlist/)
    const u = evaluateFunding({ status: 'unknown' })
    expect(u.check.outcome).toBe('unverified')
    expect(u.check.detail).toMatch(/unknown/)
    expect(u.check.detail).not.toMatch(/open/i)
    expect(evaluateFunding(undefined).check.outcome).toBe('unverified')
  })
})

describe('source', () => {
  const prov = { verificationMethod: 'official-page-review', lastSubstantiveVerification: '2099-01-01', sources: ['', 'https://s'] }
  it('official review → satisfied with first non-empty source', () => {
    expect(evaluateSource(prov).check).toMatchObject({ outcome: 'satisfied', source: 'https://s' })
  })
  it('old review relative to now → unverified', () => {
    expect(evaluateSource(prov, '2100-06-01').check.outcome).toBe('unverified')
    expect(evaluateSource(prov, new Date('2100-06-01')).check.outcome).toBe('unverified')
    expect(evaluateSource(prov, Date.UTC(2099, 5, 1)).check.outcome).toBe('satisfied')
    expect(evaluateSource(prov, new Date('nonsense')).check.outcome).toBe('satisfied')
  })
  it('no review → unverified', () => {
    expect(evaluateSource({ verificationMethod: 'legacy-dataset' }).check.outcome).toBe('unverified')
    expect(evaluateSource(null).check).toMatchObject({ outcome: 'unverified', source: null })
  })
})

describe('helpers', () => {
  it('money formats whole dollars', () => {
    expect(money(1234567.4)).toBe('$1,234,567')
    expect(money(999)).toBe('$999')
    expect(money(Infinity)).toBe('no upper limit')
  })
  it('dayNumber parses ISO dates only', () => {
    expect(dayNumber('1970-01-02')).toBe(1)
    expect(dayNumber('Jan 2')).toBeNull()
    expect(dayNumber(5)).toBeNull()
  })
  it('differingTermsCheck is unverified', () => {
    expect(differingTermsCheck('income', ['A', 'B']).check).toMatchObject({ rule: 'income', outcome: 'unverified' })
  })
})
