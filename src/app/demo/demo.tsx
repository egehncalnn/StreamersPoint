"use client";
import { useText as useLocaleText } from "@/app/language";
import { useState } from "react";
import {
  ArrowRight,
  RotateCcw,
  SlidersHorizontal,
  CircleCheck,
  FileText,
  Radio,
} from "lucide-react";
import { match } from "@/lib/match";
import type { Brief } from "@/lib/network";
const pool = [
  {
    name: "VeraWave",
    platform: "Kick",
    category: "Gaming",
    languages: "tr,en",
    fee: 350,
    series: [310, 320, 290, 440, 380, 450, 470],
    color: "#6640d8",
  },
  {
    name: "LoopAtlas",
    platform: "Kick",
    category: "Music",
    languages: "en",
    fee: 850,
    series: [880, 1010, 980, 1090, 1120, 890, 960],
    color: "#1c656a",
  },
  {
    name: "KoraBeat",
    platform: "Kick",
    category: "Music",
    languages: "tr,en",
    fee: 250,
    series: [140, 190, 170, 120, 180, 220, 240],
    color: "#ab4265",
  },
  {
    name: "PixelNorth",
    platform: "Kick",
    category: "Gaming",
    languages: "en",
    fee: 550,
    series: [550, 480, 430, 490, 610, 680, 630],
    color: "#97521d",
  },
];
const platforms = ["Kick"] as const;
const labels: Record<string, string> = {
  Platform: "Platform",
  Category: "Kategori",
  Language: "Dil",
  Country: "Ülke",
  Availability: "Müsaitlik",
  "Audience size": "İzleyici eşiği",
  Budget: "Ücret",
  Gaming: "Oyun",
  Music: "Müzik",
};
export function BrandDemo({ tr, signed }: { tr: boolean; signed: boolean }) {
  const spText = useLocaleText(false);
  const t = spText,
    local = (k: string) => t(k, labels[k] || k);
  const defaults = {
    platform: platforms[0] as Brief["platform"],
    category: "Gaming",
    language: tr ? "tr" : "en",
    minimum: 100,
    fee: 400,
  };
  const [b, set] = useState(defaults),
    [name, pick] = useState(""),
    [step, go] = useState(0);
  function update(change: Partial<typeof b>) {
    set({ ...b, ...change });
    pick("");
    go(0);
  }
  const brief: Brief = {
    ...b,
    goal: "Headset",
    country: "*",
    format: "Product",
    deliverables: "60 s",
    conditions: "Live",
    audience: "*",
    assets: "",
  };
  const ranked = pool
    .map((p) => {
      const avg = Math.round(
        p.series.reduce((a, b) => a + b) / p.series.length,
      );
      const fit = match(
        brief,
        {
          available: "yes",
          platform: p.platform,
          channel: "https://kick.com/" + p.name,
          categories: p.category,
          languages: p.languages,
          minFee: String(p.fee),
        },
        "*",
        avg,
        { fee: String(b.fee * 100) },
      );
      return { ...p, ...fit, avg, ok: fit.eligible && fit.preferred };
    })
    .sort(
      (a, b) =>
        Number(b.ok) - Number(a.ok) ||
        Number(b.eligible) - Number(a.eligible) ||
        b.score - a.score ||
        b.avg - a.avg,
    );
  const chosen = ranked.find((p) => p.name === name) || ranked[0],
    count = ranked.filter((p) => p.ok).length;
  const stages = [
    t("Match", "Eşleştir"),
    t("Offer", "Teklif"),
    t("Report", "Rapor"),
  ];
  const lang = (v: string) => (v === "tr" ? "Türkçe" : "English");
  const views = chosen.series.slice(-3),
    viewers = Math.round(views.reduce((a, b) => a + b) / views.length);
  return (
    <div className="wrap lab">
      <div className="labTitle">
        <div>
          <strong>
            STREAMERSPOINT　/　{t("INTERACTIVE DEMO", "ETKİLEŞİMLİ DEMO")}
          </strong>
          <h1>
            {t("Who fits your campaign?", "Kampanyana hangi yayıncı uygun?")}
          </h1>
          <p>
            {t(
              "Plan a live headset launch. All profiles and measurements are fictional. Nothing is sent or saved.",
              "Canlı yayında bir kulaklık tanıtımı planla. Profiller ve ölçümler kurgusal. Hiçbir işlem gönderilmez veya kaydedilmez.",
            )}
          </p>
        </div>
        <button onClick={() => update(defaults)}>
          <RotateCcw />
          {t("Reset", "Sıfırla")}
        </button>
      </div>
      <div className="labGrid">
        <section>
          <h2>
            <SlidersHorizontal />
            {t("Campaign", "Kampanya")}
          </h2>
          <div className="labSwitch">
            {platforms.map((p) => (
              <button
                key={p}
                aria-pressed={b.platform === p}
                onClick={() => update({ platform: p })}
              >
                {p}
              </button>
            ))}
          </div>
          <label>
            {t("Category", "Kategori")}
            <select
              value={b.category}
              onChange={(e) => update({ category: e.target.value })}
            >
              {["Gaming", "Music"].map((x) => (
                <option key={x} value={x}>
                  {local(x)}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t("Stream language", "Yayın dili")}
            <select
              value={b.language}
              onChange={(e) => update({ language: e.target.value })}
            >
              {["tr", "en"].map((x) => (
                <option key={x} value={x}>
                  {lang(x)}
                </option>
              ))}
            </select>
          </label>
          {(["fee", "minimum"] as const).map((k) => (
            <label key={k}>
              <span>
                {k === "fee"
                  ? t("Offer per creator", "Kişi başı teklif")
                  : t("Min. avg. viewers", "En az ort. izleyici")}{" "}
                <b>
                  {k === "fee" ? "$" : ""}
                  {b[k]}
                </b>
              </span>
              <input
                type="range"
                min={k === "fee" ? 100 : 0}
                max={k === "fee" ? 1000 : 1200}
                step={50}
                value={b[k]}
                onChange={(e) => update({ [k]: Number(e.target.value) })}
              />
            </label>
          ))}
          <small>
            {t(
              "Changing the brief returns you to the best available fit.",
              "Kriterleri değiştirince liste yeniden sıralanır.",
            )}
          </small>
        </section>
        <section>
          <h2 aria-live="polite">
            <Radio />
            {count} / 4{" "}
            {t("within requirements and budget", "koşullara ve bütçeye uygun")}
          </h2>
          {!count && (
            <p role="status">
              {ranked.some((p) => p.eligible)
                ? t(
                    "Raise the offer to at least $",
                    "Teklifi en az şu tutara çıkarın · $",
                  ) +
                  Math.min(
                    ...ranked.filter((p) => p.eligible).map((p) => p.fee),
                  )
                : t("Lower the viewer threshold.", "İzleyici eşiğini düşür.")}
            </p>
          )}
          {ranked.map((p) => (
            <button
              className="candidate"
              key={p.name}
              aria-pressed={chosen.name === p.name}
              onClick={() => {
                pick(p.name);
                go(0);
              }}
            >
              <span style={{ background: p.color }}>
                {p.name.match(/[A-Z]/g)}
              </span>
              <div>
                <b>{p.name}</b>
                <small>
                  {p.platform} · {local(p.category)} ·{" "}
                  {p.languages.toUpperCase().replace(",", " / ")}
                </small>
                <small>
                  {p.avg} {t("avg.", "ort.")} · ${p.fee} {t("min.", "taban")}
                </small>
              </div>
              <div>
                {p.ok ? (
                  <b>{p.score}/100</b>
                ) : (
                  <small>
                    {!p.eligible
                      ? t("Ineligible", "Uygun değil")
                      : t("Over budget", "Bütçe üstü")}
                  </small>
                )}
              </div>
            </button>
          ))}
          <small>
            {t(
              "Platform, availability and viewer minimum determine eligibility. Language and topic affect ranking.",
              "Platform, müsaitlik ve izleyici eşiği uygunluğu belirler. Dil ve kategori sıralamayı etkiler.",
            )}
          </small>
        </section>
        <section className="labDetail">
          <div className="labSwitch">
            {stages.map((s, i) => (
              <button
                key={s}
                disabled={i > step}
                aria-pressed={step === i}
                onClick={() => go(i)}
              >
                {i + 1} · {s}
              </button>
            ))}
          </div>
          <h2>
            {chosen.name} <small>{chosen.platform}</small>
          </h2>
          {step === 0 ? (
            <>
              <div className="graph">
                <small>
                  {t("Seven sample observations", "Yedi örnek ölçüm")}
                </small>
                <b>
                  {chosen.avg} {t("avg. viewers", "ort. izleyici")}
                </b>
                <div>
                  {chosen.series.map((v, i) => (
                    <span
                      key={i}
                      data-n={v}
                      aria-label={String(v)}
                      style={{
                        height: (v / Math.max(...chosen.series)) * 78 + "%",
                      }}
                    />
                  ))}
                </div>
              </div>
              <b>
                {t("Fit score", "Uyum puanı")} · {chosen.score}/100
              </b>
              <p>
                {chosen.reasons
                  .filter((x) => x !== "Country")
                  .map(local)
                  .join(" · ")}
              </p>
              {chosen.missing.length > 0 && (
                <p className="labAlert">
                  {t("Mismatch", "Uyuşmayan kriterler")} —{" "}
                  {chosen.missing.map(local).join(", ")}
                </p>
              )}
              <small>
                {t(
                  "The score weights matching criteria. It does not predict sales. All countries included.",
                  "Puan, kriterlerin ağırlıklı uyumunu gösterir. Satış tahmini yapmaz. Tüm ülkeler dahil.",
                )}
              </small>
            </>
          ) : step === 1 ? (
            <>
              <h3>
                <FileText /> {t("Sample offer", "Örnek teklif")} · ${b.fee}
              </h3>
              <p>
                {t(
                  "One 60-second live headset demo on ",
                  "60 saniyelik tek canlı kulaklık tanıtımı · ",
                )}
                {chosen.platform} · {lang(b.language)} · {local(b.category)}
              </p>
              <p>
                {t(
                  "Show the product, disclose the partnership and share the campaign link in chat. Submit a clip with a timestamp for review.",
                  "Ürünü göster, sponsorluğu belirt ve kampanya bağlantısını sohbette paylaş. İnceleme için zaman damgalı bir klip sun.",
                )}
              </p>
              <small>
                {t(
                  "Preview only. The next step assumes both sides agree and the brand approves the clip.",
                  "Önizleme. Sonraki adım tarafların anlaştığı ve markanın klibi onayladığı bir senaryoyu gösterir.",
                )}
              </small>
            </>
          ) : (
            <>
              <h3>
                <CircleCheck />{" "}
                {t("Sample delivery approved", "Örnek teslimat onaylandı")}
              </h3>
              <p>
                {t(
                  "Live demo · 60 seconds · 1 clip",
                  "Canlı tanıtım · 60 saniye · 1 klip",
                )}
              </p>
              <b>
                {viewers}{" "}
                {t("avg. concurrent viewers", "ortalama eşzamanlı izleyici")}
              </b>
              <p>
                {t(
                  "Assuming the last three observations fall within the promotion, rounded to the nearest viewer.",
                  "Tanıtımın son üç ölçümü kapsadığı varsayıldı. Ortalama en yakın tam sayıya yuvarlandı.",
                )}{" "}
                ({views.join(" + ")}) / 3
              </p>
              <small>
                {t(
                  "This does not measure unique reach, purchases or revenue. No money moved.",
                  "Tekil erişim, satış veya gelir ölçülmedi. Para transferi yapılmadı.",
                )}
              </small>
            </>
          )}
          {step < 2 ? (
            chosen.ok && (
              <button className="btn primary" onClick={() => go(step + 1)}>
                {step
                  ? t("See sample report", "Örnek raporu gör")
                  : t("Preview offer", "Teklifi önizle")}
                <ArrowRight />
              </button>
            )
          ) : (
            <a
              className="btn primary"
              href={signed ? "/hub" : "/access?mode=register&role=brand"}
            >
              {signed
                ? t("Workspace", "Panelim")
                : t("Join as a brand", "Marka olarak katıl")}
              <ArrowRight />
            </a>
          )}
        </section>
      </div>
    </div>
  );
}

export function CreatorDemo({ tr, signed }: { tr: boolean; signed: boolean }) {
  const spText = useLocaleText(false);
  const t = spText;
  const [index, select] = useState(0),
    [selection, pick] = useState(-1),
    [preview, show] = useState(false),
    [counter, setCounter] = useState(0);
  const p = pool[index],
    avg = Math.round(p.series.reduce((n, v) => n + v) / p.series.length);
  const campaigns = [
    {
      title: t("Headset launch", "Kulaklık lansmanı"),
      category: "Gaming",
      platform: "Kick",
      language: "tr",
      minimum: 100,
      fee: 400,
      task: t(
        "Show the headset for 60 seconds and share a timestamped clip.",
        "Kulaklığı 60 saniye tanıt ve zaman damgalı bir klip paylaş.",
      ),
    },
    {
      title: t("Studio session", "Stüdyo buluşması"),
      category: "Music",
      platform: "Kick",
      language: "tr",
      minimum: 150,
      fee: 320,
      task: t(
        "Play a short set and demonstrate the microphone. Deliver a two-minute clip.",
        "Kısa bir performansta mikrofonu tanıt. İki dakikalık bir klip teslim et.",
      ),
    },
    {
      title: t("Keyboard showcase", "Klavye tanıtımı"),
      category: "Gaming",
      platform: "Kick",
      language: "en",
      minimum: 500,
      fee: 650,
      task: t(
        "Compare two switch types on stream and provide a clip.",
        "Yayında iki tuş tipini karşılaştır ve klip paylaş.",
      ),
    },
    {
      title: t("Audio workshop", "Ses atölyesi"),
      category: "Music",
      platform: "Kick",
      language: "en",
      minimum: 800,
      fee: 900,
      task: t(
        "Demonstrate an audio interface live and submit the recording link.",
        "Ses kartını canlı yayında tanıt ve kayıt bağlantısını paylaş.",
      ),
    },
  ] as const;
  const ranked = campaigns
    .map((c, id) => {
      const m = match(
        {
          ...c,
          goal: c.title,
          country: "*",
          audience: "*",
          assets: "",
          conditions: "Live",
          deliverables: c.task,
          format: "Product",
        },
        {
          categories: p.category,
          languages: p.languages,
          platform: p.platform,
          channel: "https://kick.com/" + p.name,
          available: "yes",
          minFee: String(p.fee),
        },
        "*",
        avg,
        { fee: String(c.fee * 100) },
      );
      return { ...m, ...c, id, ok: m.eligible && m.preferred };
    })
    .sort(
      (a, b) =>
        Number(b.ok) - Number(a.ok) ||
        Number(b.eligible) - Number(a.eligible) ||
        b.score - a.score,
    );
  const current = ranked.find((x) => x.id === selection) || ranked[0];
  const reset = () => {
    pick(-1);
    show(false);
    setCounter(0);
  };
  return (
    <div className="wrap lab creatorLab">
      <div className="labTitle">
        <div>
          <strong>
            STREAMERSPOINT　/　{t("CREATOR DEMO", "YAYINCI DEMOSU")}
          </strong>
          <h1>
            {t(
              "Which brief fits your stream?",
              "Yayınına hangi kampanya uygun?",
            )}
          </h1>
          <p>
            {t(
              "Pick a fictional channel, review the terms and try a counteroffer. No application or payment is sent.",
              "Örnek bir kanal seç, koşulları incele ve karşı teklifi dene. Tüm veriler kurgusal. Başvuru veya ödeme gönderilmez.",
            )}
          </p>
        </div>
        <button
          onClick={() => {
            select(0);
            reset();
          }}
        >
          <RotateCcw />
          {t("Reset", "Sıfırla")}
        </button>
      </div>
      <div className="labGrid">
        <section>
          <h2>
            <Radio />
            {t("Your channel", "Kanalın")}
          </h2>
          {pool.map((item, i) => (
            <button
              key={item.name}
              className="candidate"
              aria-pressed={index === i}
              onClick={() => {
                select(i);
                reset();
              }}
            >
              <span style={{ background: item.color }}>
                {item.name.match(/[A-Z]/g)}
              </span>
              <div>
                <b>{item.name}</b>
                <small>
                  {item.platform} · {t(item.category, labels[item.category])}
                </small>
                <small>
                  {item.languages.toUpperCase().replace(",", " / ")}
                </small>
              </div>
              <div />
            </button>
          ))}
          <small>
            {t(
              "The average uses seven sample readings. Your fee preference affects the shortlist.",
              "Ortalama yedi örnek ölçümden hesaplanır. Ücret tercihin öneri sırasını etkiler.",
            )}
          </small>
        </section>
        <section>
          <h2>
            <SlidersHorizontal />
            {t("Campaigns", "Kampanyalar")}
          </h2>
          {ranked.map((c) => (
            <button
              className="candidate"
              key={c.id}
              aria-pressed={current.id === c.id}
              onClick={() => {
                pick(c.id);
                show(false);
                setCounter(0);
              }}
            >
              <div>
                <b>{c.title}</b>
                <small>
                  {c.platform} · {c.language.toUpperCase()} · ${c.fee}
                </small>
                <small>
                  {c.ok
                    ? t("Meets requirements", "Koşullara uygun")
                    : c.eligible
                      ? t("Below your fee", "Ücret tercihinin altında")
                      : t("Requirements unmet", "Koşullar sağlanmıyor")}
                </small>
              </div>
              <div>{c.eligible && <b>{c.score}/100</b>}</div>
            </button>
          ))}
          <small>
            {t(
              "Fit is based on platform, language, topic, availability, viewer threshold and fee. It cannot guarantee acceptance.",
              "Uyum puanı platform, dil, kategori, müsaitlik, izleyici eşiği ve ücret gibi kriterlere dayanır. Kabul garantisi vermez.",
            )}
          </small>
        </section>
        <section className="labDetail" aria-live="polite">
          <strong>
            {preview
              ? t("OFFER PREVIEW", "TEKLİF ÖNİZLEMESİ")
              : t("BRIEF", "KAMPANYA KOŞULLARI")}
          </strong>
          <h2>{current.title}</h2>
          <p>{current.task}</p>
          <div className="briefFacts">
            <span>
              {t("Channel", "Kanal")}
              <b>{p.name}</b>
            </span>
            <span>
              {t("Avg. / required", "Ort. / gereken")}
              <b>
                {avg} / {current.minimum}
              </b>
            </span>
            <span>
              {t("Your minimum", "Taban ücretin")}
              <b>${p.fee}</b>
            </span>
            <span>
              {t("Offer", "Teklif")}
              <b>${current.fee}</b>
            </span>
          </div>
          {current.missing.length > 0 && (
            <p className="labAlert">
              {t("Mismatch", "Uyuşmayan kriterler")} ·{" "}
              {current.missing.map((v) => t(v, labels[v] || v)).join(", ")}
            </p>
          )}
          {!current.eligible ? (
            <small>
              {t(
                "Choose a campaign that fits your platform and viewer count.",
                "Platform ve izleyici koşullarına uygun bir kampanya seç.",
              )}
            </small>
          ) : !preview ? (
            <button
              className="btn primary"
              onClick={() => {
                setCounter(Math.max(current.fee, p.fee));
                show(true);
              }}
            >
              {t("Try a counteroffer", "Karşı teklif dene")}
              <ArrowRight />
            </button>
          ) : (
            <>
              <label>
                <span>
                  {t("Your proposal", "Önerdiğin ücret")}
                  <b>${counter}</b>
                </span>
                <input
                  type="range"
                  min={p.fee}
                  max={1200}
                  step={10}
                  value={counter}
                  onChange={(e) => setCounter(Number(e.target.value))}
                />
              </label>
              <small>
                {t("Difference from the offer", "İlk teklifle fark")} ·{" "}
                {counter >= current.fee ? "+" : "−"}$
                {Math.abs(counter - current.fee)}
              </small>
              <button className="link" onClick={() => show(false)}>
                {t("Back to brief", "Koşullara dön")}
              </button>
              <a
                className="btn primary"
                href={signed ? "/hub" : "/access?mode=register&role=creator"}
              >
                {signed
                  ? t("Workspace", "Panelim")
                  : t("Join as a creator", "Yayıncı olarak katıl")}
                <ArrowRight />
              </a>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
