import { collector } from "@/lib/collector";
export const dynamic = "force-dynamic";
export async function GET() {
  let ready = false;
  try {
    ready = (await collector()).ready;
  } catch {}
  return Response.json(
    { ready },
    { status: ready ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
