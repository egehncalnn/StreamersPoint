export function twitchCallback() {
  const u = new URL("/api/twitch", process.env.BETTER_AUTH_URL);
  if (u.hostname === "127.0.0.1" && u.protocol === "http:")
    u.hostname = "localhost";
  return u.toString();
}
