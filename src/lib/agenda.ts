import type { Campaign, Deal } from "../app/hub/queries";
export type EventRow = {
  id: string;
  day: string;
  title: string;
  kind: "deadline" | "delivery" | "review" | "start";
  href: string;
  partner: string;
};
export function agenda(
  cs: Campaign[],
  ds: Deal[],
  brand: boolean,
  today: string,
) {
  const rows: EventRow[] = [];
  if (brand)
    for (const c of cs) {
      if (c.held || !c.open || c.deadline < today) continue;
      rows.push({
        id: "apply-" + c.id,
        day: c.deadline,
        title: c.title,
        kind: "deadline",
        href: "/hub?tab=campaigns#campaign-" + c.id,
        partner: c.name,
      });
    }
  for (const d of ds) {
    if (
      !d.accepted ||
      !d.snapshot ||
      d.claim ||
      d.voided ||
      d.approved ||
      d.refunded ||
      d.paid ||
      !["accepted", "changes", "submitted", "active"].includes(d.state)
    )
      continue;
    const common = {
      title: d.title,
      href: "/hub?tab=deals&deal=" + d.id,
      partner: brand ? "@" + d.handle : d.name,
    };
    const from = d.snapshot.starts?.slice(0, 10),
      to = d.snapshot.ends?.slice(0, 10);
    if (!to) continue;
    if (from && from >= today && from !== to && !d.submitted)
      rows.push({ ...common, id: "start-" + d.id, day: from, kind: "start" });
    rows.push({
      ...common,
      id: "end-" + d.id,
      day: to,
      kind: d.state === "submitted" ? "review" : "delivery",
    });
  }
  return rows.sort(
    (a, b) => a.day.localeCompare(b.day) || a.title.localeCompare(b.title),
  );
}
export function formatTime(v: unknown, tr: boolean, zone: string, lang = "en") {
  const time = new Date(String(v));
  try {
    return (
      new Intl.DateTimeFormat(tr ? "tr-TR" : lang === "en" ? "en-GB" : lang, {
        dateStyle: "medium",
        timeStyle: "short",
        hourCycle: "h23",
        timeZone: zone,
      }).format(time) +
      " · " +
      zone
    );
  } catch {
    return time.toISOString().slice(0, 16).replace("T", " ") + " UTC";
  }
}
function fold(input: string) {
  let line = "",
    out = "";
  for (const ch of input) {
    if (new TextEncoder().encode(line + ch).length > 73) {
      out += line + "\r\n ";
      line = "";
    }
    line += ch;
  }
  return out + line;
}
export function calendar(
  rows: EventRow[],
  labels: Record<EventRow["kind"], string>,
  now = new Date(),
) {
  const escape = (v: string) =>
    v
      .replace(/\\/g, "\\\\")
      .replace(/[\r\n]+/g, " ")
      .replace(/[,;]/g, (s) => "\\" + s);
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//StreamersPoint//Schedule//EN",
    "CALSCALE:GREGORIAN",
    ...rows.flatMap((r) => {
      const next = new Date(r.day + "T00:00:00Z");
      next.setUTCDate(next.getUTCDate() + 1);
      const name = escape(labels[r.kind] + " · " + r.title + " · " + r.partner);
      return [
        "BEGIN:VEVENT",
        "UID:" + r.id + "@streamerspoint",
        "DTSTAMP:" + now.toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z",
        "DTSTART;VALUE=DATE:" + r.day.replaceAll("-", ""),
        "DTEND;VALUE=DATE:" +
          next.toISOString().slice(0, 10).replaceAll("-", ""),
        "SUMMARY:" + name,
        "BEGIN:VALARM",
        "ACTION:DISPLAY",
        "TRIGGER:-P1D",
        "DESCRIPTION:" + name,
        "END:VALARM",
        "END:VEVENT",
      ];
    }),
    "END:VCALENDAR",
    "",
  ]
    .map(fold)
    .join("\r\n");
}

export function difference(earlier?: number, latest?: number) {
  if (
    earlier == null ||
    latest == null ||
    earlier <= 0 ||
    !Number.isFinite(earlier) ||
    !Number.isFinite(latest)
  )
    return null;
  return ((latest - earlier) * 100) / earlier;
}
