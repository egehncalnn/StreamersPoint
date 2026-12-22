import { prefs as requestLocale } from "@/lib/locale";
import { Share } from "../share";
import { sql } from "drizzle-orm";
import { rows, money } from "@/lib/network";
import { splitUSD } from "@/lib/fees";
import { Form, Note } from "./forms";
import { date, type Deal } from "./queries";
import { Print } from "./live";
import { ShieldCheck, FileText, ArrowUpRight, LockKeyhole } from "lucide-react";
import "./agreements.css";
const words: Record<string, [string, string]> = {
  accept: ["Agreement accepted", "Sözleşme kabul edildi"],
  fund: ["Test amount reserved", "Test tutarı ayrıldı"],
  proof: ["Delivery submitted", "Teslimat gönderildi"],
  redo: ["Changes requested", "Düzeltme istendi"],
  approve: ["Delivery approved", "Teslimat onaylandı"],
  refund: ["Test refund", "Test iadesi"],
  sandbox: ["Test payment recorded", "Test ödemesi kaydedildi"],
  dispute: ["Dispute opened", "İtiraz açıldı"],
  statement: ["Statement added", "Açıklama eklendi"],
  decision_resume: ["Hold lifted", "İşleme devam"],
  decision_approve: ["Delivery accepted", "Teslimat kabul edildi"],
  decision_redo: ["New delivery required", "Yeni teslimat gerekiyor"],
  decision_void: ["Agreement cancelled", "Sözleşme iptal edildi"],
};
const label = (kind: string, t: (a: string, b: string) => string) =>
  words[kind] ? t(...words[kind]) : kind;
export async function Amounts({
  amount,
  rate,
  tr,
}: {
  amount: unknown;
  rate: number;
  tr: boolean;
}) {
  const spText = (await requestLocale()).t;
  const { gross, fee, net } = splitUSD(amount, rate),
    t = spText;
  return (
    <dl className="feeSplit">
      {[
        [t("Gross", "Brüt"), gross],
        [t("Fee", "Komisyon") + " · " + rate / 100 + "%", fee],
        [t("Creator net", "Yayıncı neti"), net],
      ].map(([l, v]) => (
        <div key={String(l)}>
          <dt>{l}</dt>
          <dd>{money(v)}</dd>
        </div>
      ))}
    </dl>
  );
}
function stage(d: Deal, t: (a: string, b: string) => string) {
  return d.refunded
    ? t("Refunded", "İade edildi")
    : d.voided
      ? t("Cancelled", "İptal edildi")
      : d.claim
        ? t("On hold", "İtirazda")
        : d.paid
          ? t("Test paid", "Test ödemesi tamamlandı")
          : !d.funded
            ? t("Reserve amount", "Tutar ayrılacak")
            : d.approved
              ? t("Ready to pay", "Ödemeye hazır")
              : d.state === "submitted"
                ? t("Awaiting review", "Onay bekliyor")
                : t("Delivery due", "Teslimat bekleniyor");
}
const late = (d: Deal) =>
  !d.voided &&
  !d.approved &&
  d.state === "accepted" &&
  String(d.snapshot.ends).slice(0, 10) < new Date().toISOString().slice(0, 10);
async function Banner({ tr }: { tr: boolean }) {
  const spText = (await requestLocale()).t;
  return (
    <div className="testBanner row">
      <ShieldCheck />
      {spText(
        "Sandbox · No real funds are held or transferred.",
        "Test ortamı · Gerçek para tutulmaz veya aktarılmaz.",
      )}
    </div>
  );
}
export async function Contracts({
  ds,
  tr,
  brand,
  filter,
  budget,
  total,
}: {
  ds: Deal[];
  tr: boolean;
  brand: boolean;
  filter?: string;
  budget: boolean;
  total: bigint;
}) {
  const spText = (await requestLocale()).t;
  const t = spText,
    all = ds.filter((d) => d.snapshot),
    live = all.filter((d) => !d.voided && !d.refunded);
  const sum = (fn: (d: Deal) => boolean, key: "gross" | "net" | "fee") =>
    live
      .filter(fn)
      .reduce((s, d) => s + splitUSD(d.gross, d.commission)[key], 0n);
  const filters: [string, string, (d: Deal) => boolean][] = [
    ["all", t("All", "Tümü"), () => true],
    [
      "todo",
      t("Your turn", "Sıra sende"),
      (d) =>
        !d.voided &&
        !d.claim &&
        !d.paid &&
        (brand
          ? !d.funded || d.state !== "accepted"
          : !!d.funded && d.state === "accepted"),
    ],
    ["late", t("Overdue", "Geciken"), late],
    ["held", t("Disputed", "İtirazlı"), (d) => !!d.claim],
    ["closed", t("Closed", "Kapanan"), (d) => !!d.paid || !!d.voided],
  ];
  const list = all.filter(
    (filters.find((x) => x[0] === filter) || filters[0])[2],
  );
  const basis = brand ? "gross" : "net";
  return (
    <div className="stack contractList">
      <Banner tr={tr} />
      {budget && (
        <>
          <div className="tiles">
            {[
              [
                brand
                  ? t("Committed", "Taahhüt edilen")
                  : t("Total net", "Toplam net"),
                sum(() => true, basis),
              ],
              [
                t("Pending", "Bekleyen"),
                sum((d) => !d.paid && !d.claim, basis),
              ],
              [t("On hold", "İtirazda"), sum((d) => !!d.claim, basis)],
              [t("Test paid", "Test ödemesi"), sum((d) => !!d.paid, basis)],
            ].map(([k, v]) => (
              <div className="sheet" key={String(k)}>
                <small>{k}</small>
                <h3>{money(v)}</h3>
              </div>
            ))}
          </div>
          <p>
            {brand &&
              t("Planned budget", "Planlanan bütçe") +
                " " +
                money(total) +
                " · " +
                t("Uncommitted", "Ayrılmamış") +
                " " +
                money(total - sum(() => true, "gross")) +
                " · "}
            {t("Total contractual fees", "Toplam sözleşme komisyonu")}{" "}
            {money(sum(() => true, "fee"))}
          </p>
        </>
      )}
      <div className="row">
        {filters.map(([k, name, fn]) => (
          <a
            key={k}
            className={"btn " + ((filter || "all") === k ? "primary" : "")}
            href={
              "/hub?tab=" + (budget ? "budget" : "contracts") + "&filter=" + k
            }
          >
            {name} · {all.filter(fn).length}
          </a>
        ))}
      </div>
      {!list.length && (
        <p className="sheet">
          {t("No agreements in this view.", "Bu bölümde sözleşme yok.")}
        </p>
      )}
      {list.map((d) => (
        <article key={d.id} className="sheet stack">
          <div className="row split">
            <b className="row">
              <FileText />
              {d.title}
            </b>
            <span className="link">{stage(d, t)}</span>
          </div>
          <small>
            {brand ? "@" + d.handle : d.name} ·{" "}
            {String(d.snapshot.starts).slice(0, 10)} →{" "}
            {String(d.snapshot.ends).slice(0, 10)}{" "}
            {late(d) && t(" · Overdue", " · Gecikti")}
          </small>
          {!d.voided && (
            <Amounts amount={d.gross} rate={d.commission} tr={tr} />
          )}
          <a className="link row" href={"/hub?tab=contracts&deal=" + d.id}>
            {t("Manage agreement", "Sözleşmeyi yönet")}
            <ArrowUpRight />
          </a>
        </article>
      ))}
    </div>
  );
}
async function History({
  deal,
  tr,
  hideFiles = false,
  until,
}: {
  deal: string;
  tr: boolean;
  hideFiles?: boolean;
  until?: string;
}) {
  const spText = (await requestLocale()).t;
  const history = await rows(
    sql`select l.*,case when l.actor=a.creator then 'creator' when l.actor=c.brand then 'brand' else 'team' end who from agreement_log l join applications a on a.id=l.deal join campaigns c on c.id=a.campaign where l.deal=${deal} ${until ? sql`and l.created<=${until}::timestamptz` : sql``} order by l.id desc`,
  );
  return (
    <div className="activityLog">
      {history.map((v) => (
        <div key={String(v.id)}>
          <b>{label(String(v.kind), spText)}</b>
          <small>
            {date(v.created)} ·{" "}
            {tr
              ? (
                  {
                    brand: "Marka",
                    creator: "Yayıncı",
                    team: "Platform",
                  } as Record<string, string>
                )[String(v.who)]
              : spText(String(v.who), String(v.who))}
          </small>
          {v.note && <p>{v.note}</p>}
          {v.proof && !(hideFiles && String(v.proof).startsWith("/api/")) && (
            <a
              className="link"
              href={String(v.proof)}
              rel="noreferrer"
              target="_blank"
            >
              {spText("Open proof", "Kanıtı aç")} ↗
            </a>
          )}
        </div>
      ))}
    </div>
  );
}
export async function Agreement({
  d,
  tr,
  brand,
}: {
  d: Deal;
  tr: boolean;
  brand: boolean;
}) {
  const spText = (await requestLocale()).t;
  const t = spText,
    s = d.snapshot,
    back = "/hub?tab=contracts&deal=" + d.id,
    fields = { deal: d.id, version: String(d.version) };
  const act = (op: string, title: string, body?: React.ReactNode) => (
    <Form op={op} back={back} fields={fields} label={title}>
      {body || (
        <label className="check">
          <input required type="checkbox" name="confirm" />
          {t("I confirm this step", "Bu işlemi onaylıyorum")} · {money(d.gross)}
        </label>
      )}
    </Form>
  );
  const [review] =
    d.paid && !d.refunded
      ? await rows(
          sql`select f.stars from brand_checks b left join ${brand ? sql`brand_feedback` : sql`creator_feedback`} f on f.deal=${d.id} where b.uid=${d.brand}`,
        )
      : [];
  const [link] = await rows(
    sql`select code from promo_links where deal=${d.id}`,
  );
  const idx = d.paid
    ? 4
    : d.approved
      ? 3
      : d.state === "submitted"
        ? 2
        : d.funded
          ? 1
          : 0;
  return (
    <section className="stack agreement">
      <div className="row split">
        <a className="link" href="/hub?tab=contracts">
          ← {t("Agreements", "Sözleşmeler")}
        </a>
        <a className="btn" href={"/hub?tab=deals&deal=" + d.id}>
          {t("Messages", "Mesajlar")} ↗
        </a>
      </div>
      <Banner tr={tr} />
      {review && (
        <div className="sheet stack">
          {review.stars ? (
            <b>
              {t("Your rating", "Puanın")} · {review.stars}/5
            </b>
          ) : (
            <Form
              op={brand ? "rateCreator" : "rateBrand"}
              fields={{ deal: d.id }}
              back={back}
              label={t("Submit once", "Puanı kaydet")}
            >
              <label>
                {!brand
                  ? t(
                      "Rate the brand. The average appears after three distinct creators.",
                      "Markayı puanla. Ortalama üç farklı yayıncıdan sonra görünür.",
                    )
                  : t(
                      "Rate completed work · may appear in the creator’s public average",
                      "Tamamlanan işi puanla · yayıncının açık profil ortalamasına katılabilir",
                    )}
                <select name="stars" required defaultValue="">
                  <option disabled value="">
                    {t("Choose", "Seç")}
                  </option>
                  {[5, 4, 3, 2, 1].map((i) => (
                    <option value={i} key={i}>
                      {i}/5
                    </option>
                  ))}
                </select>
              </label>
            </Form>
          )}
        </div>
      )}
      {link && !d.voided && !d.refunded && (
        <div className="sheet row split">
          <span>
            {t(
              "Campaign link · active on campaign dates",
              "Kampanya bağlantısı · kampanya tarihlerinde etkin",
            )}
          </span>
          <Share tr={tr} path={"/go/" + link.code} />
        </div>
      )}
      <article className="sheet stack document">
        <div className="row split">
          <span className="eyebrow">
            SP · {d.id.slice(0, 8)} / #{d.revision}
          </span>
          <Print tr={tr} />
        </div>
        <h3>{d.title}</h3>
        <b>
          {s.brand} × {s.creator}
        </b>
        <small>
          {String(s.starts).slice(0, 10)} → {String(s.ends).slice(0, 10)} ·{" "}
          {t("Accepted", "Kabul")} {date(d.accepted)}
        </small>
        <Amounts amount={d.gross} rate={d.commission} tr={tr} />
        <dl className="recap">
          {[
            [t("Deliverables", "Teslimatlar"), s.brief.deliverables],
            [t("Final offer", "Son teklif"), s.terms],
            [t("Reporting", "Raporlama"), s.brief.reporting],
            [t("Conditions", "Koşullar"), s.brief.conditions],
            [t("Channel", "Kanal"), s.brief.platform + " · " + s.brief.format],
            [t("Goal", "Amaç"), s.brief.goal],
          ].map(
            ([k, v]) =>
              v && (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ),
          )}
        </dl>
        <small>
          {t(
            "Test agreement · legal review required",
            "Test sözleşmesi · Hukuki inceleme gerekli",
          )}{" "}
          · {d.id} · {stage(d, t)}
        </small>
      </article>
      <section className="sheet stack">
        <div className="row split">
          <h3>{stage(d, t)}</h3>
          {late(d) && (
            <strong>{t("Delivery overdue", "Teslim tarihi geçti")}</strong>
          )}
        </div>
        {!d.voided && (
          <ol className="contractSteps">
            {[
              t("Accepted", "Kabul"),
              t("Reserved", "Tutar ayrıldı"),
              t("Submitted", "Teslim"),
              t("Approved", "Onay"),
              t("Test paid", "Test ödemesi"),
            ].map((v, i) => (
              <li key={v} className={i <= idx ? "done" : ""}>
                {v}
              </li>
            ))}
          </ol>
        )}
        {d.paid && (
          <div className="sheet document stack">
            <div className="row split">
              <b>{t("Test payment statement", "Test ödeme dökümü")}</b>
              <Print tr={tr} />
            </div>
            <small>
              SP · {d.id} · {date(d.paid)}
            </small>
            <p>
              {s.brand} × {s.creator} · {d.title}
            </p>
            <Amounts amount={d.gross} rate={d.commission} tr={tr} />
            {d.refunded && (
              <b>
                {t("Full reversal", "Tam iade")} · −{money(d.gross)} ·{" "}
                {date(d.refunded)}
              </b>
            )}
            <small>
              {t(
                "Simulation only. No fiscal validity.",
                "Simülasyon kaydı. Mali geçerliliği yoktur.",
              )}
            </small>
          </div>
        )}
        {!d.voided && !d.paid && !d.claim && (
          <>
            {!d.funded &&
              brand &&
              act("fund", t("Reserve test amount", "Test tutarını ayır"))}
            {d.funded &&
              d.state === "accepted" &&
              !brand &&
              act(
                "proof",
                t("Submit delivery", "Teslimatı gönder"),
                <>
                  <label>
                    {t(
                      "Public HTTPS URL or upload an image",
                      "Herkese açık HTTPS bağlantısı veya görsel yükle",
                    )}
                    <input name="proof" type="url" pattern="https://.+" />
                  </label>
                  <Note label={t("Delivery report", "Teslimat raporu")} />
                </>,
              )}
            {d.state === "submitted" && brand && (
              <>
                <p>{d.summary}</p>
                <a
                  href={d.proof!}
                  target="_blank"
                  rel="noreferrer"
                  className="link"
                >
                  {t("Check proof", "Kanıtı incele")} ↗
                </a>
                {act("approve", t("Approve delivery", "Teslimatı onayla"))}
                <details>
                  <summary>{t("Request revision", "Düzeltme iste")}</summary>
                  {act(
                    "redo",
                    t("Send back", "Geri gönder"),
                    <Note label={t("Changes", "İstenen değişiklikler")} />,
                  )}
                </details>
              </>
            )}
            {brand &&
              d.approved &&
              act("sandbox", t("Record test payment", "Test ödemesini kaydet"))}
            <details>
              <summary>{t("Open a dispute", "İtiraz oluştur")}</summary>
              {act(
                "dispute",
                t("Pause and open case", "Durdur ve dosya aç"),
                <>
                  <select name="reason">
                    <option value="delivery">
                      {t("Delivery", "Teslimat")}
                    </option>
                    <option value="payment">{t("Payment", "Ödeme")}</option>
                    <option value="terms">{t("Terms", "Koşullar")}</option>
                    <option value="other">{t("Other", "Diğer")}</option>
                  </select>
                  <Note
                    label={t(
                      "Reason and proposed solution",
                      "Gerekçe ve çözüm önerisi",
                    )}
                  />
                </>,
              )}
            </details>
          </>
        )}
        {d.claim && (
          <a href={"/hub?tab=cases#case-" + d.claim} className="link row">
            <LockKeyhole />
            {t("Review case", "Dosyayı incele")} #{d.claim}
          </a>
        )}
      </section>
      <div className="sheet stack">
        <h3>{t("Activity", "İşlem geçmişi")}</h3>
        <History deal={d.id} tr={tr} />
        <small>
          {t("Accepted", "Kabul")} · {date(d.accepted)}
        </small>
      </div>
    </section>
  );
}
export async function Cases({
  id,
  tr,
  staff,
  finance,
  closed,
}: {
  id: string;
  tr: boolean;
  staff: boolean;
  finance: boolean;
  closed: boolean;
}) {
  const spText = (await requestLocale()).t;
  const t = spText;
  const cases = await rows(
    sql`select r.*,r.decided_at::text cutoff,c.title,k.snapshot->>'terms' terms,k.snapshot->'brief'->>'deliverables' scope,p.version,p.cents,p.commission,p.paid,a.state from reviews r join applications a on a.id=r.deal join campaigns c on c.id=a.campaign join contracts k on k.deal=a.id join payments p on p.deal=a.id where r.kind='dispute' and (${staff} or c.brand=${id} or a.creator=${id}) and (r.decision is not null)=${closed} order by r.id desc`,
  );
  return (
    <section className="stack agreement">
      <div className="row">
        {[false, true].map((v) => (
          <a
            key={String(v)}
            href={"/hub?tab=cases" + (v ? "&filter=closed" : "")}
            className={"btn " + (closed === v ? "primary" : "")}
          >
            {v ? t("Closed", "Kapanan") : t("Open", "Açık dosyalar")}
          </a>
        ))}
      </div>
      {!cases.length && (
        <p className="sheet">
          {t("No cases in this view.", "Bu bölümde dosya yok.")}
        </p>
      )}
      {cases.map((r) => (
        <article className="sheet stack" key={String(r.id)} id={"case-" + r.id}>
          <div className="row split">
            <h3>
              #{r.id} · {r.title}
            </h3>
            <small>{date(r.created)}</small>
          </div>
          {!closed && (
            <div className="testBanner row">
              <LockKeyhole />
              {t("Test payment on hold", "Test ödemesi durduruldu")}
            </div>
          )}
          <Amounts amount={r.cents} rate={Number(r.commission)} tr={tr} />
          <p>
            {String(r.body).replace(
              /^(terms|payment|delivery|other) · /,
              (_, k: string) =>
                (
                  ({
                    terms: t("Terms", "Koşullar"),
                    payment: t("Payment", "Ödeme"),
                    delivery: t("Delivery", "Teslimat"),
                    other: t("Other", "Diğer"),
                  }) as Record<string, string>
                )[k] + " · ",
            )}
          </p>
          <small>{t("Agreed scope", "Anlaşılan kapsam")}</small>
          <p>
            {r.scope} · {r.terms}
          </p>
          {!staff && (
            <a className="link" href={"/hub?tab=contracts&deal=" + r.deal}>
              {t("View agreement", "Sözleşmeye git")} →
            </a>
          )}
          <details open={!closed}>
            <summary>
              {t("Evidence and statements", "Kanıtlar ve açıklamalar")}
            </summary>
            <History
              deal={String(r.deal)}
              tr={tr}
              hideFiles={staff && closed}
              until={r.cutoff ? String(r.cutoff) : undefined}
            />
          </details>
          {closed ? (
            <div className="reviewNote">
              {label("decision_" + r.outcome, t)} · {r.decision}
            </div>
          ) : (
            <Form
              fields={{
                deal: String(r.deal),
                review: String(r.id),
                version: String(r.version),
              }}
              op={staff ? "decide" : "statement"}
              back={staff ? "/hub?tab=cases&filter=closed" : "/hub?tab=cases"}
              label={
                staff
                  ? t("Close case", "Kararı kaydet")
                  : t("Add statement", "Açıklama ekle")
              }
            >
              {staff && (
                <label>
                  {t("Resolution", "Karar")}
                  <select name="outcome" required defaultValue="">
                    <option value="" disabled>
                      {t("Choose an outcome", "Karar seç")}
                    </option>
                    <option value="resume">
                      {t("Resume agreement", "Sözleşmeye devam")}
                    </option>
                    {!r.paid && r.state === "submitted" && (
                      <option value="redo">
                        {t("Request revision", "Düzeltme iste")}
                      </option>
                    )}
                    {finance && !r.paid && r.state === "submitted" && (
                      <option value="approve">
                        {t("Approve delivery", "Teslimatı onayla")}
                      </option>
                    )}
                    {finance && !r.paid && (
                      <option value="void">
                        {t(
                          "Cancel contract and release budget",
                          "Sözleşmeyi iptal et ve bütçeyi serbest bırak",
                        )}
                      </option>
                    )}
                  </select>
                </label>
              )}
              <Note
                label={
                  staff
                    ? t("Decision rationale", "Karar gerekçesi")
                    : t(
                        "Shared with both parties and reviewers",
                        "İki taraf ve inceleme ekibiyle paylaşılır",
                      )
                }
              />
              {staff && (
                <label className="check">
                  <input type="checkbox" name="confirm" required />
                  {t(
                    "I reviewed the terms and evidence",
                    "Koşulları ve kanıtları inceledim",
                  )}
                </label>
              )}
            </Form>
          )}
        </article>
      ))}
    </section>
  );
}
