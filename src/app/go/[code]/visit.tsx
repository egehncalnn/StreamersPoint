"use client";
import { useText as useLocaleText } from "@/app/language";
import { useEffect, useRef } from "react";
export function Visit({
  code,
  link,
  tr,
}: {
  code: string;
  link: string;
  tr: boolean;
}) {
  const spText = useLocaleText(false);
  const sent = useRef(false);
  const count = (event: string) => {
    void fetch("/api/engagement", {
      method: "POST",
      body: code + " " + event,
      keepalive: true,
      credentials: "omit",
    }).catch(() => {});
  };
  useEffect(() => {
    if (!sent.current) {
      sent.current = true;
      count("visit");
    }
  }, [code]);
  return (
    <a
      className="btn primary"
      rel="noreferrer"
      onClick={() => count("click")}
      href={link}
    >
      {spText("Continue to brand", "Marka sitesine git")} ↗
    </a>
  );
}
