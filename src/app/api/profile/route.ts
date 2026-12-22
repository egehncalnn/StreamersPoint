import { photo } from "@/lib/photos";
import { sql } from "drizzle-orm";
import { eq } from "drizzle-orm";
import { trusted } from "@/lib/auth";
import { access } from "@/lib/access";
import { database } from "@/lib/db";
import { membership, profiles, audit } from "@/lib/schema";
import { profileSchema, mayList } from "@/lib/profile";
const fail = (error: string, status = 400) =>
  Response.json({ error }, { status });
export async function POST(r: Request) {
  if (!trusted(r)) return fail("origin", 403);
  const a = await access();
  if (!a) return fail("auth", 401);
  if (
    !r.headers.get("content-length") ||
    Number(r.headers.get("content-length")) > 4300000
  )
    return fail("size", 413);
  const form = await r.formData().catch(() => null);
  if (!form) return fail("form");
  for (const key of form.keys())
    if (
      /^(viewers?|viewer_count|peak|avgview|averageViewers|followers|metrics|samples|started|broadcasts|streamCount|watchHours|live)$/i.test(
        key,
      )
    )
      return fail("metrics");
  const parsed = profileSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success)
    return fail(String(parsed.error.issues[0].path[0] || "form"));
  const { role, handle, display, country, ...details } = parsed.data;
  if (parsed.data.role === "creator" && parsed.data.platform !== "Kick")
    return fail("platform");
  if (a.role && role !== a.role) return fail("role", 403);
  const userId = a.user.id;
  let avatar, cover;
  try {
    avatar = await photo(form.get("avatar"), 360);
    cover = await photo(form.get("cover"), 1400);
  } catch {
    return fail("size");
  }
  try {
    await database().transaction(async (tx) => {
      await tx
        .insert(membership)
        .values({ userId, role })
        .onConflictDoNothing();
      const [m] = await tx
        .select()
        .from(membership)
        .where(eq(membership.userId, userId))
        .for("update");
      if (m.role !== role) throw Error("role");
      if (role === "creator" && "age" in details && details.age === "adult") {
        const [previous] = await tx
          .select({ details: profiles.details })
          .from(profiles)
          .where(eq(profiles.userId, userId))
          .for("update");
        if (previous?.details.age === "minor") throw Error("age");
      }
      if (role === "brand") {
        const old = (
          await tx.execute(
            sql`select display,handle,country,details from profiles where user_id=${userId} for update`,
          )
        ).rows[0];
        const keys = [
          "website",
          "industry",
          "contact",
          "registration",
          "countries",
        ];
        if (
          old &&
          (old.display !== display ||
            old.handle !== handle ||
            old.country !== country ||
            keys.some(
              (k) =>
                (old.details as Record<string, string>)[k] !==
                (details as Record<string, string>)[k],
            ))
        ) {
          await tx.execute(sql`delete from brand_checks where uid=${userId}`);
          await tx.execute(
            sql`update reviews set decision='Profile updated / Profil değişti',outcome='outdated',decided_at=now() where owner=${userId} and kind='verification' and decision is null`,
          );
        }
      }
      if (
        role === "creator" &&
        a.profile &&
        "channel" in details &&
        details.channel !== a.profile.details.channel
      ) {
        await tx.execute(sql`delete from connections where uid=${userId}`);
        await tx.execute(sql`delete from oauth_requests where uid=${userId}`);
      }
      const fields = {
        handle,
        display,
        country,
        details,
        avatar,
        cover,
        listed: mayList(parsed.data),
        updatedAt: new Date(),
      };
      await tx
        .insert(profiles)
        .values({ userId, ...fields })
        .onConflictDoUpdate({ target: profiles.userId, set: fields });
      await tx.insert(audit).values({ userId, event: "profile." + role });
    });
  } catch (e) {
    if (e instanceof Error && e.message === "age") return fail("age", 403);
    if (e instanceof Error && e.message === "role") return fail("role", 403);
    if ((e as { cause?: { code?: string } }).cause?.code === "23505")
      return fail("handle", 409);
    throw e;
  }
  return Response.json({ ok: true });
}
