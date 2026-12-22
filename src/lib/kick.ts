import { heartbeat } from "./collector";
import { z } from "zod";
import { sql } from "drizzle-orm";
import { database } from "./db";
import { rows } from "./network";
import { inspect, parseSignal } from "./signals";
export const channel = z.object({
  slug: z.string().min(1),
  broadcaster_user_id: z.number().int().positive(),
  stream: z
    .object({
      is_live: z.boolean(),
      viewer_count: z.number().int().nonnegative().nullish(),
      start_time: z.string().nullish(),
    })
    .nullish(),
  category: z.object({ name: z.string() }).nullish(),
});
type Channel = z.infer<typeof channel>;
type Connection = { uid: string; external: string; slug: string };
export function ownChannel(
  url: string,
  slug: string,
  provider: "Kick" | "Twitch" = "Kick",
) {
  const u = URL.parse(url);
  return (
    !!u &&
    (provider === "Kick"
      ? ["kick.com", "www.kick.com"]
      : ["twitch.tv", "www.twitch.tv"]
    ).includes(u.hostname) &&
    u.pathname.replace(/\/$/, "").toLowerCase() === "/" + slug.toLowerCase()
  );
}
export async function record(
  uid: string,
  ch: Omit<Channel, "broadcaster_user_id"> & {
    broadcaster_user_id: number | string;
  },
  verify = false,
  provider: "Kick" | "Twitch" = "Kick",
) {
  const ext = String(ch.broadcaster_user_id);
  const live = ch.stream?.is_live === true;
  const viewers = live ? (ch.stream?.viewer_count ?? null) : null;
  const raw = live ? ch.stream?.start_time : null;
  const start =
    raw && Number.isFinite(Date.parse(raw))
      ? new Date(raw).toISOString()
      : null;
  await database().transaction(async (tx) => {
    const p = (
      await tx.execute(
        sql`select details->>'channel' url from profiles where user_id=${uid} for update`,
      )
    ).rows[0];
    if (!p || !ownChannel(String(p.url), ch.slug, provider))
      throw Error("channel");
    if (verify) {
      const [old] = (
        await tx.execute(
          sql`select external from connections where uid=${uid} and provider=${provider}`,
        )
      ).rows;
      if (old && old.external !== ext) throw Error("channel");
      await tx.execute(
        sql`insert into connections(uid,provider,external,slug) values(${uid},${provider},${ext},${ch.slug}) on conflict(uid,provider) do update set slug=excluded.slug`,
      );
    }
    const updated = await tx.execute(
      sql`update connections set updated=now(),last_error=null,sync_after=case when ${verify}::boolean or sync_after<=now() then now()+interval '5 minutes' else sync_after end where uid=${uid} and provider=${provider} and external=${ext} returning uid`,
    );
    if (!updated.rows.length) throw Error("channel");
    const inserted = await tx.execute(
      sql`insert into metrics(uid,provider,external,slug,viewers,live,category,started) select ${uid},${provider},${ext},${ch.slug},${viewers}::integer,${live}::boolean,${live ? (ch.category?.name ?? null) : null},${start} where not exists(select 1 from metrics where uid=${uid} and provider=${provider} and external=${ext} and measured>now()-interval '4 minutes') returning id`,
    );
    if (viewers === null || !inserted.rows.length) return;
    if (!start) return;
    const values = (
      await tx.execute(
        sql`select viewers,measured from metrics where uid=${uid} and provider=${provider} and external=${ext} and started=${start} and live and viewers is not null order by measured desc limit 32`,
      )
    ).rows;
    const points = values.reverse().map((v) => ({
      time: new Date(String(v.measured)).getTime(),
      count: Number(v.viewers),
    }));
    const signal = inspect(points);
    if (!signal) return;
    const snapshot = {
      v: 1,
      provider,
      channel: ch.slug,
      started: start,
      observed: new Date(points.at(-1)!.time).toISOString(),
      ...signal,
    };
    const previous = (
      await tx.execute(
        sql`select id,body,decision,created>now()-interval '30 days' as recent from reviews where owner=${uid} and kind='signal' order by id desc limit 1 for update`,
      )
    ).rows[0];
    const existing = previous && parseSignal(String(previous.body));
    if (
      existing &&
      existing.provider === provider &&
      existing.channel === ch.slug &&
      existing.started === start
    ) {
      if (
        !previous.decision &&
        !existing.appeal &&
        existing.pattern !== signal.pattern
      )
        await tx.execute(
          sql`update reviews set body=${JSON.stringify({ ...existing, ...snapshot, elevated: existing.elevated || signal.pattern === "surge" || signal.pattern === "cycles" || signal.pattern === "plateau" })} where id=${previous.id} and decision is null`,
        );
      return;
    }
    const repeat = !!(
      previous?.recent &&
      existing?.provider === provider &&
      existing.channel === ch.slug
    );
    const body = JSON.stringify({
      ...snapshot,
      repeat,
      elevated:
        repeat ||
        signal.pattern === "surge" ||
        signal.pattern === "cycles" ||
        signal.pattern === "plateau",
    });
    await tx.execute(
      sql`insert into reviews(owner,kind,body) values(${uid},'signal',${body})`,
    );
  });
}
let appToken = "",
  until = 0,
  blockedUntil = 0;
class Retry extends Error {
  constructor(public seconds: number) {
    super("provider");
  }
}
async function request(fetcher: typeof fetch, url: string, init: RequestInit) {
  const res = await fetcher(url, {
    ...init,
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(12000),
  });
  if (res.status === 401) until = 0;
  if (!res.ok)
    throw new Retry(
      res.status === 429
        ? Math.max(600, Number(res.headers.get("retry-after")) || 0)
        : 300,
    );
  return res.json();
}
let inflight: Promise<void> | undefined;
async function authorizeApp(fetcher: typeof fetch) {
  const env = process.env;
  if (!env.KICK_CLIENT_ID || !env.KICK_CLIENT_SECRET) throw Error("config");
  if (inflight) return inflight;
  const go = async () => {
    if (until <= Date.now()) {
      const token = await request(fetcher, "https://id.kick.com/oauth/token", {
        method: "POST",
        body: new URLSearchParams({
          client_id: env.KICK_CLIENT_ID!,
          client_secret: env.KICK_CLIENT_SECRET!,
          grant_type: "client_credentials",
        }),
      });
      appToken = z.string().min(1).parse(token.access_token);
      until =
        Date.now() + Math.max(0, Number(token.expires_in || 300) - 60) * 1000;
    }
  };
  inflight = go().finally(() => {
    inflight = undefined;
  });
  return inflight;
}
export async function lookup(slug: string, fetcher: typeof fetch = fetch) {
  if (!/^[a-z0-9_-]{1,60}$/.test(slug)) throw Error("slug");
  await authorizeApp(fetcher);
  const raw = await request(
    fetcher,
    "https://api.kick.com/public/v1/channels?slug=" + encodeURIComponent(slug),
    { headers: { Authorization: "Bearer " + appToken } },
  );
  const list = z.array(channel).parse(raw.data);
  const ch = list.find((v) => v.slug.toLowerCase() === slug);
  if (!ch) return null;
  return {
    slug: ch.slug,
    live: ch.stream?.is_live ?? false,
    viewers: ch.stream?.is_live ? (ch.stream.viewer_count ?? null) : null,
    checked: Date.now(),
  };
}
async function batch(fetcher: typeof fetch, claimed: (size: number) => void) {
  const env = process.env;
  if (
    Date.now() < blockedUntil ||
    !env.KICK_CLIENT_ID ||
    !env.KICK_CLIENT_SECRET
  )
    return 0;
  const due = await rows<Connection>(
    sql`with due as (select uid from connections where provider='Kick' and sync_after<=now() order by sync_after limit 50 for update skip locked) update connections c set sync_after=greatest(c.sync_after,now()-interval '10 seconds')+interval '5 minutes' from due where c.uid=due.uid and c.provider='Kick' returning c.uid,c.slug,c.external`,
  );
  claimed(due.length);
  if (!due.length) return 0;
  const fail = (c: Connection, seconds: number, kind: string) =>
    rows(
      sql`update connections set last_error=${kind},sync_after=now()+${seconds}*interval '1 second' where uid=${c.uid} and external=${c.external} and provider='Kick'`,
    );
  let list: Channel[];
  try {
    await authorizeApp(fetcher);
    const query = new URLSearchParams();
    for (const c of due) query.append("broadcaster_user_id", c.external);
    const data = await request(
      fetcher,
      "https://api.kick.com/public/v1/channels?" + query,
      { headers: { Authorization: "Bearer " + appToken } },
    );
    list = z
      .array(z.unknown())
      .parse(data.data)
      .flatMap((v) => {
        const result = channel.safeParse(v);
        return result.success ? [result.data] : [];
      });
  } catch (e) {
    if (e instanceof Retry) blockedUntil = Date.now() + e.seconds * 1000;
    await (await import("./event-log")).recordEvent("kick");
    for (const c of due)
      await fail(c, e instanceof Retry ? e.seconds : 300, "provider");
    return 0;
  }
  let saved = 0;
  for (const c of due) {
    const candidates = list.filter(
      (x) =>
        String(x.broadcaster_user_id) === c.external &&
        x.slug.toLowerCase() === c.slug.toLowerCase(),
    );
    const ch = candidates.length === 1 ? candidates[0] : undefined;
    if (!ch) {
      await fail(c, 900, "channel");
      continue;
    }
    try {
      await record(c.uid, ch);
      saved++;
    } catch {
      await fail(c, 300, "sync");
    }
  }
  return saved;
}
export async function sync(fetcher: typeof fetch = fetch) {
  let total = 0;
  for (let i = 0; i < 10; i++) {
    let size = 0;
    total += await batch(fetcher, (n) => {
      size = n;
    });
    if (size < 50 || Date.now() < blockedUntil) break;
  }
  return total;
}
export function start() {
  const g = globalThis as typeof globalThis & { spKickStarted?: boolean };
  if (g.spKickStarted) return;
  g.spKickStarted = true;
  async function run() {
    try {
      const saved = await sync();
      await heartbeat(saved);
    } catch {
      await (await import("./event-log")).recordEvent("kick-sync");
      console.error("Kick sync unavailable");
    } finally {
      setTimeout(run, 10000).unref();
    }
  }
  setTimeout(run, 5000).unref();
}

export async function importPhoto(id: number) {
  await authorizeApp(fetch);
  return (await import("./kick-photo")).kickPhoto(id, appToken);
}
