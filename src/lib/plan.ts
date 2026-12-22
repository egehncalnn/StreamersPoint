import { cost } from "./launch";
export const MAX_SLOTS = 500;
export function plan(total: string, rate: string, slots: string) {
  const budget = cost(total),
    unit = cost(rate),
    num = Number(slots);
  if (
    budget < 100 ||
    unit < 100 ||
    !/^[1-9]\d{0,2}$/.test(slots) ||
    num > MAX_SLOTS
  )
    return null;
  return {
    budget,
    unit,
    num,
    capacity: Math.min(MAX_SLOTS, Math.floor(budget / unit)),
  };
}
