"use client";
import { useText as useLocaleText } from "@/app/language";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
export function Live({ interval = 8000 }: { interval?: number } = {}) {
  const r = useRouter();
  useEffect(() => {
    const timer = setInterval(() => {
      if (
        !document.hidden &&
        !document.querySelector("textarea:focus,input:focus")
      )
        r.refresh();
    }, interval);
    return () => clearInterval(timer);
  }, [r, interval]);
  return null;
}
export function Print({ tr }: { tr: boolean }) {
  const spText = useLocaleText(false);
  return (
    <button
      className="btn"
      type="button"
      onClick={(e) => {
        const node = e.currentTarget.closest(".document");
        node?.classList.add("printing");
        window.print();
        node?.classList.remove("printing");
      }}
    >
      {spText("Print / PDF", "Yazdır / PDF")}
    </button>
  );
}
