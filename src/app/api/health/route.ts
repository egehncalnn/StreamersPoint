import { rows } from "@/lib/network";
import { sql } from "drizzle-orm";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    await rows(sql`select 1 from memberships limit 1`);
    return Response.json(
      { service: "StreamersPoint", ready: true },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return Response.json({ ready: false }, { status: 503 });
  }
}
