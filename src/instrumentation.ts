export async function register() {
  if (
    process.env.NEXT_RUNTIME === "nodejs" &&
    process.env.NEXT_PHASE !== "phase-production-build" &&
    !process.env.SP_TEST_DIR
  ) {
    if (process.env.SP_LOCAL_SERVICE)
      await (
        await import("./lib/local-service")
      ).manage(process.env.SP_LOCAL_SERVICE);
    if (process.env.KICK_CLIENT_ID && process.env.KICK_CLIENT_SECRET)
      (await import("./lib/kick")).start();
  }
}

export async function onRequestError() {
  if (process.env.NEXT_RUNTIME === "nodejs" && !process.env.SP_TEST_DIR)
    await (await import("./lib/event-log")).recordEvent("server");
}
