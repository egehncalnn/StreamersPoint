import type { ReactNode } from "react";
export type T = (en: string, tr: string) => string;
export function Form({
  op,
  label,
  back = "/hub",
  children,
  fields = {},
}: {
  op: string;
  label: string;
  back?: string;
  children?: ReactNode;
  fields?: Record<string, string>;
}) {
  return (
    <form
      method="post"
      encType="multipart/form-data"
      action="/api/network"
      className={children ? "stack mini" : "inline"}
    >
      {Object.entries({ op, back, ...fields }).map(([k, v]) => (
        <input type="hidden" key={k} name={k} value={v} />
      ))}
      {children}
      {["message", "proof"].includes(op) && (
        <label>
          JPG / PNG / WebP · ≤ 2 MB
          <input
            name="image"
            type="file"
            accept="image/jpeg,image/png,image/webp"
          />
        </label>
      )}
      <button
        className={
          "btn " + (op === "decline" ? "danger" : children ? "primary" : "")
        }
      >
        {label}
      </button>
    </form>
  );
}
export function Note({ label }: { label: string }) {
  return (
    <label>
      {label}
      <textarea name="note" required maxLength={2400} />
    </label>
  );
}
