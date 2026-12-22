import { config } from "dotenv";
config({ path: [".env.local", ".env"], quiet: true });
const { KICK_CLIENT_ID: client_id, KICK_CLIENT_SECRET: client_secret } =
  process.env;
async function run() {
  if (!client_id || !client_secret) throw Error("config");
  const opts = { redirect: "error", signal: AbortSignal.timeout(15000) };
  const a = await fetch("https://id.kick.com/oauth/token", {
    ...opts,
    method: "POST",
    body: new URLSearchParams({
      client_id,
      client_secret,
      grant_type: "client_credentials",
    }),
  });
  console.log("Kick OAuth", a.status);
  if (!a.ok) throw Error();
  const { access_token } = await a.json();
  if (!access_token) throw Error();
  const c = await fetch("https://api.kick.com/public/v1/channels?slug=kick", {
    ...opts,
    headers: { Authorization: "Bearer " + access_token },
  });
  console.log("Kick channels", c.status);
  if (!c.ok) throw Error();
  const { data } = await c.json();
  if (
    !Array.isArray(data) ||
    !data.some(
      (x) => x.broadcaster_user_id && typeof x.stream?.is_live === "boolean",
    )
  )
    throw Error();
  console.log(
    "Kanal kayıt sayısı",
    data.length,
    "Kimlik ve yayın durumu",
    data.some(
      (x) => x.broadcaster_user_id && typeof x.stream?.is_live === "boolean",
    ),
  );
}
run().catch((e) => {
  console.error("Kontrol tamamlanamadı", e.cause?.code || e.name);
  process.exitCode = 1;
});
