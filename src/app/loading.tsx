"use client";
import { useText } from "./language";
export default function Loading() {
  const t = useText(false);
  return (
    <div className="spWait" role="status">
      <img alt="" width="58" height="58" src="/sp.jpg" />
      <strong>StreamersPoint</strong>
      <span>{t("Loading your page…", "Sayfa yükleniyor…")}</span>
      <div className="spLoad" />
    </div>
  );
}
