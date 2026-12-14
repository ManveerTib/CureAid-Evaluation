// Action plan storage. Local to this browser only; nothing here is ever sent anywhere.
// By default a plan lives for this tab session (sessionStorage). The user can choose to keep it on this
// device (localStorage). Only program ids and the user's own progress marks are stored. Never the answers
// (insurance, income, household, state, condition), names, documents or contact details.

const KEY = "cureaid:plan:v1";
export const PROGRESS = ["not_started", "preparing", "contacted", "started", "submitted", "decision"];

function stores() {
  const out = [];
  try { out.push(window.sessionStorage); } catch { /* storage blocked */ }
  try { out.push(window.localStorage); } catch { /* storage blocked */ }
  return out;
}
const empty = () => ({ v: 1, programIds: [], progress: {}, persist: false, updatedAt: null });

export function getPlan() {
  for (const s of stores()) {
    try {
      const raw = s.getItem(KEY);
      if (raw) { const p = JSON.parse(raw); if (p && p.v === 1 && Array.isArray(p.programIds)) return { ...empty(), ...p }; }
    } catch { /* corrupt entry: ignore */ }
  }
  return empty();
}

function write(plan) {
  const next = { ...plan, updatedAt: new Date().toISOString() };
  const [session, local] = [safe(() => window.sessionStorage), safe(() => window.localStorage)];
  try {
    if (next.persist) { local?.setItem(KEY, JSON.stringify(next)); session?.removeItem(KEY); }
    else { session?.setItem(KEY, JSON.stringify(next)); local?.removeItem(KEY); }
  } catch { /* quota or blocked: the plan still works for this page view */ }
  listeners.forEach(fn => fn(next));
  return next;
}
function safe(f) { try { return f(); } catch { return null; } }

export function savePlan({ programIds } = {}) {
  const cur = getPlan();
  const ids = [...new Set((programIds || cur.programIds).map(String))];
  return write({ ...cur, programIds: ids });
}
export const addToPlan = (id) => savePlan({ programIds: [...getPlan().programIds, String(id)] });
export const removeFromPlan = (id) => { const c = getPlan(); const { [id]: _p, ...progress } = c.progress; void _p; return write({ ...c, programIds: c.programIds.filter(x => x !== String(id)), progress }); };
export function setProgress(id, status) {
  if (!PROGRESS.includes(status)) return getPlan();
  const c = getPlan(); return write({ ...c, progress: { ...c.progress, [id]: status } });
}
export const setPersist = (persist) => write({ ...getPlan(), persist: Boolean(persist) });
export function clearPlan() {
  for (const s of stores()) { try { s.removeItem(KEY); } catch { /* ignore */ } }
  listeners.forEach(fn => fn(empty()));
  return empty();
}

const listeners = new Set();
export function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); }
