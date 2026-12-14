// Shared enumerations for the matching engine (Contracts 1–3 in docs/engineering/PLAN.md).
// Everything here is frozen so callers cannot mutate engine behaviour at runtime.

/** Classifications in ranking order (best first). Never "eligible", "approved" or "guaranteed". */
export const CLASSIFICATIONS = Object.freeze([
  'potential_match',
  'needs_info',
  'unverified',
  'funding_unavailable',
  'conflict',
])

/** Insurance codes a profile may carry. Anything else is coerced to "unknown". */
export const INSURANCE_TYPES = Object.freeze([
  'commercial',
  'medicare',
  'medicaid',
  'uninsured',
  'underinsured',
  'other_government',
  'unknown',
])

/** Program categories (Contract 1). A profile `need` must be one of these. */
export const CATEGORIES = Object.freeze([
  'copay_card',
  'manufacturer_pap',
  'foundation_grant',
  'bridge_supply',
  'premium_assistance',
  'transportation',
  'lodging',
  'diagnostic',
  'equipment',
  'state_resource',
  'local_resource',
  'other',
])

/** Check outcomes (Contract 2). */
export const OUTCOMES = Object.freeze([
  'satisfied',
  'conflict',
  'missing_info',
  'unverified',
  'not_applicable',
])

/** Canonical order of field names in `Result.missing`. */
export const MISSING_FIELDS = Object.freeze(['insurance', 'income', 'householdSize', 'state'])

/** Rule statuses that count as documented (Contract 1). Anything else is treated as `unknown`. */
export const DOCUMENTED_STATUSES = Object.freeze(['official', 'extracted'])

/** USPS codes accepted for `profile.state`: 50 states, DC and the inhabited territories. */
export const US_STATES = Object.freeze([
  'AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'FL', 'GA', 'HI', 'ID', 'IL', 'IN', 'IA', 'KS', 'KY',
  'LA', 'ME', 'MD', 'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ', 'NM', 'NY', 'NC', 'ND',
  'OH', 'OK', 'OR', 'PA', 'RI', 'SC', 'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY', 'DC',
  'PR', 'VI', 'GU', 'AS', 'MP',
])

export const US_TERRITORIES = Object.freeze(['PR', 'VI', 'GU', 'AS', 'MP'])

/** Categories that pay for the medication itself (used by alternatives' "few results" test). */
export const MEDICATION_COST_CATEGORIES = Object.freeze([
  'copay_card',
  'manufacturer_pap',
  'foundation_grant',
  'bridge_supply',
])

/** Categories offered as `related_need` alternatives. */
export const RELATED_NEED_CATEGORIES = Object.freeze(['transportation', 'lodging', 'premium_assistance'])

/** Categories eligible as `condition_fund` alternatives. */
export const CONDITION_FUND_CATEGORIES = Object.freeze(['foundation_grant', 'other'])

/** Maximum length of any free-text profile field (inputs may come from URL params). */
export const MAX_TEXT_LENGTH = 120

/** Household size bounds accepted from a profile. */
export const HOUSEHOLD_MIN = 1
export const HOUSEHOLD_MAX = 20
