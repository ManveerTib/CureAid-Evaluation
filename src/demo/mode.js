// This package is the EVALUATION build only: fictional data, for software evaluation only.
export const DEMO = true;

export const EXAMPLES = { med: "Zentrava", cond: "psoriasis", featured: "Zentrava", popular: ["Zentrava", "Brevinex", "Calmorid", "Psoriasis"], helpMed: "Zentrava" };

// Example people for the "Try a fictional example" links on the Eligibility page. All fictional.
export const SCENARIOS = {
  a: { label: "Scenario A (fictional): commercial insurance, Texas", q: "Zentrava", insurance: "commercial", state: "TX", size: "3", income: "62000" },
  b: { label: "Scenario B (fictional): Medicare, Ohio, psoriasis", q: "psoriasis", insurance: "medicare", state: "OH", size: "1", income: "28000" },
  c: { label: "Scenario C (fictional): no insurance, New Jersey, misspelled name", q: "brevinx", insurance: "uninsured", state: "NJ", size: "4", income: "52000" },
  d: { label: "Scenario D (fictional): coverage that falls short, Texas, asthma", q: "asthma", insurance: "underinsured", state: "TX", size: "2", income: "40000" },
  e: { label: "Scenario E (fictional): commercial insurance, one medication with a stricter income limit", q: "Veltrix", insurance: "commercial", state: "", size: "2", income: "70000" },
};
