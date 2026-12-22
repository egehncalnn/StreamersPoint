import { permissions } from "@/lib/staff";
import { access } from "@/lib/access";
import { rows } from "@/lib/network";
import { sql } from "drizzle-orm";
import { z } from "zod";
export async function GET(
  _: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const a = await access(),
    { id } = await params;
  if (!a || !z.uuid().safeParse(id).success)
    return new Response(null, { status: 404 });
  const staff =
    a.role === "admin" &&
    a.user.twoFactorEnabled &&
    (await permissions(a.user.id, true)).kinds.includes("dispute");
  const [file] = await rows(
    sql`select f.data from attachments f join applications a on a.id=f.deal join campaigns c on c.id=a.campaign where f.id=${id} and (a.creator=${a.user.id} or c.brand=${a.user.id} or (${!!staff} and exists(select 1 from reviews r join agreement_log l on l.deal=r.deal where r.kind='dispute' and r.decision is null and r.deal=a.id and l.proof='/api/attachment/'||f.id::text)))`,
  );
  if (!file) return new Response(null, { status: 404 });
  return new Response(
    new Uint8Array(Buffer.from(String(file.data).split(",")[1], "base64")),
    {
      headers: {
        "Content-Type": "image/webp",
        "Cache-Control": "private, no-store",
        "Content-Disposition": 'inline; filename="image.webp"',
      },
    },
  );
}
