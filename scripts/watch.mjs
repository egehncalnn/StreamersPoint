import { parseEnv } from "node:util";
import {
  readFileSync,
  writeFileSync,
  existsSync,
  renameSync,
  mkdirSync,
} from "node:fs";
import { pathToFileURL } from "node:url";

export async function probe(root, get = fetch) {
  for (const part of ["", "/kick"]) {
    try {
      const response = await get(new URL("/api/health" + part, root), {
        redirect: "error",
        signal: AbortSignal.timeout(10000),
        cache: "no-store",
      });
      const data = await response.json();
      if (
        response.ok &&
        data.ready === true &&
        (part || data.service === "StreamersPoint")
      )
        continue;
    } catch {}
    return part ? "kick" : "site";
  }
  return "ok";
}
export function transition(previous, status) {
  const active = previous.active || "ok";
  const confirmed = status === "ok" || previous.last === status;
  return {
    last: status,
    active: confirmed ? status : active,
    notify: confirmed && active !== status,
  };
}
async function main() {
  const { WATCH_URL, SMTP_URL, MAIL_FROM, ALERT_TO } = parseEnv(
    readFileSync(".env.watch", "utf8"),
  );
  const root = new URL(WATCH_URL);
  if (
    root.protocol !== "https:" ||
    root.username ||
    root.password ||
    !MAIL_FROM ||
    !ALERT_TO ||
    new URL(SMTP_URL).protocol !== "smtps:" ||
    new URL(SMTP_URL).search
  )
    throw Error();
  mkdirSync(".local", { recursive: true, mode: 0o700 });
  const path = ".local/watch.json";
  const state = transition(
    existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : {},
    await probe(root),
  );
  if (state.notify) {
    const label = {
      site: "Site yanıt vermiyor",
      kick: "Kick ölçümleri aksıyor",
      ok: "Hizmetler düzeldi",
    }[state.active];
    const { default: nodemailer } = await import("nodemailer");
    const result = await nodemailer
      .createTransport(SMTP_URL, {
        requireTLS: true,
        connectionTimeout: 10000,
        socketTimeout: 15000,
      })
      .sendMail({
        from: MAIL_FROM,
        to: ALERT_TO,
        subject: "StreamersPoint · " + label,
        text: [root.origin, label, new Date().toISOString()].join("\n"),
      });
    if (!result.accepted.length) throw Error();
  }
  writeFileSync(path + ".tmp", JSON.stringify(state), { mode: 0o600 });
  renameSync(path + ".tmp", path);
  console.log(state.last);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  main().catch(() => {
    console.error(
      "İzleme başarısız. Ayarları, dosya izinlerini ve SMTP bağlantısını kontrol edin.",
    );
    process.exitCode = 1;
  });
