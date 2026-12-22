import { sql, type SQL } from "drizzle-orm";
import { z } from "zod";
import type { Row } from "./network";
import type { permissions } from "./staff";
function ensure(condition: unknown): asserts condition {
  if (!condition) throw Error("invalid");
}
export const commands = [
  "ticket",
  "answer",
  "closeTicket",
  "reopen",
  "staffRole",
  "restrict",
  "restoreAccess",
  "logoutAll",
  "hold",
  "release",
  "recheck",
];
export async function operate({
  id,
  admin,
  rights,
  f,
  one,
  tell,
  changed,
}: {
  id: string;
  admin: boolean;
  rights: Awaited<ReturnType<typeof permissions>>;
  f: Record<string, string>;
  one: (q: SQL) => Promise<Row | undefined>;
  tell: (
    to: unknown,
    event: string,
    deal: null,
    kind: string,
  ) => Promise<unknown>;
  changed: Set<string>;
}) {
  const op = f.op,
    note = f.note?.trim() || "";
  const log = async (subject: string, kind = op) =>
    one(
      sql`insert into operations_log(actor,kind,subject,note) values(${id},${kind},${subject},${note})`,
    );
  if (["ticket", "answer", "closeTicket", "reopen"].includes(op)) {
    const staff = admin && rights.kinds.includes("report");
    ensure(!admin || staff);
    let ticket: number;
    if (op === "ticket") {
      ensure(
        !admin &&
          note &&
          ["account", "campaign", "payment", "technical", "other"].includes(
            f.topic,
          ),
      );
      const title = z.string().trim().min(3).max(120).parse(f.title);
      ticket = Number(
        (await one(
          sql`insert into tickets(owner,topic,title) values(${id},${f.topic},${title}) returning id`,
        ))!.id,
      );
    } else {
      ticket = z.coerce.number().int().positive().parse(f.ticket);
      const row = await one(
        sql`select * from tickets where id=${ticket} for update`,
      );
      ensure(
        row && (staff || row.owner === id) && String(row.version) === f.version,
      );
      ensure(op === "reopen" ? row.stage === "closed" : row.stage !== "closed");
      const stage =
        op === "closeTicket"
          ? "closed"
          : staff && op === "answer"
            ? "answered"
            : "open";
      await one(
        sql`update tickets set stage=${stage},version=version+1,updated=now() where id=${ticket}`,
      );
      if (staff) {
        await tell(
          row.owner,
          "#" + ticket + " · " + row.title,
          null,
          "support",
        );
        await log(String(ticket), "support." + op);
      }
    }
    if (op === "answer" || op === "ticket") {
      ensure(note);
      await one(
        sql`insert into ticket_posts(ticket,staff,body) values(${ticket},${staff},${note})`,
      );
    }
    {
      const team = await one(
        sql`select json_agg(uid) ids from staff_permissions where scope in ('super','support','moderator')`,
      );
      for (const uid of (team?.ids || []) as unknown as string[])
        changed.add(uid);
    }
    return;
  }
  ensure(admin && note.length >= 4 && f.confirm === "on");
  if (op === "hold" || op === "release") {
    ensure(rights.moderate);
    const cid = z.uuid().parse(f.campaign);
    const item = await one(
      sql`update campaigns set held=${op === "hold"} where id=${cid} and held=${op === "release"} and state in ('active','published','recruiting') returning title,brand`,
    );
    ensure(item);
    await log(cid);
    await tell(item.brand, item.title + " · " + note, null, op);
    return;
  }
  const uid = z.string().min(1).parse(f.target);
  ensure(uid !== id);
  const user = await one(
    sql`select u.email_verified,u.two_factor_enabled,m.role,s.scope,exists(select 1 from profiles where user_id=u.id) profile from users u left join memberships m on m.user_id=u.id left join staff_permissions s on s.uid=u.id where u.id=${uid} for update of u`,
  );
  ensure(user);
  if (op === "staffRole") {
    ensure(
      rights.superuser &&
        !user.profile &&
        (!user.role || user.role === "admin") &&
        f.previous === String(user.scope || "none"),
    );
    const scope = z
      .enum([
        "super",
        "support",
        "moderator",
        "finance",
        "verification",
        "none",
      ])
      .parse(f.scope);
    ensure(scope !== f.previous);
    if (scope === "none") {
      ensure(user.role === "admin");
      await one(sql`delete from staff_permissions where uid=${uid}`);
      await one(
        sql`delete from memberships where user_id=${uid} and role='admin'`,
      );
    } else {
      ensure(user.email_verified && user.two_factor_enabled);
      if (!user.role)
        await one(
          sql`insert into memberships(user_id,role) values(${uid},'admin')`,
        );
      await one(
        sql`insert into staff_permissions(uid,scope) values(${uid},${scope}) on conflict(uid) do update set scope=excluded.scope`,
      );
    }
    await one(sql`delete from sessions where user_id=${uid}`);
    changed.add(uid);
    await log(uid, "staff." + f.previous + "." + scope);
    return;
  }
  ensure(user.role && user.role !== "admin");
  if (op === "recheck") {
    ensure(
      rights.kinds.includes("verification") &&
        user.role === "brand" &&
        (await one(
          sql`delete from brand_checks where uid=${uid} returning uid`,
        )),
    );
    await one(
      sql`update reviews set outcome='outdated',decision=${note},decided_at=now() where id=(select max(id) from reviews where owner=${uid} and kind='verification' and outcome='approved')`,
    );
  } else if (op === "logoutAll") {
    ensure(rights.superuser);
    await one(sql`delete from sessions where user_id=${uid}`);
  } else {
    ensure(rights.moderate && ["brand", "creator"].includes(String(user.role)));
    if (op === "restrict")
      await one(
        sql`insert into market_limits(uid,reason) values(${uid},${note})`,
      );
    else
      ensure(
        op === "restoreAccess" &&
          (await one(
            sql`delete from market_limits where uid=${uid} returning uid`,
          )),
      );
  }
  await log(uid);
  await tell(uid, note, null, op);
}
