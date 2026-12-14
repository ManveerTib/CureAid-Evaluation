// FICTIONAL demonstration programs for the CureAid evaluation build. Nothing here is real: the medications, sponsors, programs,
// phone numbers (the 555-01xx range is reserved for fiction) and rules were all invented to exercise the software.
// They must never be copied into data/ (the production dataset). Built by scripts/demo/build-demo-data.mjs.

const ALL_US = { scope: "us", states: [] };
const none = { type: "none" };
const fpl = (n) => ({ type: "fpl_percent", fplPercent: n, householdBased: true });
const cap = (n) => ({ type: "absolute", annualMax: n, householdBased: false });
const GOV = ["medicare", "medicaid", "other_government"];

export const SPONSORS = {
  a: { id: "org-fictional-pharma-a", name: "Fictional Pharma A (not a real company)", type: "manufacturer" },
  b: { id: "org-fictional-pharma-b", name: "Fictional Pharma B (not a real company)", type: "manufacturer" },
  c: { id: "org-fictional-pharma-c", name: "Fictional Pharma C (not a real company)", type: "manufacturer" },
  d: { id: "org-fictional-pharma-d", name: "Fictional Pharma D (not a real company)", type: "manufacturer" },
  e: { id: "org-fictional-pharma-e", name: "Fictional Pharma E (not a real company)", type: "manufacturer" },
  hope: { id: "org-fictional-hope-foundation", name: "Fictional Hope Foundation (not a real charity)", type: "foundation" },
  ne: { id: "org-fictional-northeast-rx", name: "Fictional Northeast Rx Help (not a real state program)", type: "government" },
  tx: { id: "org-fictional-lone-star-fund", name: "Fictional Lone Star Fund (not a real fund)", type: "nonprofit" },
  ride: { id: "org-fictional-ridewell", name: "Fictional RideWell (not a real nonprofit)", type: "nonprofit" },
  stay: { id: "org-fictional-hearthside", name: "Fictional Hearthside House (not a real nonprofit)", type: "nonprofit" },
  prem: { id: "org-fictional-premium-helper", name: "Fictional Premium Helper (not a real nonprofit)", type: "nonprofit" },
};

// One entry per program. `legacy` ids start at 9001 so they can never collide with a production id.
export const PROGRAMS = [
  { id: "zentrava-copay-card", name: "Zentrava Copay Card (fictional)", sponsor: "a", cats: ["copay_card"], legacy: 9001, phone: "1-800-555-0101",
    meds: [{ brand: "Zentrava", generic: "zentravimab", conditions: ["Plaque Psoriasis", "Psoriatic Arthritis"] }], specialty: "Dermatology",
    ins: { accepts: ["commercial"], excludes: GOV }, inc: none, geo: ALL_US, funding: "open", cost: { published: "$10/month", cap: "up to $6,000 per year" } },
  { id: "zentrava-assistance-program", name: "Zentrava Patient Assistance Program (fictional)", sponsor: "a", cats: ["manufacturer_pap"], legacy: 9002, phone: "1-800-555-0102",
    meds: [{ brand: "Zentrava", generic: "zentravimab", conditions: ["Plaque Psoriasis", "Psoriatic Arthritis"] }], specialty: "Dermatology",
    ins: { accepts: ["uninsured", "underinsured", "medicare"], excludes: ["medicaid"] }, inc: fpl(400), geo: ALL_US, funding: "waitlist", cost: { published: "Free", cap: null } },
  { id: "brevinex-savings-program", name: "Brevinex Savings Program (fictional)", sponsor: "b", cats: ["copay_card"], legacy: 9003, phone: "1-800-555-0103",
    meds: [{ brand: "Brevinex", generic: "brevinexib", conditions: ["Rheumatoid Arthritis"] }], specialty: "Rheumatology",
    ins: { accepts: ["commercial"], excludes: GOV }, inc: none, geo: ALL_US, funding: "closed", cost: { published: "$5/month", cap: "up to $4,000 per year" } },
  { id: "brevinex-hope-fund", name: "Hope Fund for Rheumatoid Arthritis (fictional)", sponsor: "hope", cats: ["foundation_grant"], legacy: 9004, phone: "1-800-555-0104",
    meds: [], conditions: ["Rheumatoid Arthritis"], specialty: "Rheumatology",
    ins: { accepts: ["commercial", "medicare", "uninsured", "underinsured"], excludes: ["medicaid"] }, inc: fpl(500), geo: ALL_US, funding: "open", cost: { published: null, cap: null } },
  { id: "calmorid-copay-card", name: "Calmorid Copay Card (fictional)", sponsor: "c", cats: ["copay_card"], legacy: 9005, phone: "1-800-555-0105",
    meds: [{ brand: "Calmorid", generic: "calmoridol", conditions: ["Asthma"] }], specialty: "Pulmonology",
    ins: { accepts: ["commercial"], excludes: GOV }, inc: none, geo: ALL_US, funding: "unknown", cost: { published: "$15/month", cap: null } },
  { id: "calmorid-free-medication", name: "Calmorid Free Medication Program (fictional)", sponsor: "c", cats: ["manufacturer_pap"], legacy: 9006, phone: "1-800-555-0106",
    meds: [{ brand: "Calmorid", generic: "calmoridol", conditions: ["Asthma"] }], specialty: "Pulmonology",
    ins: { accepts: ["uninsured", "underinsured"], excludes: GOV }, inc: cap(45000), geo: ALL_US, funding: "open", cost: { published: "Free", cap: null } },
  { id: "northeast-rx-help", name: "Northeast Rx Help (fictional state program)", sponsor: "ne", cats: ["state_resource"], legacy: 9007, phone: "1-800-555-0107",
    meds: [], conditions: ["Rheumatoid Arthritis", "Plaque Psoriasis", "Asthma", "Heart Failure"], specialty: "",
    ins: { accepts: ["medicare", "uninsured", "underinsured"], excludes: [] }, inc: fpl(300), geo: { scope: "state", states: ["NY", "NJ", "PA"] }, funding: "open", cost: { published: null, cap: null } },
  { id: "lone-star-rx-fund", name: "Lone Star Rx Fund (fictional, Texas only)", sponsor: "tx", cats: ["state_resource"], legacy: 9008, phone: "1-800-555-0108",
    meds: [], conditions: ["Asthma", "Heart Failure"], specialty: "",
    ins: { accepts: ["uninsured", "underinsured"], excludes: [] }, inc: fpl(250), geo: { scope: "state", states: ["TX"] }, funding: "open", cost: { published: null, cap: null } },
  { id: "ridewell-treatment-travel", name: "RideWell Treatment Travel (fictional)", sponsor: "ride", cats: ["transportation"], legacy: 9009, phone: "1-800-555-0109",
    meds: [], conditions: [], specialty: "", ins: { accepts: [], excludes: [] }, inc: none, geo: ALL_US, funding: "open", cost: { published: null, cap: null } },
  { id: "hearthside-treatment-lodging", name: "Hearthside Treatment Lodging (fictional)", sponsor: "stay", cats: ["lodging"], legacy: 9010, phone: "1-800-555-0110",
    meds: [], conditions: [], specialty: "", ins: { accepts: [], excludes: [] }, inc: none, geo: ALL_US, funding: "unknown", cost: { published: null, cap: null } },
  { id: "premium-helper", name: "Premium Helper (fictional insurance premium help)", sponsor: "prem", cats: ["premium_assistance"], legacy: 9011, phone: "1-800-555-0111",
    meds: [], conditions: [], specialty: "", ins: { accepts: ["commercial", "medicare"], excludes: [] }, inc: fpl(200), geo: ALL_US, funding: "unknown", cost: { published: null, cap: null } },
  { id: "dolvera-bridge-supply", name: "Dolvera Bridge Supply (fictional, terms not filled in)", sponsor: "d", cats: ["bridge_supply"], legacy: 9012, phone: "1-800-555-0112",
    meds: [{ brand: "Dolvera", generic: "dolveramab", conditions: ["Migraine"] }], specialty: "Neurology",
    ins: null, inc: null, geo: null, funding: "unknown", cost: { published: null, cap: null } },
  { id: "nexapril-support-program", name: "Nexapril Support Program (fictional, terms not filled in)", sponsor: "d", cats: ["other"], legacy: 9013, phone: "1-800-555-0113",
    meds: [{ brand: "Nexapril", generic: "nexaprilast", conditions: ["Heart Failure"] }], specialty: "Cardiology",
    ins: null, inc: null, geo: null, funding: "unknown", cost: { published: null, cap: null } },
  // One program, two medications, different income limits per medication (a per-medication override).
  { id: "gut-health-access", name: "Gut Health Access (fictional, one program for two medications)", sponsor: "e", cats: ["manufacturer_pap"], legacy: [9014, 9015], phone: "1-800-555-0114",
    meds: [{ brand: "Veltrix", generic: "veltrixamab", conditions: ["Crohn's Disease"], inc: fpl(300) }, { brand: "Orliva", generic: "orlivamab", conditions: ["Ulcerative Colitis"], inc: fpl(400) }],
    specialty: "Gastroenterology", ins: { accepts: ["commercial", "uninsured"], excludes: [] }, inc: fpl(300), geo: ALL_US, funding: "open", cost: { published: "$0", cap: null } },
];
