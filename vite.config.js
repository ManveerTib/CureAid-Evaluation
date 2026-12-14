import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { existsSync, rmSync } from 'node:fs'
import path from 'node:path'

// Firebase Hosting and Capacitor serve from "/". The GitHub Pages workflow
// sets VITE_BASE=/CureAidNEW/ (the repo name) for its subpath build.
//
// `vite build --mode demo` makes the separate EVALUATION build (docs/evaluation/EVALUATION-GUIDE.md):
// fictional data only, external links off, no service worker or install manifest, output in dist-demo/.
// It never touches the production dataset (data/programs.app.json), and the production build never sees data/demo/.
function evaluationBuild() {
  const demoData = path.resolve('data/demo/programs.app.json')
  const OFF = 'https://external-links-disabled.invalid/'
  let n = 0
  return {
    name: 'cureaid-evaluation-build',
    enforce: 'pre',
    // The catalog import resolves to the fictional dataset.
    resolveId(source) { if (source.endsWith('data/programs.app.json')) return demoData },
    // The guide pages cite real organizations and link to them. Strip every link target and name so the build contains none.
    transform(code, id) {
      if (id.endsWith('fpl-guidelines.json')) return { code: code.replace(/"source":\s*"[^"]*"/, '"source": ""'), map: null }
      if (!id.endsWith('src/data/guides.js')) return null
      let out = code.replace(/\{ name: "[^"]*",(?: what: "[^"]*",)? url: "https?:\/\/[^"]*" \}/g, () => { n += 1; return `{ name: "External resource ${n} (turned off in the evaluation build)", url: "${OFF}${n}" }` })
      // General explainer prose names a few real organizations and a real federal program. Replace them with generic wording.
      const SCRUB = [[/HealthWell and Patient Advocate Foundation’s TotalAssist/g, 'Independent charitable funds'], [/Medicare\.gov has a tool/g, 'A state or federal website may have a tool'], [/Extra Help/g, 'low-income drug cost help'], [/NeedyMeds/g, 'a listing site'], [/TotalAssist/g, 'a charitable fund'], [/HealthWell/g, 'a charitable fund']]
      for (const [re, to] of SCRUB) out = out.replace(re, to)
      return { code: out, map: null }
    },
    // The synonym table names real products; the evaluation build uses invented ones instead (so synonyms can still be demonstrated).
    //   and the poverty-guideline file cites a government page: the citation is not needed to evaluate the software.
    load(id) {
      if (id.endsWith('src/engine/synonyms.js')) return "export const SYNONYMS = new Map([['zentrava injection', 'zentrava'], ['brevinex tablets', 'brevinex'], ['calmoral', 'calmorid']])"
      return null
    },
    transformIndexHtml(html) {
      return html
        .replace(/<title>[^<]*<\/title>/, '<title>CureAid EVALUATION BUILD (fictional data)</title>')
        .replace(/<meta name="description"[^>]*>/, '<meta name="description" content="Evaluation build of CureAid, a student project, with fictional programs, for software evaluation only. Not for real healthcare or financial assistance decisions." />')
        .replace(/<meta property="og:title"[^>]*>/, '<meta property="og:title" content="CureAid EVALUATION BUILD (fictional data)" />')
        .replace(/<meta property="og:description"[^>]*>/, '<meta property="og:description" content="A student project. Fictional data, for software evaluation only." />')
        .replace(/\s*<link rel="manifest"[^>]*>/, '')
        .replace(/<meta name="apple-mobile-web-app-title"[^>]*>/, '<meta name="apple-mobile-web-app-title" content="CureAid EVAL" />')
        .replace('</head>', '    <meta name="robots" content="noindex, nofollow, noarchive" />\n  </head>')
    },
    // No install manifest and no service worker in the output.
    closeBundle() { for (const f of ['sw.js', 'manifest.webmanifest']) { const p = path.resolve('dist-demo', f); if (existsSync(p)) rmSync(p) } },
  }
}

export default defineConfig(({ mode }) => {
  const demo = mode === 'demo'
  return {
    plugins: [react(), ...(demo ? [evaluationBuild()] : [])],
    base: process.env.VITE_BASE || '/',
    // The flag lives here, not in an .env file (those are git-ignored, so a fresh clone would silently build the wrong thing).
    define: demo ? { 'import.meta.env.VITE_DEMO': JSON.stringify('1') } : {},
    build: demo ? { outDir: 'dist-demo', emptyOutDir: true } : {},
    server: { host: true, port: 5173, strictPort: true },
    preview: { host: true, port: demo ? 4174 : 4173, strictPort: true },
  }
})
