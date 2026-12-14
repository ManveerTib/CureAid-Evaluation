// Small fictional catalog and FPL table for engine unit tests.
// Every drug, sponsor and dollar figure here is made up.

const doc = { status: 'official', evidence: 'Quoted text', source: 'https://example.org/terms' }

/** Fictional FPL table: contiguous 10,000 + 5,000 per extra person; AK and HI higher. */
export const FPL = {
  year: 2099,
  published: '2099-01-15',
  source: 'https://example.org/fpl',
  regions: {
    contiguous: { sizes: [10000, 15000, 20000, 25000, 30000, 35000, 40000, 45000], perAdditional: 5000 },
    AK: { sizes: [12500, 18750, 25000, 31250, 37500, 43750, 50000, 56250], perAdditional: 6250 },
    HI: { sizes: [11500, 17250, 23000, 28750, 34500, 40250, 46000, 51750], perAdditional: 5750 },
  },
}

/** Build a fully documented program; override any part. */
export function program(overrides = {}) {
  const base = {
    id: 'p-base',
    name: 'Base Program',
    sponsor: { id: 'org-base', name: 'Base Pharma', type: 'manufacturer' },
    categories: ['manufacturer_pap'],
    medications: [{ brand: 'Zentrava', generic: 'zentramab', conditions: ['Rheumatoid Arthritis'] }],
    conditions: ['Rheumatoid Arthritis'],
    geography: { scope: 'us', states: [], ...doc },
    rules: {
      insurance: { accepts: [], excludes: [], ...doc },
      income: { type: 'none', fplPercent: null, annualMax: null, householdBased: false, ...doc },
      exclusions: [],
    },
    funding: { status: 'open', checkedAt: '2099-01-01', source: 'https://example.org/funding' },
    application: { url: 'https://example.org/apply' },
    provenance: {
      sources: ['https://example.org/terms'],
      verificationMethod: 'official-page-review',
      lastSubstantiveVerification: '2099-01-01',
    },
  }
  const merged = { ...base, ...overrides }
  if (overrides.rules) merged.rules = { ...base.rules, ...overrides.rules }
  return merged
}

export const documented = doc

export function catalog() {
  return [
    program({ id: 'zen-pap', name: 'Zentrava Patient Assistance' }),
    program({
      id: 'zen-copay',
      name: 'Zentrava Copay Card',
      categories: ['copay_card'],
      rules: {
        insurance: { accepts: ['commercial'], excludes: ['medicare', 'medicaid', 'other_government'], ...doc },
        income: { type: 'none', ...doc },
      },
    }),
    program({
      id: 'lumi-pap',
      name: 'Lumiquel Access',
      sponsor: { id: 'org-lumi', name: 'Lumi Labs', type: 'manufacturer' },
      medications: [{ brand: 'Lumiquel', generic: 'lumiquelide', conditions: ['Plaque Psoriasis'] }],
      conditions: ['Plaque Psoriasis'],
      rules: { income: { type: 'fpl_percent', fplPercent: 400, householdBased: true, ...doc } },
    }),
    program({
      id: 'ra-fund',
      name: 'Arthritis Relief Fund',
      sponsor: { id: 'org-arf', name: 'Arthritis Relief Foundation', type: 'foundation' },
      categories: ['foundation_grant'],
      medications: [],
      conditions: ['Rheumatoid Arthritis'],
    }),
    program({
      id: 'ride',
      name: 'Rides to Care',
      sponsor: { id: 'org-ride', name: 'Ride Charity', type: 'nonprofit' },
      categories: ['transportation'],
      medications: [],
      conditions: [],
    }),
  ]
}
