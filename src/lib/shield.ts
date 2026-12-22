import { isIP } from "node:net";
export function networkKey(ip: string) {
  if (isIP(ip) === 4) return ip;
  if (isIP(ip) !== 6) return "unknown";
  const host = new URL("http://[" + ip + "]/").hostname.slice(1, -1);
  const [a, b] = host.split("::");
  const left = a ? a.split(":") : [],
    right = b ? b.split(":") : [];
  const parts = left.concat(
    Array(8 - left.length - right.length).fill("0"),
    right,
  );
  if (parts.slice(0, 6).join(":") === "0:0:0:0:0:ffff") {
    const [x, y] = parts.slice(6).map((v) => parseInt(v, 16));
    return [x >> 8, x & 255, y >> 8, y & 255].join(".");
  }
  return parts.slice(0, 4).join(":");
}
export class Budget {
  private buckets = new Map<string, { left: number; at: number }>();
  private sweep = 0;
  constructor(private max = 30000) {}
  take(key: string, capacity: number, minute: number, now = Date.now()) {
    if (now >= this.sweep) {
      this.sweep = now + 30000;
      for (const [k, v] of this.buckets)
        if (now - v.at >= 120000) this.buckets.delete(k);
    }
    const before = this.buckets.get(key);
    if (!before && this.buckets.size >= this.max) return 30;
    const n = before
      ? Math.min(
          capacity,
          before.left + (Math.max(0, now - before.at) * minute) / 60000,
        )
      : capacity;
    this.buckets.set(key, { at: now, left: n >= 1 ? n - 1 : n });
    return n >= 1 ? 0 : Math.ceil(((1 - n) * 60) / minute);
  }
}
export const requests = new Budget();
export const actions = new Budget();
export function gate(
  path: string,
  method: string,
  ip: string,
  store = requests,
  sharedLocal = false,
) {
  const key = networkKey(ip);
  const write = !["HEAD", "GET", "OPTIONS"].includes(method);
  const base = store.take("all:" + key, sharedLocal ? 600 : 120, 240);
  if (base) return base;
  if (path.startsWith("/api/auth/") && write)
    return store.take("auth:" + key, 25, 30);
  if (path === "/api/export")
    return store.take("export:" + key, sharedLocal ? 6 : 3, 3);
  if (write) return store.take("write:" + key, sharedLocal ? 200 : 60, 90);
  return 0;
}
export function limited(seconds: number) {
  return Response.json(
    { error: "RATE_LIMITED", retryAfter: seconds },
    {
      status: 429,
      headers: { "Retry-After": String(seconds), "Cache-Control": "no-store" },
    },
  );
}
export const financial = new Set([
  "accept",
  "fund",
  "approve",
  "sandbox",
  "refund",
  "decide",
  "commission",
]);
export function strictMode(origin = process.env.BETTER_AUTH_URL) {
  return !/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin || "");
}
export function restriction(
  op: string,
  mfa: boolean,
  created: number,
  strict: boolean,
  frozen: boolean,
  now = Date.now(),
) {
  if (financial.has(op) && frozen) return "freeze";
  if (!strict || (!financial.has(op) && op !== "staffRole")) return null;
  if (!mfa) return "mfa";
  if (!Number.isFinite(created) || created > now || now - created >= 900000)
    return "login";
  return null;
}
