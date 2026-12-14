// i18n core (no React): languages, formatting and lookup.
import en from "./en.js";
import es from "./es.js";

export const LANGS = { en: { label: "English", dict: en }, es: { label: "Español", dict: es } };
export const KEY = "cureaid:lang";

export function initialLang() {
  try { const s = localStorage.getItem(KEY); if (s && LANGS[s]) return s; } catch { /* blocked */ }
  return (navigator.language || "en").toLowerCase().startsWith("es") ? "es" : "en";
}
export function format(str, vars) {
  return vars ? str.replace(/\{(\w+)\}/g, (m, k) => (vars[k] ?? m)) : str;
}
export function translate(lang, key, vars) {
  const s = LANGS[lang]?.dict[key] ?? en[key];
  if (s == null) { if (import.meta.env?.DEV) console.warn(`[i18n] missing key: ${key}`); return key; }
  if (typeof s === "function") return s(vars || {});
  return format(s, vars);
}

