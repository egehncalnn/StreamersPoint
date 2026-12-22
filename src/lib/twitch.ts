import { sql } from "drizzle-orm";
import { z } from "zod";
import { rows } from "./network";
import { record } from "./kick";
const identity = z.object({
  id: z.string().regex(/^\d+$/),
  login: z.string().regex(/^[\w]+$/),
});
const stream = z.object({
  user_id: z.string(),
  user_login: z.string(),
  viewer_count: z.number().int().nonnegative(),
  started_at: z.iso.datetime(),
  game_name: z.string(),
});
let cached = "",
  expires = 0,
  paused = 0;
async function request(fetcher: typeof fetch, url: string, init: RequestInit) {
  const res = await fetcher(url, {
    ...init,
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });
  if (res.status === 401) expires = 0;
  if (res.status === 429)
    paused = Math.max(
      Date.now() + 60000,
      Number(res.headers.get("ratelimit-reset") || 0) * 1000 || 0,
    );
  if (!res.ok) throw Error("Twitch");
  return res.json();
}
async function token(fetcher: typeof fetch, params: Record<string, string>) {
  const data = await request(fetcher, "https://id.twitch.tv/oauth2/token", {
    method: "POST",
    body: new URLSearchParams({
      client_id: process.env.TWITCH_CLIENT_ID!,
      client_secret: process.env.TWITCH_CLIENT_SECRET!,
      ...params,
    }),
  });
  return z
    .object({
      access_token: z.string().min(1),
      expires_in: z.number().positive(),
    })
    .parse(data);
}
function helix(fetcher: typeof fetch, path: string, bearer: string) {
  return request(fetcher, "https://api.twitch.tv/helix/" + path, {
    headers: {
      "Client-Id": process.env.TWITCH_CLIENT_ID!,
      Authorization: "Bearer " + bearer,
    },
  });
}
type Target = { uid: string; external: string; slug: string };
async function observe(
  fetcher: typeof fetch,
  bearer: string,
  targets: Target[],
  verify: boolean,
) {
  const query = new URLSearchParams({ first: "100" });
  for (const t of targets) query.append("user_id", t.external);
  const result = await helix(fetcher, "streams?" + query, bearer);
  const live = z.array(stream).parse(result.data);
  if (
    result.pagination?.cursor ||
    live.some((v) => !targets.some((t) => t.external === v.user_id))
  )
    throw Error("Unexpected stream");
  let saved = 0;
  for (const t of targets) {
    const v = live.find((x) => x.user_id === t.external);
    try {
      if (v && v.user_login.toLowerCase() !== t.slug.toLowerCase())
        throw Error("channel");
      await record(
        t.uid,
        {
          slug: t.slug,
          broadcaster_user_id: t.external,
          stream: v
            ? {
                is_live: true,
                viewer_count: v.viewer_count,
                start_time: v.started_at,
              }
            : { is_live: false },
          category: v ? { name: v.game_name } : null,
        },
        verify,
        "Twitch",
      );
      saved++;
    } catch (e) {
      if (verify) throw e;
      await failed(t);
    }
  }
  return saved;
}
export async function authorize(
  uid: string,
  code: string,
  redirect_uri: string,
  fetcher: typeof fetch = fetch,
) {
  const auth = await token(fetcher, {
    code,
    redirect_uri,
    grant_type: "authorization_code",
  });
  const user = identity.parse(
    (await helix(fetcher, "users", auth.access_token)).data[0],
  );
  await observe(
    fetcher,
    auth.access_token,
    [{ uid, external: user.id, slug: user.login }],
    true,
  );
}
async function failed(t: Target) {
  await rows(
    sql`update connections set last_error='provider' where uid=${t.uid} and provider='Twitch' and external=${t.external}`,
  );
}
export async function syncTwitch(fetcher: typeof fetch = fetch) {
  if (
    !process.env.TWITCH_CLIENT_ID ||
    !process.env.TWITCH_CLIENT_SECRET ||
    Date.now() < paused
  )
    return 0;
  const due = await rows<Target>(
    sql`with due as (select uid from connections where provider='Twitch' and sync_after<=now() order by sync_after limit 50 for update skip locked) update connections c set sync_after=now()+interval '5 minutes' from due where c.uid=due.uid and c.provider='Twitch' returning c.uid,c.slug,c.external`,
  );
  if (!due.length) return 0;
  try {
    if (Date.now() >= expires) {
      const data = await token(fetcher, { grant_type: "client_credentials" });
      cached = data.access_token;
      expires = Date.now() + (data.expires_in - 60) * 1000;
    }
    return await observe(fetcher, cached, due, false);
  } catch {
    for (const t of due) await failed(t);
    return 0;
  }
}
export function startTwitch() {
  const g = globalThis as typeof globalThis & { spTwitch?: boolean };
  if (g.spTwitch) return;
  g.spTwitch = true;
  async function run() {
    try {
      await syncTwitch();
    } catch {
      console.error("Twitch sync unavailable");
    } finally {
      setTimeout(run, 30000).unref();
    }
  }
  setTimeout(run, 5000).unref();
}
