import { translator, languages } from "./languages";
import { cookies } from "next/headers";
export async function prefs() {
  const jar = await cookies();
  const raw = jar.get("lang")?.value || "en",
    lang = languages.includes(raw) ? raw : "en",
    tr = lang === "tr";
  return {
    tr,
    theme: jar.get("theme")?.value === "light" ? "light" : "dark",
    lang,
    t: translator(lang),
  };
}
