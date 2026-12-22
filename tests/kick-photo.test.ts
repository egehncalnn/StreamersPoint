import { test } from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { kickPhoto } from "../src/lib/kick-photo";
test("Kick imports only matching user photos without forwarding API credentials", async () => {
  const png = await sharp({
    create: { width: 4, height: 4, channels: 3, background: "red" },
  })
    .png()
    .toBuffer();
  let calls = 0;
  for (const [user_id, profile_picture, ok] of [
    [9, "https://files.kick.com/a.png", false],
    [7, "https://files.kick.com.example.org/a.png", false],
    [7, "https://files.kick.com/a.png", true],
  ] as const) {
    const result = await kickPhoto(7, "fixture", async (url, init) => {
      assert.equal(init?.redirect, "error");
      if (String(url) === "https://api.kick.com/public/v1/users?id=7")
        return Response.json({ data: [{ user_id, profile_picture }] });
      assert.equal(init?.headers, undefined);
      calls++;
      return new Response(new Uint8Array(png), {
        headers: { "content-type": "image/png" },
      });
    });
    assert.equal(!!result?.startsWith("data:image/webp;base64,"), ok);
  }
  assert.equal(calls, 1);
});
