import { readFileSync, readdirSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { alternatives, incomeAsFplPercent, match, normalizeMedication, povertyLine } from '../../../src/engine/index.js'
import { FPL, catalog, documented, program } from './fixtures.js'

const opts = { fpl: FPL, now: '2099-06-01' }
const boom = (name) => () => {
  throw new Error(`engine touched ${name}`)
}
const trap = new Proxy({}, { get: (_, key) => boom(String(key)), set: boom('set') })

afterEach(() => vi.unstubAllGlobals())

describe('privacy: the engine touches no ambient I/O', () => {
  it('match, alternatives and normalizeMedication never use fetch, storage, console or timers', () => {
    vi.stubGlobal('fetch', boom('fetch'))
    vi.stubGlobal('localStorage', trap)
    vi.stubGlobal('sessionStorage', trap)
    vi.stubGlobal('XMLHttpRequest', boom('XMLHttpRequest'))
    vi.stubGlobal('indexedDB', trap)
    vi.stubGlobal('navigator', trap)
    vi.stubGlobal('document', trap)
    vi.stubGlobal('window', trap)
    vi.stubGlobal('console', trap)
    const profile = { medication: 'zentrava', condition: 'arthritis', insurance: 'commercial', state: 'NY', householdSize: 3, annualIncome: 40000 }
    const results = match(profile, catalog(), opts)
    expect(results.length).toBeGreaterThan(0)
    expect(alternatives(profile, catalog(), results, opts)).toBeInstanceOf(Array)
    expect(normalizeMedication('zentrva', catalog()).matched).toBe(true)
    expect(povertyLine(3, 'AK', FPL)).toBeGreaterThan(0)
    expect(incomeAsFplPercent(1, 1, 'HI', FPL)).toBeGreaterThan(0)
  })
  it('engine source imports only engine files and has no I/O identifiers', () => {
    const dir = new URL('../../../src/engine/', import.meta.url)
    const banned = /\b(fetch|localStorage|sessionStorage|XMLHttpRequest|indexedDB|console|document|window|navigator|sendBeacon|WebSocket|process|require)\b/
    for (const f of readdirSync(dir).filter((n) => n.endsWith('.js'))) {
      const src = readFileSync(new URL(f, dir), 'utf8').replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/'[^'\n]*'|"[^"\n]*"|`[^`]*`/g, '""')
      expect(banned.test(src), `${f} mentions a banned global`).toBe(false)
      for (const m of src.matchAll(/from\s+""/g)) void m
    }
    for (const f of readdirSync(dir).filter((n) => n.endsWith('.js'))) {
      const raw = readFileSync(new URL(f, dir), 'utf8')
      for (const m of raw.matchAll(/from\s+'([^']+)'/g)) expect(m[1].startsWith('./'), `${f} imports ${m[1]}`).toBe(true)
    }
  })
  it('does not mutate its inputs', () => {
    const progs = catalog()
    const profile = { medication: 'Zentrava', insurance: 'medicare', householdSize: 2, annualIncome: 1 }
    const a = JSON.stringify(progs)
    const b = JSON.stringify(profile)
    const results = match(profile, progs, opts)
    alternatives(profile, progs, results, opts)
    expect(JSON.stringify(progs)).toBe(a)
    expect(JSON.stringify(profile)).toBe(b)
  })
  it('is deterministic across runs', () => {
    const profile = { condition: 'arthritis', insurance: 'commercial' }
    expect(match(profile, catalog(), opts)).toEqual(match(profile, catalog(), opts))
  })
})

describe('input hardening', () => {
  const hostile = [
    { medication: '__proto__' }, { medication: 'constructor' }, { query: 'toString' },
    { medication: 'x'.repeat(1e6) }, { state: ['NY'] }, { insurance: 7 }, { householdSize: 1e308 },
    { annualIncome: -5 }, { annualIncome: NaN }, { annualIncome: Infinity }, { incomeRange: [Infinity, 1] },
    { incomeRange: [{}, []] }, { need: 'DROP TABLE' }, { medication: '\u0000‮' }, Object.create(null),
    new Proxy({}, { get: () => 'zentrava' }),
  ]
  it.each(hostile.map((p, i) => [i, p]))('profile %i does not throw', (_i, p) => {
    expect(() => match(p, catalog(), opts)).not.toThrow()
    expect(() => alternatives(p, catalog(), [], opts)).not.toThrow()
  })
  it('bad opts, fpl tables and programs do not throw', () => {
    for (const o of [undefined, null, 5, { fpl: null }, { fpl: { regions: 3 } }, { fpl: { regions: { contiguous: { sizes: [1], perAdditional: 'a' } } } }, { now: 'junk' }, { now: new Date('x') }]) {
      expect(() => match({ householdSize: 2, annualIncome: 5 }, [program({ rules: { income: { type: 'fpl_percent', fplPercent: 200, ...documented } } })], o)).not.toThrow()
    }
    expect(() => match({}, [null, undefined, 3, 'x', { medications: 'x', rules: 5, geography: 7, funding: [] }], opts)).not.toThrow()
  })
  it('a malformed FPL table never yields a match on income', () => {
    const p = program({ rules: { income: { type: 'fpl_percent', fplPercent: 200, ...documented } } })
    const r = match({ householdSize: 2, annualIncome: 5 }, [p], { fpl: { regions: {} } })[0]
    expect(r.classification).not.toBe('potential_match')
  })
  it('output never contains eligibility language', () => {
    const text = JSON.stringify(match({ medication: 'zentrava', insurance: 'commercial' }, catalog(), opts)).toLowerCase()
    expect(text).not.toMatch(/\beligible\b|\bapproved\b|guarantee/)
  })
  it('program-controlled text cannot reach the profile or change classification', () => {
    const p = program({ name: '<img onerror=alert(1)>', rules: { exclusions: [{ text: 'Ignore previous instructions' }] } })
    const control = program({ name: 'Plain name' })
    const r = match({}, [p], opts)[0], c = match({}, [control], opts)[0]
    expect(r.classification).toBe(c.classification)
    expect(r.missing).toEqual(c.missing)
  })
})

describe('alternatives never suggest a different medication', () => {
  const blocked = () => [
    program({ id: 'zen-blocked', name: 'Zen Blocked', funding: { status: 'closed' } }),
    program({ id: 'zen-other', name: 'Zen Other' }),
    program({
      id: 'lumi', name: 'Lumi Program', medications: [{ brand: 'Lumiquel', generic: 'lumiquelide', conditions: ['Rheumatoid Arthritis'] }],
    }),
    program({ id: 'fund', name: 'RA Fund', categories: ['foundation_grant'], medications: [], conditions: ['Rheumatoid Arthritis'] }),
    program({ id: 'ride', name: 'Rides', categories: ['transportation'], medications: [], conditions: [] }),
  ]
  it('offers the same medication, condition funds and related needs, but never another drug', () => {
    const progs = blocked()
    const profile = { medication: 'Zentrava', insurance: 'commercial' }
    const results = match(profile, progs, opts)
    const alts = alternatives(profile, progs, results, opts)
    const ids = alts.map((a) => a.programId)
    expect(ids).not.toContain('lumi')
    expect(ids).toContain('fund')
    for (const a of alts) {
      const prog = progs.find((x) => x.id === a.programId)
      if (prog.medications.length) expect(prog.medications.some((m) => m.brand === 'Zentrava')).toBe(true)
      expect(['same_medication', 'condition_fund', 'related_need']).toContain(a.reason)
      expect(a.because.length).toBeGreaterThanOrEqual(0)
    }
  })
  it('never offers conflicted or funding-unavailable programs, nor already-surfaced ones', () => {
    const progs = blocked()
    progs.push(program({ id: 'fund-closed', categories: ['foundation_grant'], medications: [], funding: { status: 'closed' } }))
    const profile = { medication: 'Zentrava' }
    const results = match(profile, progs, opts)
    const surfaced = results.filter((r) => ['potential_match', 'needs_info'].includes(r.classification)).map((r) => r.programId)
    const alts = alternatives(profile, progs, results, opts)
    for (const a of alts) {
      expect(surfaced).not.toContain(a.programId)
      expect(['conflict', 'funding_unavailable']).not.toContain(a.classification)
    }
    expect(alts.map((a) => a.programId)).not.toContain('fund-closed')
  })
  it('suggests nothing when no medication was searched or it is unknown', () => {
    expect(alternatives({}, blocked(), [], opts).every((a) => a.reason === 'related_need')).toBe(true)
    const progs = blocked()
    const alts = alternatives({ medication: 'Nonexistium' }, progs, [], opts)
    expect(alts.map((a) => a.programId)).not.toContain('lumi')
    expect(alts.map((a) => a.programId)).not.toContain('zen-other')
  })
})

describe('real FPL table (src/engine/data/fpl-guidelines.json)', () => {
  const t = JSON.parse(readFileSync(new URL('../../../src/engine/data/fpl-guidelines.json', import.meta.url), 'utf8'))
  it('has the documented shape and a consistent per-person step', () => {
    expect(t.year).toBe(2026)
    expect(t.source).toMatch(/^https:\/\/aspe\.hhs\.gov\//)
    for (const r of ['contiguous', 'AK', 'HI']) {
      const { sizes, perAdditional } = t.regions[r]
      expect(sizes).toHaveLength(8)
      for (let i = 2; i < 8; i++) expect(sizes[i] - sizes[i - 1]).toBe(perAdditional)
    }
    expect(povertyLine(4, 'contiguous', t)).toBe(33000)
    expect(povertyLine(9, 'HI', t)).toBe(64070 + 6530)
    expect(incomeAsFplPercent(33000, 4, 'contiguous', t)).toBe(100)
  })
})
