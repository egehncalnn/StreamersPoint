"use client";
import { useText as useLocaleText } from "@/app/language";
import { pitch } from "@/lib/pitch";
import { useRef, useState } from "react";
export function Pitch({ tr }: { tr: boolean }) {
  const spText = useLocaleText(false);
  const dialog = useRef<HTMLDialogElement>(null),
    [i, set] = useState(0);
  const slides = pitch(tr).map((pair) =>
    pair.map((line) => spText(line, line)),
  );
  const sample = ["", "measure", "passport", "compare"][i];
  const step = (d: number) =>
    set((x) => Math.min(slides.length - 1, Math.max(0, x + d)));
  return (
    <>
      <button
        className="btn primary"
        onClick={() => {
          set(0);
          dialog.current?.showModal();
        }}
      >
        {spText("Open investor presentation", "Yatırımcı sunumunu aç")}
      </button>
      <dialog
        ref={dialog}
        className="spPitch"
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") step(1);
          if (e.key === "ArrowLeft") step(-1);
        }}
      >
        <div className="row split">
          <small>
            {i + 1} / {slides.length}
          </small>
          <button className="btn" onClick={() => dialog.current?.close()}>
            {spText("Close", "Kapat")} ×
          </button>
        </div>
        <section aria-live="polite" data-cover={i === 0}>
          <div>
            <h2>{slides[i][0]}</h2>
            <p>{slides[i][1]}</p>
          </div>
          {!i && <img src="/sp.jpg" alt="" />}
          {sample && (
            <figure>
              <img
                src={"/sample-" + sample + ".png"}
                alt={spText(
                  "Product screen with Turkish sample data",
                  "Test ortamından ürün ekranı",
                )}
              />
              <figcaption>
                {spText(
                  "Product preview · Turkish test data",
                  "Ürün örneği · Test verileri",
                )}
              </figcaption>
            </figure>
          )}
        </section>
        <div className="row split">
          <button className="btn" disabled={!i} onClick={() => step(-1)}>
            ← {spText("Previous", "Önceki")}
          </button>
          <button
            className="btn primary"
            onClick={() =>
              i === slides.length - 1 ? dialog.current?.close() : step(1)
            }
          >
            {i === slides.length - 1
              ? spText("Finish", "Bitir")
              : spText("Next", "Sonraki")}{" "}
            →
          </button>
        </div>
      </dialog>
    </>
  );
}
