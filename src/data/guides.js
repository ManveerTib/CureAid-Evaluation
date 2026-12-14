// Evergreen guides. Each is dated and lists the sources it was written from.
// To update: re-read every source, edit the text, and change `reviewed`.
export const GUIDES_REVIEWED = "November 2026";

const NM_APPLY = { name: "External resource 1 (turned off in the evaluation build)", url: "https://external-links-disabled.invalid/1" };
const NM_COPAY = { name: "External resource 2 (turned off in the evaluation build)", url: "https://external-links-disabled.invalid/2" };
const CMS_PAP = { name: "External resource 3 (turned off in the evaluation build)", url: "https://external-links-disabled.invalid/3" };
const OIG = { name: "External resource 4 (turned off in the evaluation build)", url: "https://external-links-disabled.invalid/4" };
const MC_COSTS = { name: "External resource 5 (turned off in the evaluation build)", url: "https://external-links-disabled.invalid/5" };
const MC_PLAN = { name: "External resource 6 (turned off in the evaluation build)", url: "https://external-links-disabled.invalid/6" };
const MC_TOOLS = { name: "External resource 7 (turned off in the evaluation build)", url: "https://external-links-disabled.invalid/7" };
const KFF = { name: "External resource 8 (turned off in the evaluation build)", url: "https://external-links-disabled.invalid/8" };
const NOVO_PAP = { name: "External resource 9 (turned off in the evaluation build)", url: "https://external-links-disabled.invalid/9" };
const TOTAL = { name: "External resource 10 (turned off in the evaluation build)", url: "https://external-links-disabled.invalid/10" };
const HW = { name: "External resource 11 (turned off in the evaluation build)", url: "https://external-links-disabled.invalid/11" };
const NM_CARD = { name: "External resource 12 (turned off in the evaluation build)", url: "https://external-links-disabled.invalid/12" };
const HC_INT = { name: "External resource 13 (turned off in the evaluation build)", url: "https://external-links-disabled.invalid/13" };
const HC_EXT = { name: "External resource 14 (turned off in the evaluation build)", url: "https://external-links-disabled.invalid/14" };
const MC_APPEAL = { name: "External resource 15 (turned off in the evaluation build)", url: "https://external-links-disabled.invalid/15" };
const PAF_APPEAL = { name: "External resource 16 (turned off in the evaluation build)", url: "https://external-links-disabled.invalid/16" };

export const GUIDES = [
  {
    slug: "how-to-apply", title: "How to apply for medication assistance", minutes: 3, reviewed: "November 8, 2026",
    summary: "Find the program, gather your papers, and send a complete application the first time.",
    cta: ["Find your program", "programs"],
    body: [
      "Start with who makes your medication. Most drugmakers run a support program, and CureAid lists what each one offers and who it’s for. Read the program’s rules before you start: most look at your insurance, your income and where you live.",
      { h: "Gather your papers" },
      { list: ["Proof of income, such as pay stubs, a W-2 or last year’s tax return", "Your insurance card, or a note that you don’t have insurance", "Your prescription details: medication, dose and your doctor’s contact information", "Some programs also ask for a photo ID, or a letter showing you were turned down for Medicaid or low-income drug cost help"] },
      { h: "Involve your doctor’s office early" },
      "Most programs need your doctor’s office to complete part of the form. Tell them you’re applying and give them anything the program asks for.",
      { h: "Send a complete application" },
      "Fill in every field: a missing answer can slow your application down or get it denied. Send it to the program itself, keep a copy, and write down every call with the date, the person’s name and any reference number.",
      { note: "You should never have to pay anyone to apply for a drugmaker’s assistance program." },
    ],
    sources: [NM_APPLY, { name: "External resource 17 (turned off in the evaluation build)", url: "https://external-links-disabled.invalid/17" }, NOVO_PAP, MC_TOOLS],
  },
  {
    slug: "copay-cards-vs-assistance", title: "Copay cards vs. patient assistance programs", minutes: 3, reviewed: "November 8, 2026",
    summary: "Three kinds of help, who each is for, and the rule for Medicare and Medicaid.",
    cta: ["Check what may apply to you", "eligibility"],
    body: [
      { h: "Copay cards" },
      "Copay cards come from drugmakers. They lower what you pay at the pharmacy if you have private or job-based insurance, and they usually aren’t based on income. You register, then use the card with your prescription. Most have a yearly or monthly limit.",
      { h: "Patient assistance programs" },
      "Patient assistance programs give medication free or at a lower cost, usually to people with no insurance or not enough coverage. They have income limits, often based on the federal poverty level.",
      { h: "Independent foundations" },
      "Charitable foundations help insured people pay copays, deductibles or premiums. They’re separate from drugmakers, and their funds open and close during the year.",
      { h: "The Medicare and Medicaid rule" },
      "If Medicare, Medicaid or another government program pays for your medication, you can’t use a drugmaker copay card. A federal anti-kickback law is the reason. With Medicare you can still:",
      { list: ["Apply to a drugmaker’s patient assistance program, which works outside Part D", "Apply to an independent foundation", "Apply for low-income drug cost help, Medicare’s program for people with limited income", "Join the Medicare Prescription Payment Plan, which spreads costs into monthly bills but doesn’t lower them"] },
      { note: "Ask your plan whether it uses a copay accumulator or maximizer. If it does, money from a copay card may not count toward your deductible, and some programs reduce their help." },
    ],
    sources: [NM_COPAY, OIG, CMS_PAP, MC_PLAN, KFF],
  },
  {
    slug: "if-you-dont-qualify", title: "What to do if you don’t qualify", minutes: 3, reviewed: "November 8, 2026",
    summary: "One “no” isn’t the end. Other places to look, including Medicare’s low-income drug cost help.",
    body: [
      "Being turned down by one program doesn’t mean you’re out of options.",
      { list: [
        "Ask why. Find out which rule you didn’t meet. If your income or insurance changes, you may qualify later.",
        "Try an independent foundation. Groups like Independent charitable funds help insured people with copays and deductibles. If a fund is closed, sign up for an alert.",
        "With Medicare, apply for low-income drug cost help. It lowers drug costs for people with limited income and savings, and you can reapply when your income changes. Some programs ask for an low-income drug cost help decision letter.",
        "Check your state. A state or federal website may have a tool that shows programs in your state.",
        "Ask the drugmaker about cash-pay prices. Some sell directly at a set monthly price.",
        "Discount cards can lower the cash price at a pharmacy. You use them instead of insurance, not with it, and what you pay won’t count toward your deductible.",
        "Talk with your doctor about whether a lower-cost medication might work for you.",
      ] },
    ],
    sources: [NM_APPLY, TOTAL, HW, MC_COSTS, MC_TOOLS, NM_CARD],
  },
  {
    slug: "prepare-for-the-call", title: "How to prepare for an enrollment call", minutes: 2, reviewed: "November 8, 2026",
    summary: "What to have in front of you, what they’ll ask, and what to ask them.",
    cta: ["Open the call checklist", "prepare"],
    body: [
      "Set aside quiet time and have a pen ready.",
      { h: "Have these in front of you" },
      { list: ["Your insurance card, front and back, or a note that you have none", "The name and dose of your medication", "Your doctor’s name, office phone and fax", "Your household size and yearly income, with recent pay stubs or your tax return", "Any decision letters from Medicaid or low-income drug cost help"] },
      { h: "They’ll likely ask" },
      { list: ["What kind of insurance you have, and whether you’re in any government program", "Your household income and size", "Whether you live in the US", "Whether you already have a prescription"] },
      { h: "Questions to ask them" },
      { list: ["Which program fits my insurance?", "What documents do you need, and how do I send them?", "Does my doctor need to sign anything?", "How long will a decision take, and how will I hear?", "Is there a yearly or monthly limit?", "When does it end, and how do I renew?", "Does my plan use a copay accumulator or maximizer?"] },
      "Write down the date, the person’s name and any reference number.",
    ],
    sources: [{ name: "External resource 18 (turned off in the evaluation build)", url: "https://external-links-disabled.invalid/18" }, NOVO_PAP, { name: "External resource 19 (turned off in the evaluation build)", url: "https://external-links-disabled.invalid/19" }, NM_APPLY],
  },
  {
    slug: "insurance-denied", title: "What to do when insurance denies a medication", minutes: 3, reviewed: "November 8, 2026",
    summary: "Read the letter, involve your doctor, and know your appeal deadlines.",
    cta: ["Draft an appeal letter", "appeal"],
    body: [
      "Start with the denial letter. It should say why the medication was denied and how to appeal. Note the deadline.",
      { h: "Ask your doctor for help" },
      "A letter of medical necessity from your doctor can explain what you’ve tried before, why this medication was chosen and why you need it. Your doctor can also file the appeal for you.",
      { h: "Private or job-based insurance" },
      "You usually have 180 days to file an internal appeal. If the plan still says no, you can ask for an external review within 4 months. An independent reviewer decides, and the plan must follow that decision. Urgent cases can be sped up.",
      { h: "Medicare drug plans" },
      "Ask for a coverage decision or an exception; your prescriber sends a supporting statement. If you’re denied, you generally have 65 days to appeal.",
      { h: "Stay organized" },
      { list: ["Send copies, never originals", "Use certified mail or keep the fax confirmation", "Write down every call: date, name and what was said"] },
      "While you wait, ask the drugmaker’s support line whether it offers help during an appeal.",
    ],
    sources: [HC_INT, HC_EXT, MC_APPEAL, PAF_APPEAL],
  },
];

export const RESOURCES = [
  { name: "External resource 20 (turned off in the evaluation build)", url: "https://external-links-disabled.invalid/20" },
  { name: "External resource 21 (turned off in the evaluation build)", url: "https://external-links-disabled.invalid/21" },
  { name: "External resource 22 (turned off in the evaluation build)", url: "https://external-links-disabled.invalid/22" },
  { name: "External resource 23 (turned off in the evaluation build)", url: "https://external-links-disabled.invalid/23" },
];
