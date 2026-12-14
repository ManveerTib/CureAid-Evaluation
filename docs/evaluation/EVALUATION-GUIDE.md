# CureAid evaluation build: guide for nonprofit staff and healthcare professionals

**CureAid is a student project**: a website made by a student, not a company, a healthcare provider or a professional service. **This build is for evaluating the software only.** Every program, drugmaker, medication, phone number and person in it is invented. Nothing here describes a real program, so **do not use it to make real healthcare or financial assistance decisions**, and do not enter a real patient's details. A red banner on every page says so.

## What you are evaluating
How the tool behaves: whether the results are clear, whether it says what it does and doesn't know, and whether the plan and comparison fit how you work. The matching, comparison, alternatives and planning use the same code as the real application. What differs is the data, the banner and labels, and the way links are handled (see below).

## Run it on your computer
You need Node.js 20 or newer.
```bash
npm install
npm run build      # builds the evaluation site into dist-demo/
npm run preview    # serves it at http://localhost:4174/
```
Open http://localhost:4174/. Stop it with Ctrl+C. Always rebuild (`npm run build`) after pulling changes, so what you see matches the code. This package contains only the evaluation build and fictional data.

## What is different in this build
- The 14 programs are fictional. They live in `data/demo/`, apart from the real data. The engine's list of alternate medication names is also invented, so spelling help can still be tried. Phone numbers are in the 555-01xx range reserved for fiction.
- **Links that leave the site are turned off** (web, phone, email). They show as struck-through text.
- The guide pages (Help) are general explainer text carried over from the real application. They describe real concepts such as Medicare and appeals, are not part of the fictional data, and are not advice. Names of real organizations in them have been replaced with generic wording.
- No analytics, accounts, cookies or service worker. Monitoring of program pages is not part of this build and there is nothing for it to check.
- Pages are marked `noindex`. Please don't publish it anywhere without the owner's approval.

## Five fictional scenarios
On the **Eligibility** page, use "Try a fictional example". What you should see:

| | Person (all invented) | What to look at |
|---|---|---|
| **A** | Commercial insurance, Texas, household of 3, $62,000, searching *Zentrava* | A copay card that **may match**. The free-medication program is held back because it has a waitlist (and its insurance rule doesn't list commercial coverage). Lodging and travel help appear under "Other places that may help". |
| **B** | Medicare, Ohio, household of 1, $28,000, searching *psoriasis* | The copay card **conflicts** (it excludes Medicare), a program is flagged for its waitlist, and a Northeast-only program conflicts because of the state. |
| **C** | No insurance, New Jersey, household of 4, $52,000, searching the misspelling *brevinx* | The misspelling still finds *Brevinex*; its savings program is closed (and doesn't accept uninsured people either); a charity fund is offered as an alternative **with the reason**. |
| **D** | Coverage that falls short, Texas, household of 2, $40,000, searching *asthma* | Two programs that **may match**, and one that **needs more information** ("which kind of coverage?"). |
| **E** | Commercial insurance, household of 2, $70,000, searching *Veltrix* | A **conflict** on income, because this medication's limit within the program is stricter. Search *Orliva* (same program) and compare. |

## Things to try
1. Change an answer (insurance, income, state) and watch the groups and explanations change. Blank answers should produce "needs more information", not a guess.
2. Search `migraine` (a program with no filled-in terms: it appears as **terms not verified**) and `heart failure`.
3. Add two or three programs to your plan, open **Your plan**, and use "Print or save as PDF" (your browser does this on your computer).
4. Open **Compare programs**, tick two or three, and read the side-by-side table.
5. Try a misspelling (`zentrvaa`) and a variant name (`zentrava injection`).
6. Use only a keyboard, or a screen reader, for one scenario. (Not yet tested with a screen reader: please report what you find.)

## What to judge
- Is it clear what "may match", "needs more information", "terms not verified" and "conflicts" mean? Would a patient or colleague read them correctly?
- Does it ever sound like a promise of eligibility, savings or approval? It shouldn't.
- Does the explanation under each result tell you what to ask the program? Is anything missing that you would need?
- Is the comparison useful in your workflow? Is the plan something you'd hand to someone?
- Where did you get stuck or have to guess?

## Privacy: what to expect, and how to check it yourself
Nothing you type is saved or sent. Search words do appear in the page address after the `#`, so they can end up in your browser history. The only thing stored is an optional plan (program ids and your own progress marks) in your browser tab, and only if you add programs. To check: open your browser's developer tools, look at the **Network** tab while using the site (only files from `localhost:4174` should load; there should be no requests when you click Check), and look at **Application** > storage.

## What this evaluation can't tell you
- It doesn't test whether real programs' rules are captured correctly. The real dataset has its own review process.
- The matching engine was checked separately against 164 invented scenarios (379 individual checks) on 31 made-up programs, not on this data. That shows it follows its written rules, not that it predicts real outcomes.
- Spanish is not available. Accessibility has been checked by automated tools and not yet by people using assistive technology.

## Sending feedback
There is no feedback form (the tool collects nothing). Please send notes to whoever gave you this build.
