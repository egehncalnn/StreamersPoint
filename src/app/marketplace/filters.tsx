"use client";
import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
export function DirectoryFilters({ children }: { children: ReactNode }) {
  const router = useRouter(),
    [busy, start] = useTransition();
  const [invalid, mark] = useState(false);
  function update(form: HTMLFormElement, reset = false) {
    const data = new FormData(form);
    const url = new URLSearchParams();
    for (const [key, v] of data)
      if (
        typeof v === "string" &&
        v.trim() &&
        (!reset || ["compare", "brief"].includes(key))
      )
        url.set(key, v.trim());
    if (
      !reset &&
      url.has("min") &&
      url.has("max") &&
      Number(url.get("min")) > Number(url.get("max"))
    ) {
      mark(true);
      form.querySelector("details")?.setAttribute("open", "");
      form.querySelector<HTMLInputElement>("[name=max]")?.focus();
      return;
    }
    mark(false);
    start(() =>
      router.replace("/marketplace" + (url.size ? "?" + url : ""), {
        scroll: false,
      }),
    );
  }
  return (
    <form
      id="creatorFilters"
      aria-busy={busy}
      data-invalid={invalid}
      onChange={(e) => {
        const el = e.target;
        if (!(
          el instanceof HTMLInputElement || el instanceof HTMLSelectElement
        ))
          return;
        if (el.name === "min" || el.name === "max") mark(false);
        if (el.type === "checkbox" || el.name === "sort")
          e.currentTarget.requestSubmit();
      }}
      onClick={(e) => {
        const el = (e.target as HTMLElement).closest("[data-clear]");
        if (el) {
          e.preventDefault();
          e.currentTarget.reset();
          update(e.currentTarget, true);
        }
      }}
      onSubmit={(e) => {
        e.preventDefault();
        update(e.currentTarget);
      }}
    >
      {children}
    </form>
  );
}
