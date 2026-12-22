export function splitUSD(value: unknown, rate: number) {
  const gross = BigInt(String(value));
  if (gross < 0n || !Number.isInteger(rate) || rate < 0 || rate > 10000)
    throw Error("invalid");
  const fee = (gross * BigInt(rate)) / 10000n;
  return { gross, fee, net: gross - fee };
}
