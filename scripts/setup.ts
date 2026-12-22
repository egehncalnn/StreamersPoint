import fs from "node:fs";
import { randomBytes } from "node:crypto";
import { config } from "dotenv";
import { connect } from "../src/lib/db";
fs.mkdirSync(".local", { recursive: true });
if (!fs.existsSync(".env.local") && !process.env.BETTER_AUTH_SECRET)
  fs.writeFileSync(
    ".env.local",
    "BETTER_AUTH_URL=http://127.0.0.1:3000\nBETTER_AUTH_SECRET=" +
      randomBytes(48).toString("hex") +
      "\n",
    { flag: "wx", mode: 0o600 },
  );
config({ path: [".env.local", ".env"], quiet: true });
const connection = connect();
try {
  await connection.migrate();
  console.log(
    "Schema ready:",
    process.env.DATABASE_URL ? "PostgreSQL" : "PGlite",
  );
} finally {
  await connection.close();
}
