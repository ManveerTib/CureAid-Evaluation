import { describe, expect, it } from 'vitest'
import { fplLimit, isValidFplTable, regionFigures, regionForState } from '../../../src/engine/fpl.js'
import { incomeAsFplPercent, povertyLine } from '../../../src/engine/index.js'
import { FPL } from './fixtures.js'

describe('regionForState', () => {
  it('maps AK and HI, everything else to contiguous', () => {
    expect(regionForState('AK')).toBe('AK')
    expect(regionForState(' hi ')).toBe('HI')
    expect(regionForState('CA')).toBe('contiguous')
    expect(regionForState(undefined)).toBe('contiguous')
    expect(regionForState(12)).toBe('contiguous')
  })
})

describe('povertyLine', () => {
  it('household 1 and 8 read sizes directly', () => {
    expect(povertyLine(1, 'contiguous', FPL)).toBe(10000)
    expect(povertyLine(8, 'contiguous', FPL)).toBe(45000)
  })
  it('household 9+ adds perAdditional per extra person', () => {
    expect(povertyLine(9, 'contiguous', FPL)).toBe(50000)
    expect(povertyLine(12, 'contiguous', FPL)).toBe(65000)
    expect(povertyLine(9, 'AK', FPL)).toBe(62500)
    expect(povertyLine(10, 'HI', FPL)).toBe(51750 + 2 * 5750)
  })
  it('uses AK and HI figures', () => {
    expect(povertyLine(1, 'AK', FPL)).toBe(12500)
    expect(povertyLine(2, 'HI', FPL)).toBe(17250)
  })
  it('reads a state code as a region', () => {
    expect(povertyLine(1, 'AK', FPL)).toBe(povertyLine(1, 'ak', FPL))
    expect(povertyLine(1, 'TX', FPL)).toBe(10000)
  })
  it('returns NaN for invalid input', () => {
    expect(povertyLine(0, 'contiguous', FPL)).toBeNaN()
    expect(povertyLine(2.5, 'contiguous', FPL)).toBeNaN()
    expect(povertyLine('2', 'contiguous', FPL)).toBeNaN()
    expect(povertyLine(2, 'contiguous', null)).toBeNaN()
    expect(povertyLine(2, 'contiguous', { regions: null })).toBeNaN()
    expect(povertyLine(2, 'AK', { regions: { contiguous: FPL.regions.contiguous } })).toBeNaN()
    expect(povertyLine(2, 'contiguous', { regions: { contiguous: null } })).toBeNaN()
    expect(povertyLine(2, 'contiguous', { regions: { contiguous: { sizes: [1, 2, 3], perAdditional: 1 } } })).toBeNaN()
    expect(povertyLine(2, 'contiguous', { regions: { contiguous: { sizes: [1, 2, 3, 4, 5, 6, 7, -8], perAdditional: 1 } } })).toBeNaN()
    expect(povertyLine(2, 'contiguous', { regions: { contiguous: { sizes: [1, 2, 3, 4, 5, 6, 7, 8], perAdditional: -1 } } })).toBeNaN()
  })
  it('does not read inherited properties as regions', () => {
    expect(regionFigures({ regions: {} }, 'contiguous')).toBeNull()
    expect(isValidFplTable({ regions: Object.create({ contiguous: FPL.regions.contiguous }) })).toBe(false)
  })
})

describe('incomeAsFplPercent', () => {
  it('is income / line × 100, unrounded', () => {
    expect(incomeAsFplPercent(15000, 1, 'contiguous', FPL)).toBe(150)
    expect(incomeAsFplPercent(10001, 1, 'contiguous', FPL)).toBeCloseTo(100.01, 10)
    expect(incomeAsFplPercent(25000, 1, 'AK', FPL)).toBe(200)
  })
  it('NaN for negative or non-finite income or invalid household', () => {
    expect(incomeAsFplPercent(-1, 1, 'contiguous', FPL)).toBeNaN()
    expect(incomeAsFplPercent(Infinity, 1, 'contiguous', FPL)).toBeNaN()
    expect(incomeAsFplPercent('100', 1, 'contiguous', FPL)).toBeNaN()
    expect(incomeAsFplPercent(100, 0, 'contiguous', FPL)).toBeNaN()
  })
})

describe('fplLimit', () => {
  it('stays exact for whole-number percents', () => {
    const table = { regions: { contiguous: { sizes: [15650, 1, 1, 1, 1, 1, 1, 1], perAdditional: 1 } } }
    expect(fplLimit(138, 1, 'contiguous', table)).toBe(21597)
  })
  it('NaN for a bad percent', () => {
    expect(fplLimit(0, 1, 'contiguous', FPL)).toBeNaN()
    expect(fplLimit(100, 1, 'contiguous', null)).toBeNaN()
  })
})
