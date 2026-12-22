export type Inputs = {
  engagement: number | null;
  consistency: number | null;
  stability: number | null;
  completion: number | null;
  growth: number | null;
  verification: number | null;
};
export function score(values: Inputs) {
  const weights = {
    engagement: 25,
    consistency: 20,
    stability: 20,
    completion: 15,
    growth: 10,
    verification: 10,
  };
  let sum = 0;
  for (const key of Object.keys(weights) as Array<keyof Inputs>) {
    const value = values[key];
    if (value === null || !Number.isFinite(value) || value < 0 || value > 100)
      return null;
    sum += value * weights[key];
  }
  return Math.round(sum / 100);
}
