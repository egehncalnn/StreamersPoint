import { sql, type SQL } from "drizzle-orm";
import type { Row } from "./network";
import { validUrl } from "./launch";
function requireState(v: unknown): asserts v {
  if (!v) throw Error("invalid");
}
export const operations = [
  "refund",
  "fund",
  "proof",
  "redo",
  "approve",
  "sandbox",
  "dispute",
  "statement",
  "decide",
];
export async function settle({
  id,
  op,
  f,
  file,
  one,
  tell,
  staff,
  finance,
}: {
  id: string;
  op: string;
  f: Record<string, string>;
  file: string | null;
  one: (q: SQL) => Promise<Row | undefined>;
  tell: (
    to: unknown,
    event: string,
    deal: string,
    kind: string,
  ) => Promise<unknown>;
  staff: boolean;
  finance: boolean;
}) {
  const d = f.deal;
  const x = await one(
    sql`select a.creator,c.brand,c.title,a.state,p.*,v.id claim,v.owner from applications a join campaigns c on c.id=a.campaign join payments p on p.deal=a.id left join reviews v on v.deal=a.id and v.kind='dispute' and v.decision is null where a.id=${d} for update of a,c,p`,
  );
  requireState(
    x && x.version != null && f.version === String(x.version) && !x.voided,
  );
  const brand = x.brand === id,
    creator = x.creator === id,
    decision = op === "decide";
  if (decision || op === "refund") requireState(!brand && !creator);
  if (op === "refund") {
    const reason = f.note?.trim();
    requireState(
      finance &&
        x.paid &&
        !x.refunded &&
        !x.claim &&
        f.confirm === "on" &&
        reason &&
        reason.length >= 4,
    );
    requireState(
      await one(
        sql`update payments set refunded=now(),version=version+1 where deal=${d} and version=${x.version} and refunded is null returning deal`,
      ),
    );
    await one(
      sql`insert into agreement_log(deal,actor,kind,note) values(${d},${id},'refund',${reason})`,
    );
    await one(
      sql`insert into operations_log(actor,kind,subject,note) values(${id},'refund',${d},${reason})`,
    );
    for (const recipient of [x.creator, x.brand])
      await tell(recipient, String(x.title) + " · refund", d, "refund");
    return;
  }
  requireState(decision ? staff : brand || creator);
  if (!decision && op !== "dispute" && op !== "statement") {
    requireState(
      await one(
        sql`select 1 from profiles p where p.user_id=${x.creator} and p.details->>'age'='adult' and not exists(select 1 from links where kind='block' and ((actor=${x.brand} and target=${x.creator}) or (actor=${x.creator} and target=${x.brand})))`,
      ),
    );
  }
  const note = f.note?.trim() || "";
  let kind = op,
    proof: string | null = null;
  const state = async (s: string) =>
    one(sql`update applications set state=${s} where id=${d}`);
  const approve = async () => {
    requireState(
      x.funded &&
        x.state === "submitted" &&
        (await one(
          sql`update deliverables set approved=now() where deal=${d} and approved is null returning deal`,
        )),
    );
    await state("completed");
  };
  const redo = async () => {
    requireState(x.state === "submitted" && note);
    await one(sql`delete from deliverables where deal=${d}`);
    await state("accepted");
  };
  if (decision || op === "statement") {
    requireState(x.claim && String(x.claim) === f.review && note);
    if (decision) {
      const outcome = f.outcome;
      requireState(
        ["resume", "redo", "approve", "void"].includes(outcome) &&
          f.confirm === "on",
      );
      if (outcome !== "resume") requireState(!x.paid);
      if (outcome === "approve" || outcome === "void") requireState(finance);
      if (outcome === "approve") await approve();
      if (outcome === "redo") await redo();
      if (outcome === "void") {
        await one(sql`update payments set voided=now() where deal=${d}`);
        await state("voided");
      }
      requireState(
        await one(
          sql`update reviews set outcome=${outcome},decision=${note},decided_at=now() where id=${x.claim} and decision is null returning id`,
        ),
      );
      kind = "decision_" + outcome;
    }
  } else {
    requireState(!x.claim && !x.paid);
    if (op === "fund") {
      requireState(
        brand && !x.funded && x.state === "accepted" && f.confirm === "on",
      );
      await one(sql`update payments set funded=now() where deal=${d}`);
    } else if (op === "proof") {
      requireState(creator && x.funded && x.state === "accepted" && note);
      proof = file ? "/api/attachment/" + file : f.proof?.trim();
      requireState(proof && (file || validUrl(proof)));
      await one(
        sql`insert into deliverables(deal,proof,note) values(${d},${proof},${note})`,
      );
      await state("submitted");
    } else if (op === "redo") {
      requireState(brand);
      await redo();
    } else if (op === "approve") {
      requireState(brand && f.confirm === "on");
      await approve();
    } else if (op === "sandbox") {
      requireState(
        brand &&
          x.funded &&
          x.state === "completed" &&
          f.confirm === "on" &&
          (await one(
            sql`update payments set paid=now() where deal=${d} and paid is null and exists(select 1 from deliverables where deal=${d} and approved is not null) returning deal`,
          )),
      );
    } else if (op === "dispute") {
      requireState(
        note && ["terms", "delivery", "payment", "other"].includes(f.reason),
      );
      await one(
        sql`insert into reviews(owner,kind,body,deal) values(${id},'dispute',${f.reason + " · " + note},${d})`,
      );
    } else throw Error("invalid");
  }
  requireState(
    await one(
      sql`update payments set version=version+1 where deal=${d} and version=${x.version} returning deal`,
    ),
  );
  await one(
    sql`insert into agreement_log(deal,actor,kind,note,proof) values(${d},${id},${kind},${note || null},${proof})`,
  );
  for (const uid of [x.creator, x.brand])
    if (uid !== id) await tell(uid, String(x.title) + " · " + kind, d, kind);
}
