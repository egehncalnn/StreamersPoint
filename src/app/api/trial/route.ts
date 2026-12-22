import { sql } from "drizzle-orm";
import { z } from "zod";
import { access } from "@/lib/access";
import { trusted } from "@/lib/auth";
import { addresses } from "@/lib/pilot";
import { rows } from "@/lib/network";
import { allowedTasks } from "@/lib/trial";
const input = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("remove"), task: z.string() }),
  z.strictObject({
    action: z.literal("save"),
    task: z.string(),
    result: z.enum(["alone", "assisted", "stuck"]),
    reason: z.enum([
      "none",
      "navigation",
      "unclear",
      "connection",
      "data",
      "other",
    ]),
  }),
]);
export async function POST(req: Request) {
  const fail = (status: number) => new Response(null, { status });
  if (!trusted(req)) return fail(403);
  const a = await access();
  if (
    !a ||
    !(a.role === "creator" || a.role === "brand") ||
    !addresses().includes(a.user.email.toLowerCase())
  )
    return fail(403);
  if (
    req.headers.get("content-type")?.split(";")[0] !== "application/json" ||
    !(
      Number(req.headers.get("content-length")) <= 512 &&
      Number(req.headers.get("content-length")) > 0
    )
  )
    return fail(400);
  const v = input.safeParse(await req.json().catch(() => null)).data;
  if (!v || !allowedTasks(a.role).some((x) => x[0] === v.task))
    return fail(400);
  if (v.action === "remove")
    await rows(
      sql`delete from pilot_responses where uid=${a.user.id} and task=${v.task}`,
    );
  else {
    if ((v.result === "alone") !== (v.reason === "none")) return fail(400);
    await rows(
      sql`insert into pilot_responses(uid,task,result,reason) values(${a.user.id},${v.task},${v.result},${v.reason}) on conflict(uid,task) do update set result=excluded.result,reason=excluded.reason,updated=now()`,
    );
  }
  return Response.json({ ok: true });
}
