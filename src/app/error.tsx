"use client";
import { useText } from "./language";
export default function ErrorView({ reset }: { reset: () => void }) {
  const t = useText(false);
  return (
    <div role="alert" className="spWait">
      <img alt="" width="58" height="58" src="/sp.jpg" />
      <h2>{t("We couldn’t load this page", "Sayfa yüklenemedi")}</h2>
      <button type="button" className="btn primary" onClick={reset}>
        <span>{t("Retry", "Tekrar dene")}</span>
      </button>
      <a className="link" href="/help">
        <span>{t("Help center", "Yardım merkezi")}</span>
      </a>
    </div>
  );
}
