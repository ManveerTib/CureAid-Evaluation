// Federal poverty guideline arithmetic (Contract 3, "FPL table shape").
// The table is always passed in by the caller; the engine never imports FPL data itself.
//
// Table shape:
//   { year, published, source,
//     regions: { contiguous: { sizes: [n1..n8], perAdditional }, AK: {...}, HI: {...} } }

export const REGIONS = Object.freeze(['contiguous', 'AK', 'HI'])

/** Region from a USPS state code: AK → "AK", HI → "HI", anything else or missing → "contiguous". */
export function regionForState(state) {
  const code = typeof state === 'string' ? state.trim().toUpperCase() : ''
  if (code === 'AK') return 'AK'
  if (code === 'HI') return 'HI'
  return 'contiguous'
}

function isPositiveFinite(n) {
  return typeof n === 'number' && Number.isFinite(n) && n > 0
}

/** The validated figures for one region, or null if the table or region is malformed. */
export function regionFigures(fplTable, region) {
  if (!fplTable || typeof fplTable !== 'object') return null
  const regions = fplTable.regions
  if (!regions || typeof regions !== 'object') return null
  const name = REGIONS.includes(region) ? region : regionForState(region)
  if (!Object.prototype.hasOwnProperty.call(regions, name)) return null
  const figures = regions[name]
  if (!figures || typeof figures !== 'object') return null
  const { sizes, perAdditional } = figures
  if (!Array.isArray(sizes) || sizes.length < 8) return null
  for (let i = 0; i < 8; i++) if (!isPositiveFinite(sizes[i])) return null
  if (typeof perAdditional !== 'number' || !Number.isFinite(perAdditional) || perAdditional < 0) return null
  return { sizes: sizes.slice(0, 8), perAdditional }
}

/** True when the table has valid figures for the contiguous states (the minimum needed). */
export function isValidFplTable(fplTable) {
  return regionFigures(fplTable, 'contiguous') !== null
}

/**
 * povertyLine(householdSize, region, fplTable) -> number
 * sizes[size-1] for 1–8, else sizes[7] + (size-8) × perAdditional.
 * Returns NaN for a non-integer or < 1 household size, or a malformed table/region.
 * `region` is "contiguous" | "AK" | "HI"; any other string is read as a USPS state code.
 */
export function povertyLine(householdSize, region, fplTable) {
  if (!Number.isInteger(householdSize) || householdSize < 1) return NaN
  const figures = regionFigures(fplTable, region)
  if (!figures) return NaN
  if (householdSize <= 8) return figures.sizes[householdSize - 1]
  return figures.sizes[7] + (householdSize - 8) * figures.perAdditional
}

/**
 * incomeAsFplPercent(annualIncome, householdSize, region, fplTable) -> number
 * income / povertyLine × 100, unrounded. NaN if any input is invalid or income is negative.
 */
export function incomeAsFplPercent(annualIncome, householdSize, region, fplTable) {
  if (typeof annualIncome !== 'number' || !Number.isFinite(annualIncome) || annualIncome < 0) return NaN
  const line = povertyLine(householdSize, region, fplTable)
  if (!Number.isFinite(line)) return NaN
  return (annualIncome / line) * 100
}

/**
 * The dollar limit for a percent-of-FPL rule. Computed as percent × line / 100 (not
 * percent / 100 × line) so whole-number inputs stay exact in floating point, e.g. 138% × 15,650.
 */
export function fplLimit(fplPercent, householdSize, region, fplTable) {
  const line = povertyLine(householdSize, region, fplTable)
  if (!Number.isFinite(line) || !isPositiveFinite(fplPercent)) return NaN
  return (fplPercent * line) / 100
}
