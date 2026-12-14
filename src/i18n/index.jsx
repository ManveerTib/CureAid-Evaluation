// i18n React bindings. Core lookup lives in core.js.
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { LANGS, KEY, initialLang, translate } from "./core.js";

const Ctx = createContext({ lang: "en", setLang: () => {}, t: (k) => k });

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(initialLang);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  const value = useMemo(() => ({
    lang,
    setLang: (l) => { if (!LANGS[l]) return; setLangState(l); try { localStorage.setItem(KEY, l); } catch { /* blocked */ } },
    t: (key, vars) => translate(lang, key, vars),
  }), [lang]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
// eslint-disable-next-line react-refresh/only-export-components
export const useI18n = () => useContext(Ctx);
