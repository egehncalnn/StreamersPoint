"use client";
import { useText as useLocaleText } from "@/app/language";
import { useState, useRef } from "react";
import { ArrowRight, Check, Save, ChevronLeft } from "lucide-react";
import {
  cost,
  pick,
  validate,
  pages,
  types,
  typeLabels,
  type Key,
  type Fields,
} from "@/lib/launch";
export function Wizard({
  tr,
  data,
  brand,
  verified,
  draftId,
  revision,
  campaign,
  version,
  feedback,
}: {
  tr: boolean;
  data: Fields;
  brand: string;
  verified: boolean;
  draftId: string;
  revision: number;
  campaign: string;
  version: number;
  feedback?: string;
}) {
  const spText = useLocaleText(false);
  const t = spText;
  const [v, set] = useState(pick(data)),
    [step, go] = useState(0),
    [issue, show] = useState<Partial<Record<Key, string>>>({}),
    [busy, lock] = useState(false),
    [message, say] = useState("");
  const top = useRef<HTMLDivElement>(null);
  const labels: Record<Key, string> = {
    title: t("Campaign title", "Kampanya adı"),
    goal: t("Objective", "Kampanya hedefi"),
    platform: t("Platforms", "Platformlar"),
    format: t("Sponsorship format", "Sponsorluk türü"),
    audience: t("Target audience", "Hedef kitle"),
    category: t("Content categories", "İçerik kategorileri"),
    language: t("Languages", "Diller"),
    country: t("Countries", "Ülkeler"),
    minimum: t("Minimum average viewers", "En az ortalama izleyici"),
    total: t("Total budget (USD)", "Toplam bütçe (USD)"),
    fee: t("Fee per creator (USD)", "Yayıncı başına ücret (USD)"),
    slots: t("Creator count", "Yayıncı sayısı"),
    deadline: t("Application deadline", "Son başvuru"),
    starts: t("Start", "Başlangıç"),
    ends: t("End", "Bitiş"),
    deliverables: t("Deliverables", "Teslimatlar"),
    reporting: t("Reporting requirements", "Raporlama gereksinimleri"),
    conditions: t(
      "Payment dates, rights and cancellation",
      "Ödeme tarihleri, haklar ve iptal koşulları",
    ),
    landing: t(
      "Campaign link on your company domain (optional)",
      "Şirket sitendeki kampanya adresi (isteğe bağlı)",
    ),
    assets: t("Material URL (optional)", "Materyal adresi (isteğe bağlı)"),
  };
  const headings = tr
    ? ["Kampanya", "Hedef kitle", "Bütçe ve takvim", "Teslimatlar", "Önizleme"]
    : ["Campaign", "Audience", "Budget & dates", "Deliverables", "Preview"].map(
        (x) => spText(x, x),
      );
  const hints: Partial<Record<Key, string>> = {
    title: t("Give your collaboration a name", "İş birliğine bir isim ver"),
    goal: t(
      "What should viewers learn or do?",
      "İzleyici neyi öğrenmeli veya yapmalı?",
    ),
    audience: t("Interests and communities", "İlgi alanları ve topluluklar"),
    assets: "https://",
    landing: "https://example.com/promo",
    deliverables: t(
      "Specify placement, duration and frequency.",
      "Gösterim yeri, süre ve tekrar sayısını belirt.",
    ),
    reporting: t(
      "Which links and metrics will you need?",
      "İstediğin bağlantılar ve ölçümler neler?",
    ),
    conditions: t(
      "Describe rights, payment and dispute terms.",
      "Kullanım hakları, ödeme ve uyuşmazlık koşullarını yaz.",
    ),
  };
  const clean = pick(v),
    errors = validate(clean, tr);
  const total = cost(v.total),
    fee = cost(v.fee),
    used =
      fee *
      (/^[1-9]\d{0,2}$/.test(v.slots) && Number(v.slots) <= 500
        ? Number(v.slots)
        : 0);
  const usd = (n: number) =>
    new Intl.NumberFormat(spText.lang === "en" ? "en-US" : spText.lang, {
      style: "currency",
      currency: "USD",
    }).format(n / 100);
  const update = (k: Key, value: string) => {
    set({ ...v, [k]: value });
    show({});
    say("");
  };
  function navigate(n: number) {
    show({});
    go(n);
    say("");
    top.current?.scrollIntoView({ block: "start" });
  }
  function check(n: number) {
    const bad = pages
      .slice(0, n)
      .findIndex((group) => group.some((k) => errors[k]));
    if (bad >= 0) {
      navigate(bad);
      show(
        Object.fromEntries(
          Object.entries(errors).map(([k, v]) => [k, t(v, v)]),
        ),
      );
      return false;
    }
    return true;
  }
  async function save(draft: boolean) {
    if (busy) return;
    if (draft && !clean.title) {
      navigate(0);
      show({ title: t("Name your draft", "Taslağa bir isim ver") });
      return;
    }
    if (!draft && !check(4)) return;
    lock(true);
    say("");
    try {
      const body = new URLSearchParams({
        ...clean,
        op: draft ? "saveDraft" : "create",
        back: "/hub?tab=campaigns",
        draftId,
        revision: String(revision),
        campaign,
        version: String(version),
      });
      const res = await fetch("/api/network", { method: "POST", body });
      if (!res.ok || new URL(res.url).searchParams.get("result") !== "ok")
        throw Error();
      location.assign(
        "/hub?tab=campaigns&saved=" + (draft ? "draft" : "review"),
      );
    } catch {
      say(
        t(
          "Could not save. Check your session and whether another tab changed this draft.",
          "Kaydedilemedi. Oturumunu ve taslağın başka bir sekmede değiştirilip değiştirilmediğini kontrol et.",
        ),
      );
      lock(false);
    }
  }
  function field(k: Key) {
    const props = {
      name: k,
      value: v[k],
      onChange: (
        e: React.ChangeEvent<
          HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
        >,
      ) => update(k, e.target.value),
      "aria-invalid": !!issue[k],
    };
    const date = ["deadline", "starts", "ends"].includes(k);
    const long = ["goal", "deliverables", "conditions", "reporting"].includes(
      k,
    );
    return (
      <label
        key={k}
        className={
          long || ["title", "audience", "assets", "landing"].includes(k)
            ? "spanAll"
            : ""
        }
      >
        {labels[k]}
        {k === "platform" || k === "format" ? (
          <select {...props}>
            {(k === "platform" ? ["Kick"] : types).map((s, i) => (
              <option key={s} value={s}>
                {k === "format" ? t(s, typeLabels[i]) : s}
              </option>
            ))}
          </select>
        ) : long ? (
          <textarea
            {...props}
            rows={3}
            maxLength={k === "goal" ? 500 : 2400}
            placeholder={hints[k]}
          />
        ) : (
          <input
            {...props}
            maxLength={k === "title" ? 140 : 500}
            placeholder={hints[k]}
            type={
              date ? "date" : ["assets", "landing"].includes(k) ? "url" : "text"
            }
            inputMode={
              ["fee", "total"].includes(k)
                ? "decimal"
                : ["minimum", "slots"].includes(k)
                  ? "numeric"
                  : undefined
            }
          />
        )}
        {issue[k] && <span className="error">{issue[k]}</span>}
      </label>
    );
  }
  return (
    <div ref={top} className="composer stack">
      {feedback && (
        <div className="reviewNote">
          {t("Editor feedback", "İnceleme notu")} · {feedback}
        </div>
      )}
      <div className="steps">
        {headings.map((h, i) => (
          <button
            type="button"
            key={h}
            disabled={busy}
            aria-current={step === i ? "step" : undefined}
            onClick={() => {
              if (i !== 4 || check(4)) navigate(i);
            }}
          >
            <span>
              {i < 4 && pages[i].every((k) => !errors[k]) ? <Check /> : i + 1}
            </span>
            {h}
          </button>
        ))}
      </div>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (step === 4) void save(false);
          else if (check(step + 1)) navigate(step + 1);
        }}
        className="workbench"
      >
        <section className="sheet stack">
          <div className="row split">
            <h3>{headings[step]}</h3>
            <small>{step + 1} / 5</small>
          </div>
          {step === 1 && (
            <p>
              {t(
                "Separate values with commas. Use * for all and 0 for no viewer minimum.",
                "Değerleri virgülle ayır. Tümü için * kullan. İzleyici alt sınırı yoksa 0 gir.",
              )}
            </p>
          )}
          {step === 2 && (
            <p>
              {t(
                "Dates use UTC. All slots must fit within the budget.",
                "Tarihler UTC’ye göre değerlendirilir. Bütçe tüm kontenjanları karşılamalı.",
              )}
            </p>
          )}
          {step === 3 && (
            <small>
              {t(
                "Age-restricted promotions are not accepted. Only share public links.",
                "Yaş sınırlı ürünlerin tanıtımı kabul edilmez. Yalnızca herkese açık bağlantılar paylaş.",
              )}
            </small>
          )}
          {step < 4 ? (
            <div className="formGrid">{pages[step].map(field)}</div>
          ) : (
            <div className="stack">
              <h3>{clean.title}</h3>
              {pages.map((group, i) => (
                <div key={i}>
                  <button
                    type="button"
                    className="link"
                    onClick={() => navigate(i)}
                  >
                    {headings[i]} · {t("Edit", "Düzenle")}
                  </button>
                  <dl className="recap">
                    {group
                      .filter((k) => k !== "title" && clean[k])
                      .map((k) => (
                        <div key={k}>
                          <dt>{labels[k]}</dt>
                          <dd>
                            {k === "format"
                              ? t(clean[k], typeLabels[types.indexOf(clean[k])])
                              : ["total", "fee"].includes(k)
                                ? usd(cost(clean[k]))
                                : clean[k]}
                          </dd>
                        </div>
                      ))}
                  </dl>
                </div>
              ))}
            </div>
          )}
          <div className="row split">
            <button
              type="button"
              disabled={busy}
              className="btn"
              onClick={() => save(true)}
            >
              <Save />
              {t("Save draft", "Taslağı kaydet")}
            </button>
            <div className="row">
              {step > 0 && (
                <button
                  type="button"
                  disabled={busy}
                  className="btn"
                  onClick={() => navigate(step - 1)}
                >
                  <ChevronLeft />
                  {t("Back", "Geri")}
                </button>
              )}
              <button disabled={busy} className="btn primary">
                {busy
                  ? t("Saving…", "Kaydediliyor…")
                  : step === 4
                    ? t("Submit for review", "İncelemeye gönder")
                    : step === 3
                      ? headings[4]
                      : t("Continue", "Devam et")}
                <ArrowRight />
              </button>
            </div>
          </div>
          {message && (
            <p role="alert" className="error">
              {message}
            </p>
          )}
        </section>
        <aside className="sheet stack budgetRail">
          <small>{brand}</small>
          <h3>{clean.title || t("Untitled campaign", "Yeni kampanya")}</h3>
          <small>
            {v.platform} · {t(v.format, typeLabels[types.indexOf(v.format)])}
          </small>
          <div className="moneyLine">
            <small>{t("Allocated", "Ayrılan bütçe")}</small>
            <b>{used > 0 ? usd(used) : "—"}</b>
          </div>
          <progress max={total || 1} value={Math.min(used, total)} />
          <div className="row split">
            <small>{t("Total", "Toplam")}</small>
            <b>{total ? usd(total) : "—"}</b>
          </div>
          <div className="row split">
            <small>{t("Remaining", "Kalan")}</small>
            <b className={total && used > total ? "error" : ""}>
              {total ? usd(total - used) : "—"}
            </b>
          </div>
          <small>
            {t(
              "Planning only. No funds are transferred.",
              "Bütçe planlamasıdır. Para transferi yapılmaz.",
            )}
          </small>
          {verified ? (
            <strong>{t("Verified brand", "Doğrulanmış marka")} ✓</strong>
          ) : (
            <a
              href="/hub?tab=verification"
              target="_blank"
              rel="noopener"
              className="link"
            >
              {t(
                "Verification required for publication",
                "Yayın için marka doğrulaması gerekli",
              )}{" "}
              ↗
            </a>
          )}
        </aside>
      </form>
    </div>
  );
}
