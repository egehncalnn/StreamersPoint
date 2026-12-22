// Loaded only in the isolated network test child process.
if (!process.env.SP_TEST_DIR || process.env.KICK_CLIENT_ID !== "local-fixture")
  throw Error("Requires isolated test environment");
const original = globalThis.fetch;
globalThis.fetch = async function (input, init) {
  const uri = new URL(input instanceof Request ? input.url : String(input));
  if (uri.hostname === "id.kick.com" && uri.pathname === "/oauth/token") {
    const params = new URLSearchParams(await new Request(input, init).text());
    const code = params.get("code");
    if (code && !params.get("code_verifier"))
      return new Response(null, { status: 400 });
    return Response.json({ access_token: code || "app", expires_in: 300 });
  }
  if (uri.hostname === "api.kick.com") {
    const token = new Request(input, init).headers.get("authorization");
    if (uri.pathname === "/public/v1/channels")
      return Response.json({
        data: [
          {
            broadcaster_user_id: 93241,
            slug: token === "Bearer match" ? "example" : "different",
            stream: { is_live: false },
          },
        ],
      });
    return Response.json({ data: [] });
  }
  return original(input, init);
};
