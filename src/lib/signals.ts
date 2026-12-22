import { z } from "zod";
export const evidence = z.object({
  provider: z.enum(["Kick", "Twitch"]),
  channel: z.string(),
  started: z.iso.datetime(),
  observed: z.iso.datetime(),
  baseline: z.number(),
  samples: z.array(z.number()).min(8).max(32),
  pattern: z.enum(["jump", "surge", "return", "cycles", "plateau"]),
  explanation: z.string().optional(),
  appeal: z.string().optional(),
  initialDecision: z.string().optional(),
  repeat: z.boolean().optional(),
  elevated: z.boolean().optional(),
  v: z.literal(1),
});
export type Signal = z.infer<typeof evidence>;
export function inspect(points: { time: number; count: number }[]) {
  const recent = points.slice(-32);
  let i = recent.length - 1;
  while (
    i > 0 &&
    recent[i].time > recent[i - 1].time &&
    recent[i].time - recent[i - 1].time <= 12 * 60000
  )
    i--;
  const samples = recent.slice(i).map((p) => p.count);
  if (samples.length < 8 || samples.some((v) => !Number.isInteger(v) || v < 0))
    return null;
  const prior = samples.slice(0, -2).sort((a, b) => a - b);
  const baseline =
    (prior[Math.floor((prior.length - 1) / 2)] +
      prior[Math.floor(prior.length / 2)]) /
    2;
  const high = Math.max(5 * baseline, baseline + 50);
  const prev = samples.at(-2)!,
    last = samples.at(-1)!;
  const low = Math.max(10, baseline * 1.5);
  const tail = samples.slice(-12);
  const repeats = tail.filter(
    (v, i) =>
      i > 0 &&
      i < tail.length - 1 &&
      v >= high &&
      tail[i - 1] <= low &&
      tail[i + 1] <= low,
  ).length;
  // A sustained step followed by a sudden return can hide its own baseline.
  const block = samples.slice(-5, -1),
    history = samples.slice(0, -5).sort((a, b) => a - b);
  if (history.length >= 6) {
    const median =
      (history[Math.floor((history.length - 1) / 2)] +
        history[Math.floor(history.length / 2)]) /
      2;
    const floor = Math.min(...block);
    if (
      floor >= Math.max(median * 5, median + 50) &&
      Math.max(...block) - floor <= Math.max(2, floor * 0.02) &&
      last <= Math.max(10, median * 1.5)
    )
      return { pattern: "plateau", samples, baseline: median } as const;
  }
  const pattern =
    repeats >= 3 && prev >= high && last <= low
      ? "cycles"
      : last >= high
        ? prev >= high
          ? "surge"
          : "jump"
        : prev >= high && last <= Math.max(10, baseline * 1.5)
          ? "return"
          : null;
  return pattern ? ({ pattern, samples, baseline } as const) : null;
}
export function parseSignal(raw: string) {
  try {
    return evidence.safeParse(JSON.parse(raw)).data;
  } catch {
    return undefined;
  }
}
