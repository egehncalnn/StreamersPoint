import { lookup } from "@/lib/kick";
import { privateBeta } from "@/lib/pilot";
import { access } from "@/lib/access";
import { trusted } from "@/lib/auth";
const cache = new Map<
  string,
  { expires: number; value: Awaited<ReturnType<typeof lookup>> }
>();
let start = 0,
  requests = 0;
export async function POST(req: Request) {
  const fail = (status: number) => new Response(null, { status });
  if (!trusted(req) || (privateBeta() && !(await access()))) return fail(403);
  const len = Number(req.headers.get("content-length"));
  if (!len || len > 150) return fail(400);
  const slug = (await req.text()).trim().toLowerCase();
  if (!/^[a-z0-9_-]{1,60}$/.test(slug)) return fail(400);
  const hit = cache.get(slug);
  if (hit && hit.expires > Date.now())
    return hit.value ? Response.json(hit.value) : fail(404);
  if (Date.now() - start >= 60000) {
    requests = 0;
    start = Date.now();
  }
  if (++requests > 30) return fail(429);
  try {
    const value = await lookup(slug);
    if (cache.size >= 100) cache.delete(cache.keys().next().value!);
    cache.set(slug, { expires: Date.now() + 30000, value });
    return value ? Response.json(value) : fail(404);
  } catch {
    return fail(503);
  }
}
