"use client";
import { useText as useLocaleText } from "@/app/language";
import { useState } from "react";
import { Copy, Check } from "lucide-react";
export function Share({ path, tr }: { path: string; tr: boolean }) {
  const spText = useLocaleText(false);
  const [state, set] = useState("");
  return (
    <span className="shareTool">
      <button
        className="btn"
        type="button"
        onClick={async () => {
          const url = new URL(path, location.origin).href;
          try {
            await navigator.clipboard.writeText(url);
            set("ok");
            setTimeout(() => set(""), 2400);
          } catch {
            set(url);
          }
        }}
      >
        {state === "ok" ? (
          <>
            <Check />
            {spText("Copied", "Kopyalandı")}
          </>
        ) : (
          <>
            <Copy />
            {spText("Copy link", "Bağlantıyı kopyala")}
          </>
        )}
      </button>
      {state && state !== "ok" && (
        <input
          readOnly
          onFocus={(e) => e.currentTarget.select()}
          value={state}
        />
      )}
    </span>
  );
}
