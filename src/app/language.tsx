"use client";
import { createContext, useContext, type ReactNode } from "react";
import { translator, languages, names } from "@/lib/languages";
const Locale = createContext("en");
export function Language({
  lang,
  children,
}: {
  lang: string;
  children: ReactNode;
}) {
  return <Locale.Provider value={lang}>{children}</Locale.Provider>;
}
export function useText(tr: boolean) {
  const lang = useContext(Locale);
  return translator(tr ? "tr" : lang);
}
export function SelectLanguage({ compact = false }: { compact?: boolean }) {
  const lang = useContext(Locale);
  return (
    <div className={compact ? "spLangPicker" : "extraLanguage"}>
      {compact && <span aria-hidden="true">{lang.toUpperCase()} ▾</span>}
      <select
        value={lang}
        aria-label={translator(lang)("Language", "Dil")}
        onChange={(e) => {
          document.cookie =
            "lang=" + e.target.value + ";path=/;max-age=31536000;SameSite=Lax";
          const url = new URL(location.href);
          if (url.pathname === "/company")
            url.searchParams.set("lang", e.target.value);
          location.replace(url.href);
        }}
      >
        {languages.map((l, i) => (
          <option key={l} value={l}>
            {names[i]}
          </option>
        ))}
      </select>
    </div>
  );
}
