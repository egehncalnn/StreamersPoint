import { workbook } from "@/lib/workbook";
import { performance } from "@/lib/campaign-data";
import { z } from "zod";
import { splitUSD } from "@/lib/fees";
import { access } from "@/lib/access";
import { deals } from "@/app/hub/queries";
export async function GET(req: Request) {
  const a = await access();
  if (a?.role !== "brand") return new Response(null, { status: 403 });
  const q = new URL(req.url).searchParams,
    cid = q.get("id"),
    days = Number(q.get("days"));
  if (!z.uuid().safeParse(cid).success || !cid)
    return new Response(null, { status: 400 });
  const metrics = new Map(
    (
      await performance(
        a.user.id,
        cid,
        [7, 30, 90, 365].includes(days) ? days : null,
      )
    ).map((x) => [x.deal, x]),
  );
  const list = (await deals(a.user.id)).filter(
    (d) => d.campaign === new URL(req.url).searchParams.get("id"),
  );
  const data = [
    [
      "Creator",
      "Status",
      "USD cents",
      "Sandbox paid UTC",
      "Rate bps",
      "Fee cents",
      "Creator net cents",
      "Test status",
      "Average",
      "Peak",
      "Samples",
      "Streams",
      "Page views",
      "Clicks",
      "Signed",
      "Delivery approved",
      "Measured days UTC",
      "Last live sample UTC",
      "Window days",
    ],
    ...list.map((d) => [
      d.handle,
      d.state,
      d.cents ?? "",
      d.paid ? new Date(d.paid).toISOString() : "",
      d.gross ? String(d.commission) : "",
      d.cents ? String(splitUSD(d.cents, d.commission).fee) : "",
      d.cents ? String(splitUSD(d.cents, d.commission).net) : "",
      d.refunded
        ? "refunded"
        : d.voided
          ? "void"
          : d.claim
            ? "held"
            : d.paid
              ? "paid"
              : d.funded
                ? "reserved"
                : d.cents
                  ? "pending"
                  : "",
      metrics.get(d.id)?.avgview ?? "",
      metrics.get(d.id)?.peak ?? "",
      metrics.get(d.id)?.samples ?? "",
      metrics.get(d.id)?.streams ?? "",
      metrics.get(d.id)?.visits ?? "",
      metrics.get(d.id)?.clicks ?? "",
      d.accepted ? "yes" : "no",
      d.approved ? "yes" : "no",
      metrics.get(d.id)?.active_days ?? "",
      metrics.get(d.id)?.observed
        ? new Date(String(metrics.get(d.id)?.observed)).toISOString()
        : "",
      [7, 30, 90, 365].includes(days) ? days : "all",
    ]),
  ];
  if (q.get("format") === "xlsx")
    return new Response(
      workbook(
        data.map((row, i) =>
          row.map((v, k) =>
            i && [2, 4, 5, 6].includes(k) && v !== "" ? Number(v) : v,
          ),
        ),
      ),
      {
        headers: {
          "Content-Type":
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "Content-Disposition": "attachment; filename=campaign.xlsx",
          "Cache-Control": "private, no-store",
        },
      },
    );
  const csv = data
    .map((row) =>
      row
        .map(
          (v) =>
            '"' +
            String(v)
              .replace(/^[\s\uFEFF]*[=+@-]/, "'$&")
              .replaceAll('"', '""') +
            '"',
        )
        .join(","),
    )
    .join("\r\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv;charset=utf-8",
      "Content-Disposition": 'attachment; filename="campaign.csv"',
      "Cache-Control": "no-store",
    },
  });
}
