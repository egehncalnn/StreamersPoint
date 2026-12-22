import { sql } from "drizzle-orm";
import { rows } from "./network";
export async function recordEvent(
  area: "mail" | "kick" | "server" | "kick-sync",
) {
  try {
    await rows(
      sql`insert into service_events(area) select ${area}::text where not exists(select 1 from service_events where area=${area} and occurred>now()-interval '1 minute')`,
    );
    await rows(
      sql`delete from service_events where occurred<now()-interval '30 days'`,
    );
  } catch {
    console.error("Service event unavailable");
  }
}
