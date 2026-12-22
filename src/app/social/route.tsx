import { translator } from "@/lib/languages";
import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
export async function GET(request: Request) {
  const t = translator(new URL(request.url).searchParams.get("lang") || "en");
  const img = (
    await readFile(join(process.cwd(), "public", "sp.jpg"))
  ).toString("base64");
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        alignItems: "center",
        width: "100%",
        height: "100%",
        background: "linear-gradient(120deg,#0c0916,#201437 70%,#532e86)",
        padding: 75,
        color: "white",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", width: 720 }}>
        <div style={{ display: "flex", fontSize: 41, marginBottom: 72 }}>
          StreamersPoint
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 77,
            letterSpacing: -4,
            lineHeight: 1.08,
          }}
        >
          {t("Go live. Go global.", "Yayınınla dünyaya açıl.")}
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 30,
            marginTop: 42,
            color: "#d3c1ff",
          }}
        >
          {t("Kick creators × Brands", "Kick yayıncıları × Markalar")}
        </div>
      </div>
      <img
        width={310}
        height={310}
        src={"data:image/jpeg;base64," + img}
        style={{ borderRadius: 155 }}
      />
    </div>,
    { width: 1200, height: 630 },
  );
}
