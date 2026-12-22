"use client";
import { useText as useLocaleText } from "@/app/language";
import { useEffect, useState } from "react";
type Prompt = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: string }>;
};
let pending: Prompt | null = null;
export function Register() {
  useEffect(() => {
    if ("serviceWorker" in navigator && window.isSecureContext)
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    const on = (e: Event) => {
      e.preventDefault();
      pending = e as Prompt;
      window.dispatchEvent(new Event("spinstall"));
    };
    window.addEventListener("beforeinstallprompt", on);
    return () => window.removeEventListener("beforeinstallprompt", on);
  }, []);
  return null;
}
export function Install({ tr }: { tr: boolean }) {
  const spText = useLocaleText(false);
  const [available, set] = useState(false),
    [done, mark] = useState(false);
  useEffect(() => {
    const refresh = () => set(!!pending);
    refresh();
    mark(matchMedia("(display-mode: standalone)").matches);
    window.addEventListener("spinstall", refresh);
    return () => window.removeEventListener("spinstall", refresh);
  }, []);
  return (
    <section className="sheet stack">
      <b>StreamersPoint · {spText("Mobile app", "Mobil uygulama")}</b>
      {done ? (
        <span>{spText("Running as an app.", "Uygulama modundasın.")}</span>
      ) : available ? (
        <button
          type="button"
          className="btn primary"
          onClick={async () => {
            const e = pending;
            if (e) {
              pending = null;
              set(false);
              await e.prompt();
              mark((await e.userChoice).outcome === "accepted");
            }
          }}
        >
          {spText("Install app", "Uygulamayı yükle")}
        </button>
      ) : (
        <small>
          {spText(
            "Use Add to Home Screen or Install in a supported browser. On iPhone use Share. Phone access needs the site hosted over HTTPS.",
            "Desteklenen tarayıcıda menüden Ana ekrana ekle veya Uygulamayı yükle seçeneğini kullan. iPhone’da Paylaş menüsünü aç. Telefonda erişim için site HTTPS adresinde yayında olmalı.",
          )}
        </small>
      )}
    </section>
  );
}
