import { prefs as requestLocale } from "@/lib/locale";
import { verifiedKick } from "@/lib/kick-owner";
import { formatTime } from "@/lib/agenda";
import { Chat } from "./inbox";
import { sql } from "drizzle-orm";
import { rows, money } from "@/lib/network";
import { Form, Note, type T } from "./forms";
import { state, type Deal } from "./queries";
import { Amounts } from "./agreements";
export async function Thread({
  zone,
  before,
  d,
  t,
  id,
  tr,
}: {
  zone: string;
  before: number;
  d: Deal;
  t: T;
  id: string;
  tr: boolean;
}) {
  const spText = (await requestLocale()).t;
  const date = (v: unknown) => formatTime(v, tr, zone, spText.lang);
  const back = "/hub?tab=deals&deal=" + d.id;
  const action = (op: string, label: string, children?: React.ReactNode) => (
    <Form
      op={op}
      label={label}
      back={back}
      fields={{ deal: d.id, revision: String(revisions[0]?.id ?? 0) }}
    >
      {children}
    </Form>
  );
  const decline = () => (
    <details>
      <summary>{t("Decline", "Reddet")}</summary>
      {action(
        "decline",
        t("Decline", "Reddet"),
        <label>
          {t(
            "Reason shared in chat (optional)",
            "Sohbette paylaşılacak ret nedeni (isteğe bağlı)",
          )}
          <textarea name="note" rows={2} maxLength={500} />
        </label>,
      )}
    </details>
  );
  const revisions = await rows(
    sql`select * from revisions where deal=${d.id} order by id desc`,
  );
  const history =
    Number.isSafeInteger(before) && before > 0 && before <= 2147483647;
  const chat = await rows(
    sql`select * from messages where deal=${d.id} ${history ? sql`and id<${before}` : sql``} order by id desc limit 101`,
  );
  const verified = !!(
    await rows(sql`select ${verifiedKick(sql`${d.creator}`)} ok`)
  )[0].ok;
  const s = d.snapshot;
  const [scope] = await rows(
    sql`select brief->>'deliverables' scope,brief->>'conditions' conditions,starts::text starts,ends::text ends from campaigns where id=${d.campaign}`,
  );
  return (
    <article className="stack panel">
      <span className="eyebrow">
        {spText(state(d.state, tr), state(d.state, tr))} · {d.name} / @
        {d.handle}
      </span>
      <h3>{d.title}</h3>
      <p>{d.note}</p>
      <div className="dealDesk">
        <Chat
          key={d.id}
          history={history}
          tr={tr}
          deal={d.id}
          limited={chat.length > 100}
          messages={chat
            .slice(0, 100)
            .reverse()
            .map((m) => ({
              id: Number(m.id),
              mine: m.sender === id,
              body: String(m.body),
              time: date(m.created),
              seen: m.seen ? date(m.seen) : "",
              file: m.attachment ? String(m.attachment) : "",
            }))}
        />
        <section
          className="sheet stack termsBox"
          key={String(revisions[0]?.id ?? 0) + "-" + d.state}
        >
          <div className="row split">
            <b>
              {t("Offer history", "Teklif geçmişi")} · {revisions.length}
            </b>
          </div>
          {["applied", "offered", "changes"].includes(d.state) && (
            <small>
              {d.turn === id
                ? t("Your response is due", "Yanıt sırası sende")
                : t(
                    "Waiting for a response",
                    "Karşı tarafın yanıtı bekleniyor",
                  )}
            </small>
          )}
          {revisions.map((v, i) => {
            const author =
              v.author === id ? t("You", "Sen") : t("Partner", "Karşı taraf");
            const delta =
              Number(v.amount) - Number(revisions[i + 1]?.amount ?? v.amount);
            const content = (
              <>
                <p>{v.terms}</p>
                <small>
                  {author} · {date(v.created)}
                </small>
              </>
            );
            return i ? (
              <details key={String(v.id)}>
                <summary>
                  #{revisions.length - i} · {money(v.amount)} · {author}
                </summary>
                {content}
              </details>
            ) : (
              <div className="latestOffer" key={String(v.id)}>
                <strong>{money(v.amount)}</strong>
                {delta !== 0 && (
                  <small>
                    {" "}
                    {delta > 0 ? "+" : "−"}
                    {money(Math.abs(delta))}
                  </small>
                )}
                {content}
                <Amounts tr={tr} rate={Number(v.rate)} amount={v.amount} />
              </div>
            );
          })}
          {!verified &&
            d.turn === id &&
            ["applied", "offered", "changes"].includes(d.state) && (
              <>
                <p>
                  {t(
                    "Kick verification is needed to continue.",
                    "Devam etmek için yayıncının Kick kanalını doğrulaması gerekiyor.",
                  )}
                </p>
                {decline()}
              </>
            )}
          {verified &&
            d.turn === id &&
            ["applied", "offered", "changes"].includes(d.state) && (
              <>
                <details>
                  <summary>
                    {t("Scope and dates", "Kapsam ve tarihler")}
                  </summary>
                  <p>{scope.scope}</p>
                  <p>{scope.conditions}</p>
                  <small>
                    {scope.starts} → {scope.ends}
                  </small>
                </details>
                <div className="row">
                  {d.state === "offered" &&
                    action(
                      "accept",
                      t("Accept", "Kabul et") + " · " + money(d.amount),
                      <label className="check">
                        <input type="checkbox" name="confirm" required />
                        {t(
                          "I reviewed the scope, terms and fee (test agreement)",
                          "Kapsam, koşullar ve komisyonu inceledim (test sözleşmesi)",
                        )}
                      </label>,
                    )}
                  {decline()}
                </div>
                {action(
                  "offer",
                  d.amount
                    ? t("Counter offer", "Karşı teklif")
                    : t("Send offer", "Teklif gönder"),
                  <>
                    <label>
                      USD
                      <input
                        type="number"
                        name="amount"
                        defaultValue={d.amount ? money(d.amount).slice(1) : ""}
                        min=".01"
                        step=".01"
                        required
                      />
                    </label>
                    <Note
                      label={t(
                        "Terms and expectations",
                        "Koşullar ve beklentiler",
                      )}
                    />
                  </>,
                )}
                {d.state === "offered" && (
                  <details>
                    <summary>{t("Request changes", "Değişiklik iste")}</summary>
                    {action(
                      "changes",
                      t("Request", "İste"),
                      <Note
                        label={t("Requested change", "İstenen değişiklik")}
                      />,
                    )}
                  </details>
                )}
              </>
            )}
        </section>
      </div>{" "}
      {s && (
        <a className="btn primary" href={"/hub?tab=contracts&deal=" + d.id}>
          {t("Manage agreement and delivery", "Sözleşme ve teslimatı yönet")} →
        </a>
      )}{" "}
      <details>
        <summary>{t("Conversation controls", "Konuşma ayarları")}</summary>
        <div className="row">
          {d.archived
            ? action("restore", t("Restore", "Geri al"))
            : action("archive", t("Archive", "Arşivle"))}
          {action("block", t("Block", "Engelle"))}
        </div>
        {action(
          "report",
          t("Report", "Şikâyet et"),
          <Note label={t("Reason", "Sebep")} />,
        )}
      </details>
    </article>
  );
}
