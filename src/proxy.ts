import { NextResponse, type NextRequest } from "next/server";
import { gate, limited, strictMode } from "./lib/shield";
export function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname;
  const local = !strictMode();
  const ip = !local ? req.headers.get("x-real-ip") || "" : "127.0.0.1";
  const retry = gate(path, req.method, ip, undefined, local);
  if (retry) return limited(retry);
  if (
    path.startsWith("/api/auth/") &&
    Number(req.headers.get("content-length")) > 65536
  )
    return new Response(null, { status: 413 });
  if (local && path.startsWith("/api/auth/")) {
    const headers = new Headers(req.headers);
    headers.set("x-real-ip", ip);
    return NextResponse.next({ request: { headers } });
  }
  return NextResponse.next();
}
export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
