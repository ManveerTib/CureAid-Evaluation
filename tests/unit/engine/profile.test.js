import { describe, expect, it } from 'vitest'
import { sanitizeProfile, toNumber } from '../../../src/engine/profile.js'

describe('sanitizeProfile (input hardening)', () => {
  it('non-object input yields an empty profile', () => {
    for (const raw of [null, undefined, 'x', 5, []]) {
      expect(sanitizeProfile(raw)).toEqual({
        query: null, medication: null, condition: null, state: null, insurance: 'unknown',
        householdSize: null, annualIncome: null, incomeRange: null, need: null,
      })
    }
  })
  it('unknown insurance codes become unknown; valid codes are case-insensitive', () => {
    expect(sanitizeProfile({ insurance: 'gold-plan' }).insurance).toBe('unknown')
    expect(sanitizeProfile({ insurance: '__proto__' }).insurance).toBe('unknown')
    expect(sanitizeProfile({ insurance: 7 }).insurance).toBe('unknown')
    expect(sanitizeProfile({ insurance: ' Medicare ' }).insurance).toBe('medicare')
  })
  it('non-finite or negative income is missing; numeric strings are accepted', () => {
    expect(sanitizeProfile({ annualIncome: NaN }).annualIncome).toBeNull()
    expect(sanitizeProfile({ annualIncome: Infinity }).annualIncome).toBeNull()
    expect(sanitizeProfile({ annualIncome: -5 }).annualIncome).toBeNull()
    expect(sanitizeProfile({ annualIncome: 'abc' }).annualIncome).toBeNull()
    expect(sanitizeProfile({ annualIncome: '1e9' }).annualIncome).toBeNull()
    expect(sanitizeProfile({ annualIncome: {} }).annualIncome).toBeNull()
    expect(sanitizeProfile({ annualIncome: '52000' }).annualIncome).toBe(52000)
    expect(sanitizeProfile({ annualIncome: '$52,000.50' }).annualIncome).toBe(52000.5)
    expect(sanitizeProfile({ annualIncome: 0 }).annualIncome).toBe(0)
  })
  it('householdSize must be an integer 1–20', () => {
    expect(sanitizeProfile({ householdSize: 0 }).householdSize).toBeNull()
    expect(sanitizeProfile({ householdSize: 21 }).householdSize).toBeNull()
    expect(sanitizeProfile({ householdSize: 2.5 }).householdSize).toBeNull()
    expect(sanitizeProfile({ householdSize: 'x' }).householdSize).toBeNull()
    expect(sanitizeProfile({ householdSize: '4' }).householdSize).toBe(4)
    expect(sanitizeProfile({ householdSize: 20 }).householdSize).toBe(20)
    expect(sanitizeProfile({ householdSize: 1 }).householdSize).toBe(1)
  })
  it('incomeRange min > max is swapped; open max allowed; invalid → missing', () => {
    expect(sanitizeProfile({ incomeRange: [40000, 20000] }).incomeRange).toEqual([20000, 40000])
    expect(sanitizeProfile({ incomeRange: [20000, null] }).incomeRange).toEqual([20000, Infinity])
    expect(sanitizeProfile({ incomeRange: [20000, Infinity] }).incomeRange).toEqual([20000, Infinity])
    expect(sanitizeProfile({ incomeRange: [null, 30000] }).incomeRange).toEqual([0, 30000])
    expect(sanitizeProfile({ incomeRange: ['10000', '20,000'] }).incomeRange).toEqual([10000, 20000])
    expect(sanitizeProfile({ incomeRange: [null, null] }).incomeRange).toBeNull()
    expect(sanitizeProfile({ incomeRange: [-1, 5] }).incomeRange).toBeNull()
    expect(sanitizeProfile({ incomeRange: [Infinity, 5] }).incomeRange).toBeNull()
    expect(sanitizeProfile({ incomeRange: ['x', 5] }).incomeRange).toBeNull()
    expect(sanitizeProfile({ incomeRange: [1, 2, 3] }).incomeRange).toBeNull()
    expect(sanitizeProfile({ incomeRange: '1-2' }).incomeRange).toBeNull()
  })
  it('state must be a USPS code', () => {
    expect(sanitizeProfile({ state: 'ca' }).state).toBe('CA')
    expect(sanitizeProfile({ state: 'PR' }).state).toBe('PR')
    expect(sanitizeProfile({ state: 'ZZ' }).state).toBeNull()
    expect(sanitizeProfile({ state: 'California' }).state).toBeNull()
    expect(sanitizeProfile({ state: 5 }).state).toBeNull()
  })
  it('need must be a category; text fields trimmed, capped, typed', () => {
    expect(sanitizeProfile({ need: 'Transportation' }).need).toBe('transportation')
    expect(sanitizeProfile({ need: 'cash' }).need).toBeNull()
    expect(sanitizeProfile({ need: 1 }).need).toBeNull()
    expect(sanitizeProfile({ medication: '  ' }).medication).toBeNull()
    // a supplied-but-unusable relevance field must not mean "no medication given" (it would return every program)
    expect(sanitizeProfile({ medication: ['x'] }).medication).toBe('\u0000')
    expect(sanitizeProfile({ medication: 123 }).medication).toBe('\u0000')
    expect(sanitizeProfile({ query: 'q'.repeat(5000) }).query.length).toBe(120)
  })
  it('toNumber', () => {
    expect(toNumber(5)).toBe(5)
    expect(toNumber('1,000')).toBe(1000)
    expect(toNumber('1,00')).toBeNaN()
    expect(toNumber('9'.repeat(30))).toBeNaN()
    expect(toNumber(null)).toBeNaN()
  })
})
