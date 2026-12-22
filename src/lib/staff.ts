import { rows } from "./network";
import { sql } from "drizzle-orm";
export async function permissions(id: string, admin: boolean) {
  const [entry] = admin
    ? await rows(sql`select scope from staff_permissions where uid=${id}`)
    : [];
  const scope = entry?.scope ?? "none",
    superuser = scope === "super",
    moderate = superuser || scope === "moderator",
    finance = superuser || scope === "finance";
  const kinds = superuser
    ? ["verification", "signal", "report", "dispute"]
    : scope === "verification"
      ? ["verification"]
      : scope === "support"
        ? ["report", "dispute"]
        : moderate
          ? ["report", "signal", "dispute"]
          : [];
  return { scope, superuser, moderate, finance, kinds };
}
