"use client";
import { useText as useLocaleText } from "@/app/language";
import { useState } from "react";
import { ArrowUpRight, Check, MessageSquareText } from "lucide-react";
import { allowedTasks, results, reasons, type Answer } from "@/lib/trial";
export function Trial({
  tr,
  role,
  initial,
}: {
  tr: boolean;
  role: string;
  initial: Answer[];
}) {
  const spText = useLocaleText(false);
  const t = spText;
  const list = allowedTasks(role);
  const [answers, set] = useState(initial),
    [busy, lock] = useState(""),
    [notice, say] = useState(""),
    [bad, error] = useState(false);
  const [choices, choose] = useState<Record<string, Answer>>(() =>
    Object.fromEntries(initial.map((v) => [v.task, v])),
  );
  async function submit(v: Answer, remove = false) {
    lock(v.task);
    say("");
    error(false);
    try {
      const r = await fetch("/api/trial", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          remove
            ? { action: "remove", task: v.task }
            : { action: "save", ...v },
        ),
      });
      if (!r.ok || !(await r.json()).ok) throw Error();
      set((prev) => [
        ...prev.filter((a) => a.task !== v.task),
        ...(remove ? [] : [v]),
      ]);
      if (remove)
        choose((old) => {
          const copy = { ...old };
          delete copy[v.task];
          return copy;
        });
      say(
        remove
          ? t("Response removed", "Yanıt silindi")
          : t("Response saved", "Yanıt kaydedildi"),
      );
    } catch {
      error(true);
      say(t("Could not save. Try again.", "Kaydedilemedi. Tekrar dene."));
    } finally {
      lock("");
    }
  }
  return (
    <div className="stack trial17">
      <section className="sheet stack">
        <div className="row split">
          <b className="row">
            <MessageSquareText />
            {t("Pilot tasks", "Pilot görevleri")}
          </b>
          <b>
            {answers.length} / {list.length}
          </b>
        </div>
        <progress
          aria-label={t("Responses", "Yanıtlar")}
          max={list.length}
          value={answers.length}
        />
        <small>
          {t(
            "Try a task and come back to rate it. Responses are optional, linked to your account and shown to admins as totals. Update or remove them here. Your score is unaffected.",
            "Bir görevi dene, ardından buraya dönüp değerlendir. Yanıtların isteğe bağlıdır, hesabına kaydedilir ve yöneticiye toplu gösterilir. Buradan değiştirebilir veya silebilirsin. Puanın etkilenmez.",
          )}
        </small>
      </section>
      {list.map(([key, , en, tu, path], i) => {
        const saved = answers.find((v) => v.task === key),
          v = choices[key];
        return (
          <section className="sheet stack" key={key}>
            <div className="row split">
              <b className="row">
                {saved ? <Check /> : "0" + (i + 1)} {t(en, tu)}
              </b>
              <a
                className="link row"
                target="_blank"
                rel="noopener"
                href={path}
              >
                {t("Try task", "Görevi aç")}
                <ArrowUpRight />
              </a>
            </div>
            <div className="trialButtons" role="group" aria-label={t(en, tu)}>
              {(Object.keys(results) as Answer["result"][]).map((k) => (
                <button
                  key={k}
                  disabled={!!busy}
                  className="btn"
                  aria-pressed={v?.result === k}
                  onClick={() => {
                    say("");
                    choose({
                      ...choices,
                      [key]: {
                        task: key,
                        result: k,
                        reason: k === "alone" ? "none" : v?.reason || "none",
                      },
                    });
                  }}
                >
                  {t(results[k][0], results[k][1])}
                </button>
              ))}
            </div>
            {v && v.result !== "alone" && (
              <label>
                {t("Main obstacle", "En büyük engel")}
                <select
                  disabled={!!busy}
                  value={v.reason}
                  onChange={(e) =>
                    choose({
                      ...choices,
                      [key]: {
                        ...v,
                        reason: e.target.value as Answer["reason"],
                      },
                    })
                  }
                >
                  <option value="none" disabled>
                    {t("Choose a reason", "Neden seç")}
                  </option>
                  {(Object.keys(reasons) as Answer["reason"][])
                    .filter((k) => k !== "none")
                    .map((k) => (
                      <option key={k} value={k}>
                        {t(reasons[k][0], reasons[k][1])}
                      </option>
                    ))}
                </select>
              </label>
            )}
            {v && (
              <div className="row">
                {saved && (
                  <small>
                    {t("Saved", "Kayıtlı")} ·{" "}
                    {t(results[saved.result][0], results[saved.result][1])}{" "}
                    {saved.reason !== "none" &&
                      " · " +
                        t(reasons[saved.reason][0], reasons[saved.reason][1])}
                  </small>
                )}
                <button
                  className="btn primary saveTrial"
                  disabled={
                    !!busy ||
                    (v.result !== "alone" && v.reason === "none") ||
                    (saved?.result === v.result && saved?.reason === v.reason)
                  }
                  onClick={() => submit(v)}
                >
                  {busy === key ? "…" : t("Save", "Kaydet")}
                </button>
                {saved && (
                  <button disabled={!!busy} onClick={() => submit(v, true)}>
                    {t("Remove response", "Yanıtı sil")}
                  </button>
                )}
              </div>
            )}
          </section>
        );
      })}
      {notice && (
        <div className={bad ? "error" : "success"} role="status">
          {notice}
        </div>
      )}
      <a href="/hub?tab=support" className="link">
        {t(
          "Need a reply? Open a support ticket",
          "Yanıt almak için destek talebi aç",
        )}{" "}
        →
      </a>
    </div>
  );
}
