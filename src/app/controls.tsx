"use client";
import { SelectLanguage, useText as useLocaleText } from "@/app/language";
import { Sun, Moon, Menu, X, LogOut } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { client } from "@/lib/client";
function change(key: string, value: string) {
  document.cookie = key + "=" + value + ";path=/;max-age=31536000;SameSite=Lax";
  if (key === "theme") document.documentElement.dataset.theme = value;
  else location.reload();
}
export function Controls({
  tr,
  light,
  lang,
}: {
  tr: boolean;
  light: boolean;
  lang: string;
}) {
  const spText = useLocaleText(false);
  const [day, set] = useState(light);
  return (
    <div className="row tools">
      <SelectLanguage compact />
      <button
        aria-label={spText("Switch theme", "Tema değiştir")}
        onClick={() => {
          change("theme", day ? "dark" : "light");
          set(!day);
        }}
      >
        {day ? <Moon /> : <Sun />}
      </button>
    </div>
  );
}
export function Mobile({ children }: { children: React.ReactNode }) {
  const translate = useLocaleText(false);
  const [open, set] = useState(false);
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => {
      if (!el.current?.contains(e.target as Node)) set(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        set(false);
        el.current?.querySelector("button")?.focus();
      }
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  return (
    <div
      className="mobile"
      ref={el}
      onBlur={(e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget))
          set(false);
      }}
    >
      <button
        aria-label={translate("Menu", "Menü")}
        aria-expanded={open}
        aria-controls={open ? "header-mobile" : undefined}
        onClick={() => set(!open)}
      >
        {open ? <X /> : <Menu />}
      </button>
      {open && (
        <nav id="header-mobile" onClick={() => set(false)}>
          {children}
        </nav>
      )}
    </div>
  );
}
export function Exit({ tr }: { tr: boolean }) {
  const spText = useLocaleText(false);
  return (
    <button
      className="btn"
      onClick={async () => {
        const r = await client.signOut();
        if (!r.error) location.assign("/");
        else alert(spText("Sign out failed", "Çıkış yapılamadı"));
      }}
    >
      <LogOut />
      {spText("Sign out", "Çıkış")}
    </button>
  );
}
