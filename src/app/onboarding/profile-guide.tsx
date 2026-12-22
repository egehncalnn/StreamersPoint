"use client";
import { useText as useLocaleText } from "@/app/language";
import { useRef, useState, useEffect } from "react";
import { ArrowDown, Check } from "lucide-react";
export function ProfileGuide({ tr, kind }: { tr: boolean; kind: string }) {
  const spText = useLocaleText(false);
  const box = useRef<HTMLDivElement>(null);
  const t = spText;
  const [progress, update] = useState([0, 0]);
  function scan() {
    const form = box.current?.closest("form");
    const fields = Array.from(
      form?.querySelectorAll<
        HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
      >(":is(input,select,textarea)[required]:enabled") || [],
    );
    const missing = fields.filter((f) => !f.value.trim() || !f.validity.valid);
    return { fields, missing };
  }
  useEffect(() => {
    const form = box.current?.closest("form");
    const refresh = () => {
      const { fields, missing } = scan();
      update([fields.length - missing.length, fields.length]);
    };
    refresh();
    form?.addEventListener("input", refresh);
    form?.addEventListener("change", refresh);
    const observer = new MutationObserver(refresh);
    const grid = form?.querySelector(".two");
    if (grid) observer.observe(grid, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      form?.removeEventListener("input", refresh);
      form?.removeEventListener("change", refresh);
    };
  }, [kind]);
  const [done, total] = progress;
  const next = () => {
    const target =
      scan().missing[0] ||
      box.current
        ?.closest("form")
        ?.querySelector<HTMLButtonElement>("button.primary");
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: "center" });
  };
  return (
    <div className="guide16" ref={box}>
      <div>
        <b>
          {kind === "creator"
            ? t("Your channel and audience", "Kanalın ve kitlen")
            : kind === "brand"
              ? t("Your company and goals", "Şirketin ve hedeflerin")
              : t("Your agency and services", "Ajansın ve hizmetlerin")}
        </b>
        <small>
          {t("Required fields", "Zorunlu alanlar")} · {done}/{total}
        </small>
      </div>
      <progress
        value={done}
        max={total || 1}
        aria-label={t("Required fields", "Zorunlu alanlar")}
      />
      <button type="button" className="row" onClick={next}>
        {done === total && total ? (
          <>
            <Check />
            {t("Review and save", "Kontrol et ve kaydet")}
          </>
        ) : (
          <>
            <ArrowDown />
            {t("Next required field", "Sıradaki zorunlu alan")}
          </>
        )}
      </button>
    </div>
  );
}
