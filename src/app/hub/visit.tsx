"use client";
import { useEffect } from "react";
export function Visit() {
  useEffect(() => {
    let last = "",
      active = false;
    async function log() {
      const day = new Date().toISOString().slice(0, 10);
      if (document.visibilityState !== "visible" || last === day || active)
        return;
      active = true;
      try {
        if ((await fetch("/api/visit", { method: "POST" })).ok) last = day;
      } catch {
      } finally {
        active = false;
      }
    }
    void log();
    document.addEventListener("visibilitychange", log);
    const timer = setInterval(log, 600000);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", log);
    };
  }, []);
  return null;
}
