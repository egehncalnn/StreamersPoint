import { access } from "@/lib/access";
import { watch } from "@/lib/pulse";
export async function GET(req: Request) {
  const a = await access();
  if (!a?.role || (a.role === "admin" && !a.user.twoFactorEnabled))
    return new Response(null, { status: 403 });
  let stop = () => {};
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      const encoder = new TextEncoder();
      let done = false;
      const write = (s: string) => {
        if (!done) controller.enqueue(encoder.encode(s + "\n\n"));
      };
      const off = watch(a.user.id, () => write("data: sync"));
      const keep = setInterval(() => write(": pulse"), 15000);
      const expiry = setTimeout(() => {
        stop();
        controller.close();
      }, 90000);
      stop = () => {
        if (done) return;
        done = true;
        off();
        clearInterval(keep);
        clearTimeout(expiry);
        req.signal.removeEventListener("abort", stop);
      };
      req.signal.addEventListener("abort", stop, { once: true });
      write("retry: 1200");
    },
    cancel() {
      stop();
    },
  });
  return new Response(body, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "private, no-cache, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
