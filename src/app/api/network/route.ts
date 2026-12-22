import {
  actions,
  financial,
  limited,
  restriction,
  strictMode,
} from "@/lib/shield";
import { lockKick } from "@/lib/kick-owner";
import { ownLanding } from "@/lib/launch";
import { commands, operate } from "@/lib/operations";
import { settle, operations } from "@/lib/settlement";
import type { Row } from "@/lib/network";
import { signal } from "@/lib/pulse";
import { allowed, pick, validate, cost, validUrl } from "@/lib/launch";
import { parseSignal } from "@/lib/signals";
import { permissions } from "@/lib/staff";
import { alertRecipient } from "@/lib/alerts";
import { photo } from "@/lib/photos";
import { access } from "@/lib/access";
import { trusted } from "@/lib/auth";
import { database } from "@/lib/db";
import {
  brief,
  cents,
  match,
  publicCreator,
  opportunity,
  stats,
} from "@/lib/network";
import { sql, type SQL } from "drizzle-orm";
import { z } from "zod";
import { NextResponse } from "next/server";
function check(v: unknown): asserts v {
  if (!v) throw new Error("invalid");
}
export async function POST(r: Request) {
  if (!trusted(r)) return new Response(null, { status: 403 });
  const a = await access();
  if (!a?.role || (a.role === "admin" && !a.user.twoFactorEnabled))
    return new Response(null, { status: 403 });
  if (
    !Number(r.headers.get("content-length")) ||
    Number(r.headers.get("content-length")) > 2220000
  )
    return new Response(null, { status: 413 });
  const id = a.user.id,
    role = a.role,
    admin = role === "admin",
    brand = role === "brand",
    creator = role === "creator";
  const rights = await permissions(id, admin);
  const changed = new Set<string>([id]);
  const recipients = new Set<string>();
  const data = await r.formData().catch(() => null);
  if (!data) return new Response(null, { status: 400 });
  const file = data.get("image");
  data.delete("image");
  const f = Object.fromEntries(data) as Record<string, string>;
  const op = f.op,
    back = /^\/(hub|marketplace|creator\/[\w]+)(\?[\w=&%-]+)?$/.test(f.back)
      ? f.back
      : "/hub";
  const strict = strictMode();
  const sensitive = financial.has(op) || op === "staffRole";
  if (sensitive) {
    const retry = actions.take("sensitive:" + id, 10, 12);
    if (retry) return limited(retry);
    const reason = restriction(
      op,
      !!a.user.twoFactorEnabled,
      a.sessionStart,
      strict,
      strict
        ? process.env.SP_FINANCE_FREEZE !== "0"
        : process.env.SP_FINANCE_FREEZE === "1",
    );
    if (reason) {
      if (r.headers.get("accept") === "application/json")
        return Response.json({ ok: false, reason }, { status: 403 });
      return NextResponse.redirect(
        new URL("/security?guard=" + reason, process.env.BETTER_AUTH_URL),
        303,
      );
    }
  }
  const result = (ok: boolean) => {
    if (r.headers.get("accept") === "application/json")
      return Response.json({ ok }, { status: ok ? 200 : 409 });
    const u = new URL(back, process.env.BETTER_AUTH_URL);
    u.searchParams.set("result", ok ? "ok" : "invalid");
    return NextResponse.redirect(u, 303);
  };
  try {
    check(
      Object.values(f).every((x) => typeof x === "string" && x.length <= 2500),
    );
    const text = (key: string) =>
      z.string().trim().min(1).max(2500).parse(f[key]);
    const uuid = (key: string) => z.uuid().parse(f[key]);
    await database().transaction(async (tx) => {
      const one = async (q: SQL) => (await tx.execute(q)).rows[0];
      const tell = async (
        to: unknown,
        event: string,
        deal: string | null = null,
        kind: string = op,
        message: number | null = null,
      ) => {
        const mute =
          kind === "message"
            ? sql`mute_messages`
            : [
                  "offer",
                  "counter",
                  "apply",
                  "direct",
                  "decline",
                  "changes",
                ].includes(kind)
              ? sql`mute_offers`
              : [
                    "published",
                    "draft",
                    "recruiting",
                    "active",
                    "completed",
                    "cancelled",
                  ].includes(kind)
                ? sql`mute_campaigns`
                : sql`false`;
        const notice = await one(
          sql`insert into notices(recipient,event,deal,kind,message_id) select ${to},${event},${deal},${kind},${message} where not exists(select 1 from preferences where uid=${to} and ((not alerts and not mail) or ${mute})) returning id`,
        );
        if (notice) recipients.add(String(to));
        return notice;
      };
      await one(sql`select id from users where id=${id} for update`);
      if (strict && sensitive) {
        check(
          await one(
            sql`select 1 from sessions s join users u on u.id=s.user_id join two_factor t on t.user_id=u.id where s.id=${a.sessionId} and u.id=${id} and u.email_verified and u.two_factor_enabled and t.verified and s.expires_at>now() and s.created_at>now()-interval '15 minutes' for share`,
          ),
        );
      }
      if (admin) {
        const fresh = await one(
          sql`select s.scope from staff_permissions s join users u on u.id=s.uid where s.uid=${id} and u.two_factor_enabled and u.email_verified for share`,
        );
        check(fresh && fresh.scope === rights.scope);
      }
      if (op !== "seen" && op !== "read") {
        check(
          !(await one(
            sql`select 1 from audit_log where user_id=${id} and created_at>now()-interval '1 minute' offset 30`,
          )),
        );
        await one(
          sql`insert into audit_log(user_id,event) values(${id},${"network." + text("op") + "." + (f.deal || f.campaign || f.review || "")})`,
        );
      }
      if (op === "group" || op === "ungroup") {
        check(brand);
        const label = z
          .string()
          .trim()
          .min(1)
          .max(42)
          .regex(/^[\p{L}\p{M}\p{N} ._-]+$/u)
          .parse(f.label);
        const favorite = await one(
          sql`select l.target from links l join profiles p on p.user_id=l.target left join preferences pref on pref.uid=p.user_id where l.actor=${id} and l.kind='favorite' and p.handle=${text("handle")} and ${publicCreator} and not exists (select 1 from links b where b.kind='block' and ((b.actor=l.target and b.target=l.actor) or (b.actor=l.actor and b.target=l.target))) for update of l`,
        );
        check(favorite);
        if (op === "group") {
          check(
            !(await one(
              sql`select 1 from favorite_groups where actor=${id} and target=${favorite.target} offset 19`,
            )),
          );
          await one(
            sql`insert into favorite_groups(actor,target,label) values(${id},${favorite.target},${label}) on conflict do nothing`,
          );
        } else
          await one(
            sql`delete from favorite_groups where actor=${id} and target=${favorite.target} and label=${label}`,
          );
        return;
      }
      if (commands.includes(op))
        return operate({
          id,
          admin,
          rights,
          f,
          one: async (q) => (await one(q)) as Row | undefined,
          tell,
          changed,
        });
      if (["create", "apply", "direct"].includes(op))
        check(!(await one(sql`select uid from market_limits where uid=${id}`)));
      if (op === "preferences") {
        await one(
          sql`insert into preferences(uid,mail,alerts,rankings,metrics,paused) values(${id},${!!f.mail},${!!f.alerts},${!!f.rankings},${!!f.metrics},${!!f.paused}) on conflict(uid) do update set mail=excluded.mail,alerts=excluded.alerts,rankings=excluded.rankings,metrics=excluded.metrics,paused=excluded.paused`,
        );
        await one(
          sql`update preferences set mute_messages=${!!f.mute_messages},mute_offers=${!!f.mute_offers},mute_campaigns=${!!f.mute_campaigns},portfolio=${creator && !!f.portfolio},exact_match=${creator && !!f.exact_match} where uid=${id}`,
        );
        return;
      }
      if (op === "read") {
        await one(
          sql`update notices set seen=now() where recipient=${id} and seen is null ${f.notice ? sql`and id=${z.coerce.number().int().positive().parse(f.notice)}` : sql``}`,
        );
        return;
      }
      if (op === "verifyBrand") {
        check(brand && f.confirm === "on" && validUrl(text("evidence")));
        const p = await one(
          sql`select display,country,details from profiles where user_id=${id} for update`,
        );
        const details = p?.details as Record<string, string>;
        check(
          p &&
            details.website &&
            details.industry &&
            details.contact &&
            validUrl(details.website),
        );
        check(!(await one(sql`select uid from brand_checks where uid=${id}`)));
        const evidence = {
          display: p.display,
          country: p.country,
          website: details.website,
          industry: details.industry,
          registration: details.registration || "",
          contact: details.contact,
          email: a.user.email,
          link: text("evidence"),
        };
        await one(
          sql`insert into reviews(owner,kind,body,evidence) values(${id},'verification',${text("note")},${JSON.stringify(evidence)}::jsonb)`,
        );
        return;
      }
      if (op === "review") {
        check(!brand);
        await one(
          sql`insert into reviews(owner,kind,body) values(${id},'verification',${text("note")})`,
        );
        return;
      }
      if (op === "explain" || op === "appeal") {
        check(creator);
        const item = await one(
          sql`select body,decision from reviews where id=${Number(f.review)} and kind='signal' and owner=${id} for update`,
        );
        check(item);
        const signal = parseSignal(String(item.body));
        check(signal && !signal.appeal);
        if (op === "appeal") {
          check(item.decision);
          signal.initialDecision = String(item.decision);
          signal.appeal = text("note");
        } else {
          check(!item.decision && !signal.explanation);
          signal.explanation = text("note");
        }
        await one(
          sql`update reviews set decision=null,decided_at=null,body=${JSON.stringify(signal)} where id=${Number(f.review)} and owner=${id}`,
        );
        return;
      }
      if (op === "resolve") {
        check(admin);
        await one(
          sql`select user_id from profiles where user_id=(select owner from reviews where id=${Number(f.review)}) for update`,
        );
        const row = await one(
          sql`update reviews set decision=${text("note")},decided_at=now(),outcome=case when evidence is not null then ${f.approve ? "approved" : "changes"} end where id=${Number(f.review)} and decision is null returning owner,kind,evidence`,
        );
        check(
          row &&
            row.kind !== "dispute" &&
            rights.kinds.includes(String(row.kind)),
        );
        if (f.approve && row.kind === "verification") {
          check(
            row.evidence &&
              (await one(
                sql`select p.user_id from profiles p join users u on u.id=p.user_id join reviews r on r.owner=p.user_id where r.id=${Number(f.review)} and u.email_verified and u.email=r.evidence->>'email' and p.display=r.evidence->>'display' and p.country=r.evidence->>'country' and p.details->>'website'=r.evidence->>'website' and p.details->>'contact'=r.evidence->>'contact' and coalesce(p.details->>'registration','')=r.evidence->>'registration' and p.details->>'industry'=r.evidence->>'industry'`,
              )) &&
              f.authority === "on" &&
              f.identity === "on" &&
              f.approve === "on",
          );
          check(
            await one(
              sql`select user_id from memberships where user_id=${row.owner} and role='brand'`,
            ),
          );
          await one(
            sql`insert into brand_checks(uid) values(${row.owner}) on conflict(uid) do update set reviewed=now()`,
          );
        }
        await one(
          sql`insert into operations_log(actor,kind,subject,note) values(${id},${"review." + row.kind + (f.approve ? ".approve" : ".resolve")},${f.review},${text("note")})`,
        );
        await tell(row.owner, "Review · " + text("note"));
        return;
      }
      if (op === "commission") {
        check(rights.finance);
        await one(
          sql`insert into operations_log(actor,kind,subject,note) values(${id},'commission','bps',${f.rate})`,
        );
        await one(
          sql`update settings set commission=${z.coerce.number().int().min(0).max(10000).parse(f.rate)} where id=1`,
        );
        return;
      }
      if (op === "saveDraft" || op === "create") {
        check(brand);
        const v = pick(f);
        check(v.platform === "Kick");
        const draft = f.draftId ? uuid("draftId") : null;
        const campaign = f.campaign ? uuid("campaign") : null;
        const revision = z.coerce
          .number()
          .int()
          .min(0)
          .parse(f.revision || "0");
        check(!campaign || campaign === draft);
        if (campaign)
          check(
            await one(
              sql`select id from campaigns where id=${campaign} and brand=${id} and revision=${Number(f.version)} and state='draft' for update`,
            ),
          );
        if (op === "saveDraft") {
          check(draft && v.title && v.title.length <= 140);
          if (!campaign)
            check(
              !(await one(sql`select id from campaigns where id=${draft}`)),
            );
          if (revision === 0)
            await one(
              sql`insert into campaign_drafts(id,brand,data) values(${draft},${id},${JSON.stringify(v)}::jsonb)`,
            );
          else
            check(
              await one(
                sql`update campaign_drafts set data=${JSON.stringify(v)}::jsonb,revision=revision+1,modified=now() where id=${draft} and brand=${id} and revision=${revision} returning id`,
              ),
            );
          return;
        }
        check(!Object.keys(validate(v, false)).length);
        if (draft && revision > 0)
          check(
            await one(
              sql`delete from campaign_drafts where id=${draft} and brand=${id} and revision=${revision} returning id`,
            ),
          );
        if (draft && !revision)
          check(
            !(await one(sql`select id from campaign_drafts where id=${draft}`)),
          );
        if (v.landing) {
          const profile = await one(
            sql`select details->>'website' site from profiles where user_id=${id}`,
          );
          check(ownLanding(v.landing, String(profile?.site)));
        }
        const b = JSON.stringify(brief.parse(v)),
          total = cost(v.total),
          fee = cost(v.fee);
        if (campaign)
          check(
            await one(
              sql`update campaigns set title=${v.title},brief=${b}::jsonb,total=${total},fee=${fee},slots=${v.slots},deadline=${v.deadline},starts=${v.starts},ends=${v.ends},state='review',feedback=null,revision=revision+1 where brand=${id} and id=${campaign} and state='draft' and revision=${Number(f.version)} returning id`,
            ),
          );
        else
          await one(
            sql`insert into campaigns(id,brand,title,brief,total,fee,slots,deadline,starts,ends,state) values(coalesce(${draft}::uuid,gen_random_uuid()),${id},${v.title},${b}::jsonb,${total},${fee},${v.slots},${v.deadline},${v.starts},${v.ends},'review')`,
          );
        return;
      }
      if (op === "discardDraft") {
        check(
          brand &&
            (await one(
              sql`delete from campaign_drafts where id=${uuid("draftId")} and brand=${id} and revision=${Number(f.revision)} returning id`,
            )),
        );
        return;
      }
      if (
        [
          "invite",
          "favorite",
          "remove",
          "authorize",
          "revoke",
          "unblock",
        ].includes(op)
      ) {
        const p = await one(
          sql`select p.user_id uid,m.role from profiles p join memberships m on m.user_id=p.user_id left join preferences pref on p.user_id=pref.uid where p.handle=${text("handle")} and (${publicCreator} or ${["authorize", "revoke", "unblock", "remove"].includes(op)})`,
        );
        check(p && p.uid !== id);
        if (op === "favorite" || op === "invite") {
          check(
            !(await one(
              sql`select 1 from links where kind='block' and ((actor=${id} and target=${p.uid}) or (target=${id} and actor=${p.uid}))`,
            )),
          );
          check(
            p.role === "creator" &&
              (op === "invite" ? role === "agency" : brand),
          );
          await one(
            sql`insert into links values(${id},${p.uid},${op}) on conflict do nothing`,
          );
          if (op === "invite") await tell(p.uid, "Agency invitation");
        } else if (op === "authorize") {
          check(
            creator &&
              a.profile?.details.age === "adult" &&
              (await one(
                sql`select 1 from links where actor=${p.uid} and target=${id} and kind='invite'`,
              )),
          );
          await one(
            sql`insert into links values(${id},${p.uid},'authorized') on conflict do nothing`,
          );
        } else {
          await one(
            sql`delete from links where actor=${id} and target=${p.uid} and kind=${op === "unblock" ? "block" : op === "remove" ? "favorite" : "authorized"}`,
          );
          if (op === "revoke")
            await one(
              sql`delete from links where actor=${p.uid} and target=${id} and kind='invite'`,
            );
        }
        return;
      }
      if (
        [
          "publish",
          "reject",

          "cancel",
          "finish",
          "resume",
          "apply",
          "direct",
        ].includes(op)
      ) {
        const cid = uuid("campaign");
        const c = await one(
          sql`select *,(${opportunity}) as open from campaigns c where id=${cid} for update`,
        );
        check(c);
        if (op === "apply" || op === "direct") {
          check(c.open && (op === "apply" ? creator : brand && c.brand === id));
          const p = await one(
            sql`select p.*,s.avgview from profiles p left join preferences pref on pref.uid=p.user_id left join (${stats}) s on s.uid=p.user_id where p.details->>'channel' ~* '^https://(www[.])?kick[.]com/' and ${op === "apply" ? sql`p.user_id=${id}` : sql`p.handle=${text("handle")} and ${publicCreator}`} and p.details->>'age'='adult' and not coalesce(pref.paused,false)`,
          );
          check(
            p &&
              !(await one(
                sql`select uid from market_limits where uid=${p.user_id}`,
              )) &&
              match(
                brief.parse(c.brief),
                p.details as Record<string, string>,
                String(p.country),
                p.avgview == null ? null : Number(p.avgview),
              ).eligible,
          );
          check(
            !(await one(
              sql`select 1 from links where kind='block' and ((actor=${p.user_id} and target=${c.brand}) or (actor=${c.brand} and target=${p.user_id}))`,
            )),
          );
          check(await one(lockKick(p.user_id)));
          const direct = op === "direct",
            other = direct ? p.user_id : c.brand;
          const app = await one(
            sql`insert into applications(campaign,creator,note,turn,state) values(${cid},${p.user_id},${text("note")},${other},${direct ? "offered" : "applied"}) returning id`,
          );
          if (direct)
            await one(
              sql`insert into revisions(deal,author,amount,terms,rate) values(${app.id},${id},${c.fee},${text("note")},(select commission from settings where id=1))`,
            );
          await tell(other, String(c.title) + " · " + op, String(app.id));
          return;
        }
        let next = "";
        if (op === "publish" || op === "reject") {
          check(rights.moderate && c.state === "review");
          if (op === "publish") {
            check(brief.parse(c.brief).platform === "Kick");
            check(
              await one(
                sql`select uid from brand_checks where uid=${c.brand} and not exists(select 1 from market_limits where uid=${c.brand}) for share`,
              ),
            );
            check(
              f.suitable === "on" &&
                allowed(String(c.title) + " " + JSON.stringify(c.brief)) &&
                (await one(
                  sql`select id from campaigns where id=${cid} and deadline>=current_date`,
                )),
            );
          } else
            await one(
              sql`update campaigns set feedback=${text("note")} where id=${cid}`,
            );
          await one(
            sql`insert into operations_log(actor,kind,subject,note) values(${id},${op},${cid},${f.note || String(c.title)})`,
          );
          next = op === "publish" ? "recruiting" : "draft";
        }
        if (op === "resume") {
          check(rights.moderate && c.state === "disputed");
          next = "active";
        }

        if (op === "cancel") {
          check(
            c.brand === id &&
              ["draft", "recruiting", "review"].includes(String(c.state)),
          );
          await one(
            sql`delete from campaign_drafts where brand=${id} and id=${cid}`,
          );
          next = "cancelled";
        }
        if (op === "finish") {
          check(
            c.brand === id &&
              c.state === "active" &&
              !(await one(
                sql`select 1 from applications a join payments pm on pm.deal=a.id where a.campaign=${cid} and pm.paid is null and pm.voided is null`,
              )),
          );
          next = "completed";
        }
        check(next);
        await one(sql`update campaigns set state=${next} where id=${cid}`);
        await tell(c.brand, String(c.title) + " · " + next, null, next);
        return;
      }
      const d = uuid("deal");
      if (op === "rateBrand") {
        check(creator && a.profile?.details.age === "adult");
        check(
          await one(
            sql`insert into creator_feedback(deal,stars) select a.id,${z.coerce.number().int().min(1).max(5).parse(f.stars)} from applications a join campaigns c on c.id=a.campaign join brand_checks bc on bc.uid=c.brand join payments p on p.deal=a.id where a.id=${d} and a.creator=${id} and a.state='completed' and p.paid is not null and p.refunded is null and p.voided is null on conflict do nothing returning deal`,
          ),
        );
        return;
      }
      if (op === "rateCreator") {
        check(brand);
        check(
          await one(
            sql`insert into brand_feedback(deal,stars) select a.id,${z.coerce.number().int().min(1).max(5).parse(f.stars)} from applications a join campaigns c on c.id=a.campaign join brand_checks bc on bc.uid=c.brand join payments p on p.deal=a.id where a.id=${d} and c.brand=${id} and a.state='completed' and p.paid is not null and p.refunded is null and p.voided is null on conflict do nothing returning deal`,
          ),
        );
        return;
      }
      if (operations.includes(op)) {
        let fileId: string | null = null;
        if (op === "proof" && file instanceof File && file.size) {
          check(
            creator &&
              (await one(
                sql`select id from applications where id=${d} and creator=${id}`,
              )),
          );
          const encoded = await photo(file, 1600);
          check(encoded);
          fileId = String(
            (await one(
              sql`insert into attachments(deal,data) values(${d},${encoded}) returning id`,
            ))!.id,
          );
        }
        return settle({
          id,
          op,
          f,
          file: fileId,
          one: async (q) => (await one(q)) as Row | undefined,
          tell,
          staff: admin && rights.kinds.includes("dispute"),
          finance: rights.finance,
        });
      }
      const x = await one(
        sql`select a.*,c.brand,c.title,c.brief,c.starts,c.ends,c.total,c.slots,c.state campaign_state,(${opportunity}) as open,p.details->>'age' age,p.display creator_name,b.display brand_name from applications a join campaigns c on c.id=a.campaign join profiles p on p.user_id=a.creator join profiles b on b.user_id=c.brand where a.id=${d} and (a.creator=${id} or c.brand=${id}) for update of a,c`,
      );
      check(x);
      const other = brand ? x.creator : x.brand;
      if (op === "block") {
        await one(
          sql`insert into links values(${id},${other},'block') on conflict do nothing`,
        );
        return;
      }
      if (op === "report") {
        await one(
          sql`insert into reviews(owner,kind,body,deal) values(${id},${op},${text("note")},${d})`,
        );
        return;
      }
      if (op === "archive") {
        await one(
          sql`insert into archives values(${id},${d}) on conflict do nothing`,
        );
        return;
      }
      if (op === "restore") {
        await one(sql`delete from archives where uid=${id} and deal=${d}`);
        return;
      }
      check(
        x.age === "adult" &&
          !(await one(
            sql`select 1 from links where kind='block' and ((actor=${id} and target=${other}) or (actor=${other} and target=${id}))`,
          )),
      );

      if (op === "seen") {
        const ids = z
          .array(z.coerce.number().int().positive())
          .min(1)
          .max(100)
          .parse(text("ids").split(","));
        const list = sql.join(
          ids.map((n) => sql`${n}`),
          sql`,`,
        );
        const updated = await one(
          sql`update messages set seen=now() where deal=${d} and sender=${other} and seen is null and id in (${list}) returning id`,
        );
        if (updated) changed.add(String(other));
        await one(
          sql`update notices set seen=now() where recipient=${id} and deal=${d} and message_id in (${list}) and seen is null`,
        );
        return;
      }
      let message: number | null = null;
      let kind = op;
      let fileId: string | null = null;
      if (op === "message" && file instanceof File && file.size) {
        const encoded = await photo(file, 1600);
        check(encoded);
        const stored = await one(
          sql`insert into attachments(deal,data) values(${d},${encoded}) returning id`,
        );
        fileId = String(stored.id);
      }
      if (op === "message") {
        const sent = await one(
          sql`insert into messages(deal,sender,body,attachment) values(${d},${id},${text("note")},${fileId}) returning id`,
        );
        message = Number(sent!.id);
      } else {
        check(
          x.open &&
            !(await one(
              sql`select uid from market_limits where uid=${x.creator}`,
            )) &&
            x.turn === id &&
            ["applied", "offered", "changes"].includes(String(x.state)),
        );

        if (op === "accept" || op === "offer")
          check(await one(lockKick(x.creator)));
        const last = await one(
          sql`select id from revisions where deal=${d} order by id desc limit 1`,
        );
        check(String(last?.id ?? 0) === f.revision);
        if (op === "offer" && last) kind = "counter";
        let state = "";
        if (op === "offer") {
          const amount = cents.parse(f.amount);
          const committed = await one(
            sql`select coalesce(sum(cents) filter(where pm.refunded is null),0) used from payments pm join applications a on a.id=pm.deal where a.campaign=${x.campaign} and pm.voided is null`,
          );
          check(
            amount + BigInt(String(committed!.used)) <= BigInt(String(x.total)),
          );
          await one(
            sql`insert into revisions(deal,author,amount,terms,rate) values(${d},${id},${amount.toString()},${text("note")},(select commission from settings where id=1))`,
          );
          state = "offered";
        }
        if (op === "changes") {
          check(x.state === "offered");
          await one(
            sql`insert into messages(deal,sender,body) values(${d},${id},${text("note")})`,
          );
          state = "changes";
        }
        if (op === "decline") {
          state = "declined";
          if (f.note?.trim())
            await one(
              sql`insert into messages(deal,sender,body) values(${d},${id},${text("note")})`,
            );
        }
        if (op === "accept") {
          check(x.state === "offered" && f.confirm === "on");
          const rev = await one(
            sql`select * from revisions where deal=${d} order by id desc limit 1`,
          );
          const used = await one(
            sql`select count(*) n,coalesce(sum(cents) filter(where p.refunded is null),0) used from payments p join applications a on a.id=p.deal where a.campaign=${x.campaign} and p.voided is null`,
          );
          check(
            rev &&
              rev.author !== id &&
              Number(used.n) < Number(x.slots) &&
              BigInt(String(used.used)) + BigInt(String(rev.amount)) <=
                BigInt(String(x.total)),
          );
          await one(
            sql`insert into contracts(deal,revision,snapshot) values(${d},${rev.id},${JSON.stringify({ brand: x.brand_name, creator: x.creator_name, title: x.title, brief: x.brief, starts: x.starts, ends: x.ends, terms: rev.terms, cents: String(rev.amount) })}::jsonb)`,
          );
          await one(
            sql`insert into payments(deal,cents,commission) values(${d},${rev.amount},${rev.rate})`,
          );
          await one(
            sql`update campaigns set state='active' where id=${x.campaign}`,
          );
          if ((x.brief as Record<string, string>).landing)
            await one(sql`insert into promo_links(deal) values(${d})`);
          state = "accepted";
        }
        check(state);
        await one(
          sql`update applications set state=${state},turn=${other} where id=${d}`,
        );
      }
      await tell(other, String(x.title) + " · " + kind, d, kind, message);
    });
    for (const uid of new Set([...changed, ...recipients])) signal(uid);
    await Promise.allSettled([...recipients].map(alertRecipient));
    return result(true);
  } catch (e) {
    if (
      e instanceof Error &&
      e.message !== "invalid" &&
      !(e instanceof z.ZodError)
    )
      console.error(
        "Network action failed",
        (e.cause as { code?: string })?.code,
      );
    return result(false);
  }
}
