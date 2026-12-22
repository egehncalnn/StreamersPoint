export const tiers = [
  ["Emerging Creator", "Yeni Yayıncı"],
  ["Rising Creator", "Yükselen Yayıncı"],
  ["Established Creator", "Deneyimli Yayıncı"],
  ["Professional Creator", "Profesyonel Yayıncı"],
  ["Elite Creator", "Elit Yayıncı"],
] as const;
export const targets = [
  { weeks: 1, score: 0, jobs: 0, completion: 0 },
  { weeks: 3, score: 50, jobs: 0, completion: 0 },
  { weeks: 5, score: 65, jobs: 1, completion: 70 },
  { weeks: 7, score: 75, jobs: 3, completion: 85 },
  { weeks: 8, score: 85, jobs: 5, completion: 95 },
];
export function activity(r: {
  active: boolean;
  weekCounts?: number[];
  value: number | null;
  finished: number;
  completion: number | null;
}) {
  const counts = Array.from({ length: 8 }, (_, i) => r.weekCounts?.[i] ?? 0);
  const weeks = counts.filter((n) => n > 0).length;
  let tier = -1;
  if (r.active)
    targets.forEach((g, i) => {
      if (
        weeks >= g.weeks &&
        (r.value ?? 0) >= g.score &&
        r.finished >= g.jobs &&
        (r.completion ?? 0) >= g.completion
      )
        tier = i;
    });
  return { tier, counts, weeks };
}
export function levelName(tier: number, tr: boolean) {
  return tiers[tier]?.[Number(tr)] || "";
}
