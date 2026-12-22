import { photo } from "./photos";
export async function kickPhoto(
  userId: number,
  token: string,
  request: typeof fetch = fetch,
) {
  const opts = {
    redirect: "error" as const,
    signal: AbortSignal.timeout(4500),
  };
  const res = await request(
    "https://api.kick.com/public/v1/users?id=" + userId,
    { ...opts, headers: { Authorization: "Bearer " + token } },
  );
  if (!res.ok) return;
  const user = (await res.json()).data?.find(
    (u: { user_id: number }) => u.user_id === userId,
  );
  const url = URL.parse(user?.profile_picture || "");
  if (
    !url ||
    url.origin !== "https://files.kick.com" ||
    url.username ||
    url.password
  )
    return;
  const img = await request(url, { ...opts });
  if (!img.ok || !img.body) return;
  const reader = img.body.getReader(),
    chunks: Uint8Array<ArrayBuffer>[] = [];
  let size = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > 2097152) {
      await reader.cancel();
      return;
    }
    chunks.push(new Uint8Array(value));
  }
  return photo(
    new File(chunks, "avatar", {
      type: img.headers.get("content-type")?.split(";")[0] || "",
    }),
    256,
  );
}
