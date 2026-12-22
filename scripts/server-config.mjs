import { randomBytes } from "node:crypto";
import { isIP } from "node:net";
export function newServer() {
  const key = () => randomBytes(48).toString("hex");
  return [
    "SP_HOST=",
    "SP_DB_OWNER=" + key(),
    "SP_DB_PASSWORD=" + key(),
    "BETTER_AUTH_SECRET=" + key(),
    "SP_PRIVATE_BETA=1",
    "SP_FINANCE_FREEZE=1",
    "SP_PILOT_EMAILS=",
    "CONTACT_EMAIL=",
    "MAIL_FROM=",
    "SMTP_URL=",
    "KICK_CLIENT_ID=",
    "KICK_CLIENT_SECRET=",
    "",
  ].join("\n");
}
export function validate(e) {
  const errors = [];
  function check(key, pass) {
    if (!pass) errors.push(key);
  }
  const host = e.SP_HOST || "";
  check(
    "SP_HOST",
    host.length < 254 &&
      /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(host) &&
      !isIP(host) &&
      !/(^|\.)(localhost|invalid|test|local|example|example\.(com|org|net))$/.test(
        host,
      ),
  );
  const keys = ["SP_DB_OWNER", "SP_DB_PASSWORD", "BETTER_AUTH_SECRET"];
  for (const key of keys) check(key, /^[a-f0-9]{96}$/.test(e[key] || ""));
  check("unique secrets", new Set(keys.map((k) => e[k])).size === keys.length);
  check("SP_FINANCE_FREEZE", ["0", "1"].includes(e.SP_FINANCE_FREEZE ?? "1"));
  check("SP_PRIVATE_BETA", e.SP_PRIVATE_BETA === "1");
  const address = (v) =>
    typeof v === "string" &&
    /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(v) &&
    !/(?:\.test|\.invalid|@example\.(?:com|net|org))$/i.test(v);
  for (const k of ["CONTACT_EMAIL", "MAIL_FROM"]) check(k, address(e[k]));
  const list = (e.SP_PILOT_EMAILS || "").split(/[,;]/).map((s) => s.trim());
  check("SP_PILOT_EMAILS", list.every(address));
  const smtp = URL.parse(e.SMTP_URL || "");
  check(
    "SMTP_URL",
    smtp?.protocol === "smtps:" &&
      !!smtp.hostname &&
      !!smtp.username &&
      !!smtp.password &&
      !e.SMTP_URL.includes("$") &&
      !smtp.search &&
      !smtp.hash &&
      ["", "/"].includes(smtp.pathname),
  );
  for (const key of ["KICK_CLIENT_ID", "KICK_CLIENT_SECRET"])
    check(key, !!e[key]?.trim() && !/\s|\$|#/.test(e[key]));
  return errors;
}
