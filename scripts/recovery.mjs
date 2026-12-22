import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs/promises";
const base = ".local/backups/";
const files = (await fs.readdir(base))
  .filter((n) => /^sp-\d{13}\.tgz$/.test(n))
  .sort();
const file = process.argv[2] || files.at(-1);
if (!file || !files.includes(file)) throw Error("Yedek bulunamadı.");
const db = new PGlite({
  loadDataDir: new Blob([await fs.readFile(base + file)]),
});
try {
  await db.waitReady;
  const { rows } = await db.query(
    "select tablename from pg_catalog.pg_tables where schemaname='public' order by tablename",
  );
  const names = new Set(rows.map((row) => row.tablename));
  for (const table of [
    "users",
    "profiles",
    "campaigns",
    "contracts",
    "messages",
    "payments",
    "tickets",
  ]) {
    if (!names.has(table)) throw Error("Temel tablo eksik: " + table);
  }
  for (const table of names) {
    if (!/^[a-z_][a-z0-9_]*$/.test(table)) throw Error("Beklenmeyen tablo adı");
    await db.query('select count(*) from public."' + table + '"');
  }
  const current = [
    "pilot_responses",
    "creator_feedback",
    "brand_feedback",
    "promo_links",
    "metrics",
    "connections",
    "preferences",
    "mail_locales",
    "service_events",
    "activity_days",
  ].every((name) => names.has(name));
  console.log(
    "Yedek ayrı bir veritabanına yüklendi.",
    names.size,
    "tablo okunabildi.",
    current ? "Pilot tabloları mevcut." : "Önceki sürüm yedeği.",
    file,
  );
  await fs.writeFile(
    ".local/restore-check",
    new Date().toISOString() + " " + file,
  );
} finally {
  await db.close();
}
