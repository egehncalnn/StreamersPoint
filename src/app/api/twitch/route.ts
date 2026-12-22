import { twitchCallback } from "@/lib/twitch-callback";
import { access } from "@/lib/access";
import { trusted } from "@/lib/auth";
import { authorize } from "@/lib/twitch";
import { rows } from "@/lib/network";
import { database } from "@/lib/db";
import { sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
const done = (q: string) =>
  NextResponse.redirect(
    process.env.BETTER_AUTH_URL + "/hub?tab=analytics&" + q,
    303,
  );
export async function GET() {
  return new Response(null, { status: 404 });
}
async function archivedTwitchLogin(r: Request) {
  // Local OAuth uses localhost. Return to the configured origin for the session cookie.
  const callback = new URL(twitchCallback());
  if (
    callback.hostname === "localhost" &&
    r.headers.get("host") === callback.host &&
    process.env.BETTER_AUTH_URL?.startsWith("http://127.0.0.1:")
  ) {
    const target = new URL("/api/twitch", process.env.BETTER_AUTH_URL);
    const query = new URL(r.url).searchParams;
    for (const key of ["state", "code", "error"])
      if (query.has(key)) target.searchParams.set(key, query.get(key)!);
    return NextResponse.redirect(target, 303);
  }
  const a = await access(),
    client_id = process.env.TWITCH_CLIENT_ID;
  if (a?.role !== "creator" || !client_id || !process.env.TWITCH_CLIENT_SECRET)
    return new Response(null, { status: 403 });
  const uid = a.user.id,
    url = new URL(r.url),
    redirect_uri = twitchCallback();
  try {
    if (!url.search) {
      if (
        !["twitch.tv", "www.twitch.tv"].includes(
          URL.parse(a.profile?.details.channel || "")?.hostname || "",
        )
      )
        return done("twitch=mismatch");
      const state = "tw" + randomBytes(32).toString("hex");
      await rows(
        sql`delete from oauth_requests where expires<now() or (uid=${uid} and verifier='twitch')`,
      );
      await rows(
        sql`insert into oauth_requests values(${state},${uid},'twitch',now()+interval '10 minutes')`,
      );
      return NextResponse.redirect(
        "https://id.twitch.tv/oauth2/authorize?" +
          new URLSearchParams({
            client_id,
            redirect_uri,
            response_type: "code",
            scope: "",
            state,
            force_verify: "true",
          }),
      );
    }
    const [req] = await rows(
      sql`delete from oauth_requests where uid=${uid} and state=${url.searchParams.get("state")} and verifier='twitch' and expires>now() returning uid`,
    );
    const code = url.searchParams.get("code");
    if (!req || !code) return done("result=invalid");
    await authorize(uid, code, redirect_uri);
    return done("result=ok");
  } catch (e) {
    return done(
      e instanceof Error && e.message === "channel"
        ? "twitch=mismatch"
        : "result=invalid",
    );
  }
}
export async function POST(r: Request) {
  if (!trusted(r)) return new Response(null, { status: 403 });
  const a = await access();
  if (a?.role !== "creator") return new Response(null, { status: 403 });
  const uid = a.user.id;
  await database().transaction(async (tx) => {
    await tx.execute(
      sql`select user_id from profiles where user_id=${uid} for update`,
    );
    await tx.execute(
      sql`delete from connections where uid=${uid} and provider='Twitch'`,
    );
    await tx.execute(
      sql`delete from oauth_requests where uid=${uid} and verifier='twitch'`,
    );
    await tx.execute(
      sql`insert into audit_log(user_id,event) values(${uid},'twitch.disconnect')`,
    );
  });
  return done("result=ok");
}
