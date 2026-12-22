import { participant, privateBeta } from "./pilot";
import { eq } from "drizzle-orm";
import { database } from "./db";
import { membership, profiles } from "./schema";
import { current } from "./auth";
import { redirect } from "next/navigation";
export async function ownAccount() {
  const s = await current();
  if (!s?.user.emailVerified) return null;
  const [record] = await database()
    .select({ role: membership.role, profile: profiles })
    .from(membership)
    .leftJoin(profiles, eq(membership.userId, profiles.userId))
    .where(eq(membership.userId, s.user.id));
  return {
    sessionId: s.session.id,
    sessionStart: s.session.createdAt.getTime(),
    user: s.user,
    role: record?.role,
    profile: record?.profile,
  };
}
export async function access() {
  const a = await ownAccount();
  return a && participant(a.user.email) ? a : null;
}
export async function visitor() {
  const a = await access();
  if (privateBeta() && !a) redirect("/access?mode=pilot");
  return a;
}
export async function required() {
  const a = await access();
  if (!a) redirect("/access");
  return a;
}
