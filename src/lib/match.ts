import type { Brief } from "./network";
export function match(
  b: Brief,
  p: Record<string, string>,
  country: string,
  avg: number | null,
  extra?: {
    industry?: string;
    fee: string;
    rating?: { value: number | null; completion: number | null };
  },
) {
  const parts: [string, number, boolean][] = [
    [
      "Platform",
      25,
      b.platform.split(" + ").some((x) => p.platform?.includes(x)),
    ],
    ["Category", 25, overlap(b.category, p.categories)],
    ["Language", 15, overlap(b.language, p.languages)],
    ["Country", 10, overlap(b.country, country)],
    ["Availability", 15, p.available === "yes"],
    [
      "Audience size",
      10,
      b.minimum === 0 ||
        (avg !== null &&
          avg >= b.minimum &&
          b.platform.includes(
            URL.parse(p.channel)?.hostname.endsWith("twitch.tv")
              ? "Twitch"
              : "Kick",
          )),
    ],
  ];
  if (p.industries && extra?.industry)
    parts.push(["Industry", 10, overlap(extra.industry, p.industries)]);
  if (p.formats) parts.push(["Format", 10, overlap(b.format, p.formats)]);
  if (p.audienceTags)
    parts.push(["Audience", 15, overlap(b.audience, p.audienceTags)]);
  const budgetOk =
    !extra ||
    !p.minFee ||
    Number(extra.fee) >= Math.round(Number(p.minFee) * 100);
  if (extra && p.minFee) parts.push(["Budget", 10, budgetOk]);
  const perf = extra?.rating?.value,
    completion = extra?.rating?.completion;
  const bonus = perf != null ? 15 : completion != null ? 10 : 0;
  const value = perf ?? completion ?? 0;
  const earned =
    parts.reduce((n, [, w, ok]) => n + (ok ? w : 0), 0) + (bonus * value) / 100;
  const possible = parts.reduce((n, [, w]) => n + w, 0) + bonus;
  return {
    preferred: budgetOk,
    missing: parts.filter((x) => !x[2]).map((x) => x[0]),
    score: Math.round((100 * earned) / possible),
    reasons: [
      ...parts.filter((x) => x[2]).map((x) => x[0]),
      ...(bonus
        ? [(perf != null ? "Performance" : "Completion") + " " + value + "/100"]
        : []),
    ],
    eligible: parts[0][2] && parts[4][2] && parts[5][2],
  };
}
function overlap(a: string, b = "") {
  const split = (v: string) =>
    v.split(/[,;|]/).map(normalizeTag).filter(Boolean);
  const options = new Set(split(b));
  return split(a).some((k) => k === "*" || options.has(k));
}
const aliases: Record<string, string> = {
  turkce: "tr",
  turkish: "tr",
  turkiye: "tr",
  turkey: "tr",
  english: "en",
  ingilizce: "en",
  almanca: "de",
  german: "de",
  deutsch: "de",
  gaming: "gaming",
  oyun: "gaming",
  teknoloji: "technology",
  muzik: "music",
  egitim: "education",
  spor: "sports",
  sanat: "arts",
  sohbet: "just chatting",
};
export function normalizeTag(v: string) {
  const key = v
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replaceAll("ı", "i")
    .replace(/\s+/g, " ");
  return Object.hasOwn(aliases, key) ? aliases[key] : key;
}
