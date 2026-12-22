import { importPhoto } from "@/lib/kick";
import { trusted } from "@/lib/auth";
import { channel, record } from "@/lib/kick";
import { access } from "@/lib/access";
import { database } from "@/lib/db";
import { rows } from "@/lib/network";
import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { randomBytes, createHash } from "node:crypto";
import { z } from "zod";
const rnd = () => randomBytes(40).toString("base64url");
export async function GET(r: Request) {
  const a = await access(),
    env = process.env,
    key = env.KICK_CLIENT_ID,
    secret = env.KICK_CLIENT_SECRET;
  if (a?.role !== "creator" || !key || !secret)
    return new Response(null, { status: 403 });
  const uid = a.user.id,
    url = new URL(r.url),
    redirect_uri = env.BETTER_AUTH_URL + "/api/kick";
  const done = (reason: string) =>
    NextResponse.redirect(
      env.BETTER_AUTH_URL + "/hub?tab=analytics&kick=" + reason,
    );
  try {
    if (!url.search) {
      if (
        !a.profile?.details.channel ||
        !["kick.com", "www.kick.com"].includes(
          new URL(a.profile.details.channel).hostname,
        )
      )
        return done("profile");
      const state = rnd(),
        verifier = rnd();
      await rows(
        sql`delete from oauth_requests where expires<now() or uid=${uid}`,
      );
      await rows(
        sql`insert into oauth_requests values(${state},${uid},${verifier},now()+interval '10 minutes')`,
      );
      const params = new URLSearchParams({
        client_id: key,
        response_type: "code",
        // Kick rewrites the first loopback IP in the authorization URL.
        ...(new URL(redirect_uri).hostname === "127.0.0.1"
          ? { redirect: "127.0.0.1" }
          : {}),
        redirect_uri,
        scope: "channel:read",
        state,
        code_challenge_method: "S256",
        code_challenge: createHash("sha256")
          .update(verifier)
          .digest("base64url"),
      });
      return NextResponse.redirect(
        "https://id.kick.com/oauth/authorize?" + params,
      );
    }
    const [req] = await rows(
      sql`delete from oauth_requests where state=${url.searchParams.get("state")} and uid=${uid} and verifier<>'twitch' and expires>now() returning verifier`,
    );
    const code = url.searchParams.get("code");
    if (!req) return done("expired");
    if (!code) return done("cancelled");
    const token = await fetch("https://id.kick.com/oauth/token", {
      method: "POST",
      body: new URLSearchParams({
        client_id: key,
        client_secret: secret,
        redirect_uri,
        grant_type: "authorization_code",
        code_verifier: String(req.verifier),
        code,
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!token.ok) return done("token");
    const accessToken = z.string().parse((await token.json()).access_token);
    const response = await fetch("https://api.kick.com/public/v1/channels", {
      headers: { Authorization: "Bearer " + accessToken },
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) return done("provider");
    const ch = channel.parse((await response.json()).data[0]);
    await record(uid, ch, true);
    if (!a.profile?.avatar) {
      try {
        const avatar = await importPhoto(ch.broadcaster_user_id);
        if (avatar)
          await rows(
            sql`update profiles set avatar=${avatar} where user_id=${uid} and coalesce(avatar,'')='' and exists(select 1 from connections where uid=${uid} and provider='Kick' and external=${String(ch.broadcaster_user_id)})`,
          );
      } catch {
        /* Optional photo import must not undo channel verification. */
      }
    }
    return done("connected");
  } catch (e) {
    if (e instanceof Error && e.message === "channel")
      return NextResponse.redirect(
        env.BETTER_AUTH_URL + "/hub?tab=analytics&kick=mismatch",
      );
    return done("provider");
  }
}
export async function POST(r: Request) {
  if (!trusted(r)) return new Response(null, { status: 403 });
  const a = await access();
  if (a?.role !== "creator") return new Response(null, { status: 403 });
  const id = a.user.id;
  await database().transaction(async (tx) => {
    await tx.execute(
      sql`select user_id from profiles where user_id=${id} for update`,
    );
    await tx.execute(
      sql`delete from connections where uid=${id} and provider='Kick'`,
    );
    await tx.execute(sql`delete from oauth_requests where uid=${id}`);
    await tx.execute(
      sql`insert into audit_log(user_id,event) values(${id},'kick.disconnect')`,
    );
  });
  return NextResponse.redirect(
    process.env.BETTER_AUTH_URL + "/hub?tab=analytics&result=ok",
    303,
  );
}
