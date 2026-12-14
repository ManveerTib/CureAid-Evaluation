// Browser tests for the EVALUATION build (npm run demo:build; npm run demo:preview serves it on :4174).
import { chromium } from "playwright";
const BASE = process.argv[2] || "http://localhost:4174/";
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log(`  ${c ? "✓" : "✗"} ${m}`); };
const realNames = ["Humira", "Dupixent", "Keytruda", "Eliquis", "Ozempic", "Xarelto", "Stelara", "Enbrel", "Entresto", "Jardiance", "Trulicity", "Otezla", "Pfizer", "Amgen", "Genentech", "Novartis", "AbbVie", "Janssen"];   // a sample: the full production list is not in this package
const esc = (n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); const realRe = new RegExp("\\b(" + realNames.map(esc).join("|") + ")\\b", "i");
const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); const p = await ctx.newPage();
const reqs = [], errs = []; p.on("request", r => reqs.push({ url: r.url(), method: r.method(), body: r.postData() || "" }));
p.on("pageerror", e => errs.push(e.message)); p.on("console", m => m.type() === "error" && errs.push(m.text()));
p.on("popup", () => errs.push("a popup opened"));
const go = async (h) => { await p.goto("about:blank"); await p.goto(BASE + h, { waitUntil: "networkidle" }); await p.waitForTimeout(500); };
const PAGES = ["", "#programs", "#programs?id=9001", "#eligibility", "#eligibility?demo=a", "#plan", "#navigator", "#help", "#guide?slug=how-to-apply", "#prepare?id=9001", "#appeal", "#about", "#privacy", "#terms", "#corrections"];

console.log("Self-checks (these must be able to fail)");
ok(realRe.test("Humira") && realRe.test("Fictional text mentioning Dupixent here"), "the real-name detector matches real names");
ok(!realRe.test("Zentrava Copay Card (fictional) by Fictional Pharma A"), "…and does not match the fictional ones");
await go("#about");
await p.evaluate(() => { const a = document.createElement("a"); a.id = "probe"; a.href = "https://example.org/x"; a.textContent = "probe"; document.querySelector("main").appendChild(a); const t = document.createElement("a"); t.id = "probe2"; t.href = "tel:+18005550199"; t.textContent = "call"; document.querySelector("main").appendChild(t); });
await p.waitForTimeout(150);
ok(await p.locator("#probe").getAttribute("href") === null && await p.locator("#probe2").getAttribute("href") === null, "a link added after the page loads is turned off too (web and phone)");

console.log("Labelling on every page");
let allBanner = true, allTitle = true, anyReal = [], extLinks = [];
for (const h of PAGES) {
  await go(h);
  const t = await p.locator("#root").innerText(); const banner = await p.locator(".demo-banner").innerText().catch(() => "");
  if (!/EVALUATION BUILD/.test(banner) || !/student/i.test(banner) || !/fictional/i.test(banner) || !/not.*real healthcare or financial assistance decisions|Do not use it to make real/i.test(banner)) allBanner = false;
  if (!(await p.title()).startsWith("[EVALUATION")) allTitle = false;
  const m = t.match(realRe); if (m) anyReal.push(`${h || "#home"}: ${m[0]}`);
  const bad = await p.evaluate(() => [...document.querySelectorAll("a[href]")].filter(a => { const r = a.getAttribute("href"); return /^(mailto|tel|sms):/i.test(r) || (!r.startsWith("#") && new URL(r, location.href).origin !== location.origin); }).map(a => a.getAttribute("href")));
  extLinks.push(...bad.map(x => `${h || "#home"}: ${x}`));
}
ok(allBanner, "every page shows the student-project statement and the 'EVALUATION BUILD, fictional, not for real decisions' banner");
ok(allTitle, "every page title starts with [EVALUATION, fictional]");
ok(anyReal.length === 0, `no real drug, generic or sponsor name on any page${anyReal.length ? ": " + anyReal[0] : ""}`);
ok(extLinks.length === 0, `no live link leaves the site (web, phone or email) on any page${extLinks.length ? ": " + extLinks[0] : ""}`);
await go("#guide?slug=how-to-apply");
const dead = p.locator("a.demo-link-off"); ok(await dead.count() > 0, `guide source links are present but turned off (${await dead.count()})`);
const before = p.url(); await dead.first().click({ force: true }).catch(() => {}); await p.waitForTimeout(200);
ok(p.url() === before && (await ctx.pages()).length === 1, "clicking a turned-off link goes nowhere");
ok(await dead.first().getAttribute("aria-disabled") === "true", "turned-off links are announced as disabled (aria-disabled)");

console.log("Layout and print");
for (const [name, vp] of [["desktop", { width: 1280, height: 800 }], ["phone", { width: 375, height: 800 }]]) {
  await p.setViewportSize(vp); await go("#programs"); await p.evaluate(() => window.scrollTo(0, 1500)); await p.waitForTimeout(250);
  const cover = await p.evaluate(() => [...document.querySelectorAll(".m-nav a, .m-nav button")].filter(e => e.offsetParent).map(e => { const r = e.getBoundingClientRect(); const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return t && (e === t || e.contains(t)); }));
  ok(cover.length > 0 && cover.every(Boolean), `${name}: the navigation stays visible below the banner after scrolling (${cover.length} links)`);
  await go("#eligibility?demo=a"); for (let i = 0; i < 25; i++) await p.keyboard.press("Shift+Tab");
  const hidden = await p.evaluate(() => { const a = document.activeElement; if (!a || a.closest(".m-nav,.demo-banner")) return false; const top = a.getBoundingClientRect().top, ban = document.querySelector(".demo-banner").getBoundingClientRect().bottom, nav = document.querySelector(".m-nav").getBoundingClientRect().bottom; return top < Math.max(ban, nav) - 1; });
  ok(!hidden, `${name}: a focused control is not hidden under the banner or navigation`);
}
await p.setViewportSize({ width: 1280, height: 900 }); await go("#plan");
await p.emulateMedia({ media: "print" });
const pr = await p.evaluate(() => { const b = document.querySelector(".demo-banner"), s = getComputedStyle(b), r = b.getBoundingClientRect(); return { pos: s.position, disp: s.display, visible: r.width > 100 && r.height > 10, text: b.innerText }; });
ok(pr.pos === "fixed" && pr.disp !== "none" && pr.visible && /fictional/.test(pr.text), "print styling: the notice is fixed and visible (a browser repeats a fixed element on every printed page)");
await p.emulateMedia({ media: "screen" });
await p.evaluate(() => { const f = document.createElement("form"); f.id = "pf"; f.action = "https://example.org/collect"; f.method = "post"; const i = document.createElement("input"); i.name = "x"; f.appendChild(i); document.body.appendChild(f); const ar = document.createElement("map"); ar.innerHTML = '<area id="pa" href="https://example.org/a" shape="rect" coords="0,0,5,5">'; document.body.appendChild(ar); });
await p.waitForTimeout(150);
ok(await p.locator("#pf").getAttribute("action") === null && await p.locator("#pa").getAttribute("href") === null, "a form action or image-map link added to the page is turned off too");
await go("#guide?slug=how-to-apply"); const sr = await p.locator("a.demo-link-off .sr-only").allInnerTexts();
ok(sr.length > 0 && sr.every(t => !/opens/i.test(t)), "turned-off links no longer tell screen-reader users they open a new tab");
const labels = await p.locator("a.demo-link-off").allInnerTexts(); ok(new Set(labels).size === labels.length, "turned-off source links have distinct labels");
ok(!/Reviewed (November|December)|Guides reviewed/.test(await p.locator("#root").innerText()), "guide pages do not claim a real review date");

console.log("Wording on fictional data");
await go("#programs?id=9001"); const drawer = await p.locator("#root").innerText();
ok(!/official page|official site|didn’t load|Official link last checked|published terms|Listed by the program/i.test(drawer), "the program page makes no claim about an official page, a website check or published terms");
await go("#about"); const about = await p.locator("#root").innerText();
ok(!/drugmakers, with the official link|GitHub Pages|Every “Apply” link/.test(about) && /fictional/.test(about), "the About page describes fictional data and no real hosting or apply links");
await go("#privacy"); ok(!/GitHub Pages|Every “Apply” link/.test(await p.locator("#root").innerText()), "the Privacy page doesn't describe real hosting or apply links");
await go("#eligibility?demo=b"); ok(!/against its official page/.test(await p.locator("#root").innerText()), "no result text refers to checking an official page");
await go("#programs"); ok(/fictional assistance programs/.test(await p.locator("#root").innerText()), "the programs page says the programs are fictional");

console.log("Five fictional scenarios");
const group = async (name) => (await p.locator(`.mx-group:has(h2:has-text("${name}"))`).count()) ? await p.locator(`.mx-group:has(h2:has-text("${name}"))`).innerText() : "";
await go("#eligibility"); const links = await p.locator(".mx-demo a").allInnerTexts();
ok(links.length === 5 && links.every(l => /Scenario [A-E] \(fictional\)/.test(l)), `five scenario links, all labelled fictional (${links.join(" | ")})`);
const S = {};
for (const k of ["a", "b", "c", "d", "e"]) { await go("#eligibility?demo=" + k); S[k] = await p.locator("#root").innerText(); }
ok(/May match[\s\S]*Zentrava Copay Card/.test(S.a) && /Funding closed or waitlisted[\s\S]*Zentrava Patient Assistance/.test(S.a), "A: copay card may match; the assistance program is flagged for its waitlist");
ok(/Conflicts with your answers[\s\S]*Zentrava Copay Card/.test(S.b) && /Funding closed or waitlisted/.test(S.b) && /Northeast Rx Help/.test(S.b), "B: Medicare conflicts with the copay card; a waitlist and a state-only program are explained");
ok(/brevinx/.test(S.c) && /Funding closed or waitlisted[\s\S]*Brevinex Savings/.test(S.c) && /Other places that may help[\s\S]*Hope Fund/.test(S.c), "C: the misspelled name still finds Brevinex; a charity fund is offered as an alternative with a reason");
ok(/May match[\s\S]*Calmorid Free Medication[\s\S]*Lone Star/.test(S.d) && /Needs more information[\s\S]*Calmorid Copay Card/.test(S.d), "D: two may-match programs and one that needs more information");
ok(/Conflicts with your answers[\s\S]*Gut Health Access/.test(S.e) && /Income: Doesn’t fit/.test(S.e), "E: the stricter per-medication income limit is a documented conflict");
ok(!/eligible|guarantee|approved|you qualify/i.test(Object.values(S).join(" ").replace(/not guarantee|can’t promise|doesn’t decide eligibility|eligibility/gi, "")), "no eligibility, guarantee or approval language in any scenario result");
await go("#eligibility"); await p.locator('input[type=search]').first().fill("zentrvaa"); await p.keyboard.press("Enter"); await p.waitForTimeout(300);
ok(/Zentrava/.test(await p.locator("#root").innerText()), "fuzzy matching works on the fictional names");
await p.locator('input[type=search]').first().fill("zentrava injection"); await p.keyboard.press("Enter"); await p.waitForTimeout(300);
ok(/Zentrava/.test(await p.locator("#root").innerText()), "the fictional synonym works");

console.log("Planning and comparison");
await go("#eligibility?demo=d"); await p.locator('button:has-text("Add to plan")').first().click(); await p.locator('button:has-text("Add to plan")').nth(1).click().catch(() => {});
await p.locator('a:has-text("View your plan")').click(); await p.waitForTimeout(400);
const plan = await p.locator("#root").innerText();
ok(await p.locator(".mx-planlist > li").count() >= 1, "programs can be added to a plan");
ok(/Fictional number for demonstration only\. Do not call\./.test(plan) && /1-800-555-01\d\d/.test(plan), "plan phone numbers are fictional and say so");
ok(/Fictional demonstration value/.test(plan) && !/read on the official page|confirmed on the official page/i.test(plan), "no value is described as read on, or confirmed against, an official page");
ok(await p.locator('button:has-text("Print or save as PDF")').count() === 1, "print or save as PDF is available (done by the browser, locally)");
await go("#navigator"); const rows = await p.locator(".mx-row").count(); ok(rows === 14, `compare page lists the 14 fictional programs (${rows})`);
await p.locator(".mx-row input[type=checkbox]").nth(0).check(); await p.locator(".mx-row input[type=checkbox]").nth(1).check(); await p.waitForTimeout(200);
ok(await p.locator(".mx-compare table th[scope=col]").count() >= 3 && /Fictional/.test(await p.locator(".mx-compare").innerText()), "side-by-side comparison works and is labelled fictional");
await go("#programs?id=9001"); ok(/Fictional demonstration program/.test(await p.locator("#root").innerText()), "a program page says it is a fictional demonstration program");
await go("#programs"); await p.locator('input[type=search]').first().fill("psoriasis"); await p.keyboard.press("Enter"); await p.waitForTimeout(300);
ok(/Zentrava/.test(await p.locator("#root").innerText()), "searching a condition finds fictional programs");

console.log("Nothing real or personal leaves the browser");
const hosts = [...new Set(reqs.map(r => new URL(r.url).host))]; ok(hosts.length === 1 && hosts[0] === new URL(BASE).host, `only the evaluation server was contacted (${hosts.join(", ")})`);
ok(reqs.every(r => r.method === "GET" && !r.body), "every request was a plain GET with no body");
const sw = await p.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length); ok(sw === 0, "no service worker is installed");
const stor = await p.evaluate(() => ({ l: localStorage.length, c: document.cookie, s: Object.keys(sessionStorage) })); ok(stor.l === 0 && stor.c === "", "no localStorage and no cookies");
ok(errs.length === 0, `no console or page errors${errs.length ? ": " + errs[0] : ""}`);
await b.close(); console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
