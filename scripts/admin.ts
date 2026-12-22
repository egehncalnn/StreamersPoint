import { config } from "dotenv";
import { and, eq,sql } from "drizzle-orm";
import { connect } from "../src/lib/db";
import { user, membership, audit, session } from "../src/lib/schema";
config({ path: [".env.local", ".env"], quiet: true });
const email = process.argv[2]?.trim().toLowerCase();
if (!email || process.argv[3] !== "--confirm")
  throw Error("Usage: npm run admin -- EMAIL --confirm");
const scope=process.argv[4]||'super'
 if(!['super','moderator','support','finance','verification'].includes(scope))throw Error('Unknown scope')
 const connection=connect()
try {
  await connection.db.transaction(async (tx) => {
    const [u] = await tx
      .select({ id: user.id })
      .from(user)
      .where(
        and(
          eq(user.email, email),
          eq(user.emailVerified, true),
          eq(user.twoFactorEnabled, true),
        ),
      )
      .for("update");
    if (!u) throw Error("A verified, 2FA-enabled account is required");
    const userId = u.id;
    const [existing] = await tx
      .select()
      .from(membership)
      .where(eq(membership.userId, userId));
    if (existing)
      throw Error("Use a dedicated account with no profile or role");
    await tx.insert(membership).values({ userId, role: "admin" });
    await tx.execute(sql`insert into staff_permissions values(${userId},${scope})`);await tx.insert(audit).values({ userId, event: "admin.provisioned" });
    await tx.delete(session).where(eq(session.userId, userId));
  });
  console.log("Administrator provisioned. Sign in again.");
} finally {
  await connection.close();
}
