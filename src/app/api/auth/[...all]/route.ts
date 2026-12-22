import { getAuth } from "@/lib/auth";
export const runtime = "nodejs";
export async function GET(r: Request) {
  return getAuth().handler(r);
}
export const POST = GET;
