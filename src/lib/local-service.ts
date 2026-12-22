import { execFile } from "node:child_process";
import { promisify } from "node:util";
import fs from "node:fs/promises";
import { database, localFile } from "./db";
import { sql } from "drizzle-orm";
export async function manage(key: string) {
  if (!/^[a-f0-9-]{36}$/.test(key) || process.env.DATABASE_URL) return;
  const base = ".local/",
    path = base + "backups/",
    prefix = base + key + ".";
  await fs.mkdir(path, { recursive: true });
  await database().execute(sql`select count(*) from memberships`);
  await fs.writeFile(base + "active", key);
  let busy = false,
    due = 0;
  const exists = async (f: string) =>
    fs.access(f).then(
      () => true,
      () => false,
    );
  async function tick() {
    if (busy) return;
    busy = true;
    try {
      const stop = await exists(prefix + "stop"),
        manual = await exists(prefix + "backup");
      if (stop || manual || Date.now() >= due) {
        due = Date.now() + 3600000;
        try {
          const file = localFile();
          if (!file) throw Error("local only");
          const dest = path + "sp-" + Date.now() + ".tgz";
          const bytes = await file.dumpDataDir("gzip");
          await fs.writeFile(
            dest + ".part",
            new Uint8Array(await bytes.arrayBuffer()),
            { mode: 0o600 },
          );
          await fs.rename(dest + ".part", dest);
          await fs.writeFile(
            base + "backup-state",
            new Date().toISOString() + " · " + dest,
          );
          const verified = await fs
            .stat(base + "restore-check")
            .catch(() => null);
          if (!stop && (!verified || Date.now() - verified.mtimeMs >= 86400000))
            await promisify(execFile)(
              process.execPath,
              ["scripts/recovery.mjs", dest.split("/").at(-1)!],
              { windowsHide: true, timeout: 90000 },
            );
          const copies = (await fs.readdir(path))
            .filter((n) => /^sp-\d{13}\.tgz$/.test(n))
            .sort();
          for (const old of copies.slice(0, -48))
            if (Number(old.slice(3, -4)) < Date.now() - 7 * 86400000)
              await fs.unlink(path + old);
        } catch {
          due = Date.now() + 300000;
          await fs.writeFile(
            base + "backup-state",
            "Yedek başarısız · " + new Date().toISOString(),
          );
        }
        if (manual) await fs.unlink(prefix + "backup");
        if (stop) {
          clearInterval(clock);
          await fs.unlink(prefix + "stop");
          await fs.unlink(base + "active");
          process.emit("SIGTERM", "SIGTERM");
          setTimeout(() => process.exit(0), 10000).unref();
        }
      }
    } finally {
      busy = false;
    }
  }
  const clock = setInterval(
    () => void tick().catch(() => console.error("Local service unavailable")),
    900,
  );
  clock.unref();
}
