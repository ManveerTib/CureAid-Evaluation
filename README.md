<p align="center"><img src="docs/logo/cureaid-logo.png" alt="CureAid" width="420"></p>

# CureAid evaluation build

**CureAid is a student project.** This is a website made by a student, not a company, a healthcare provider or a professional service.

This repository is the **evaluation build**: every program, drugmaker, medication and phone number in it is **fictional**. It exists only so nonprofit staff and healthcare professionals can judge how the software behaves. **Do not use it to make real healthcare or financial assistance decisions.** Links that leave the site are turned off, nothing you type is sent anywhere, and there are no accounts or analytics.

Guide for evaluators: [docs/evaluation/EVALUATION-GUIDE.md](docs/evaluation/EVALUATION-GUIDE.md)

## Run it on your computer
Node.js 20 or newer is required.
```bash
npm ci
npm run build      # builds into dist-demo/
npm run preview    # http://localhost:4174/
```

## Contents
`src/` the application · `data/demo/` the fictional programs · `scripts/demo/` builds the fictional dataset · `tests/` unit and browser tests.
This repository contains no real program data.

## Logo and font
The logo mark is in `docs/logo/cureaid-mark.svg` (and `public/CureAid Logo.svg`); the full logo is `docs/logo/cureaid-logo.png`. The wordmark font is Manrope (SIL Open Font License, copy in `docs/MANROPE-OFL.txt`), self-hosted so the site makes no outside requests.
