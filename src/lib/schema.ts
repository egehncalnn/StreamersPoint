import {
  pgTable,
  text,
  integer,
  timestamp,
  boolean,
  bigint,
  jsonb,
  pgEnum,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";
const time = (name: string) => timestamp(name, { withTimezone: true });
const stamps = () => ({
  createdAt: time("created_at").notNull().defaultNow(),
  updatedAt: time("updated_at").notNull().defaultNow(),
});
const id = () => text("id").primaryKey();
export const user = pgTable("users", {
  id: id(),
  name: text().notNull(),
  email: text().notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text(),
  twoFactorEnabled: boolean("two_factor_enabled").default(false),
  ...stamps(),
});
const owner = () =>
  text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" });
export const session = pgTable(
  "sessions",
  {
    id: id(),
    userId: owner(),
    token: text().unique().notNull(),
    expiresAt: time("expires_at").notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    ...stamps(),
  },
  (t) => [index("sessions_user").on(t.userId)],
);
export const account = pgTable(
  "accounts",
  {
    id: id(),
    userId: owner(),
    providerId: text("provider_id").notNull(),
    accountId: text("account_id").notNull(),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: time("access_expires"),
    refreshTokenExpiresAt: time("refresh_expires"),
    scope: text(),
    password: text(),
    ...stamps(),
  },
  (t) => [
    uniqueIndex("account_provider").on(t.providerId, t.accountId),
    index("account_owner").on(t.userId),
  ],
);
export const verification = pgTable(
  "verification",
  {
    id: id(),
    identifier: text().notNull(),
    value: text().notNull(),
    expiresAt: time("expires_at").notNull(),
    ...stamps(),
  },
  (t) => [index("verification_lookup").on(t.identifier)],
);
export const twoFactor = pgTable("two_factor", {
  id: id(),
  userId: owner().unique(),
  secret: text().notNull(),
  backupCodes: text("backup_codes").notNull(),
  verified: boolean().default(true),
  failedVerificationCount: integer("failed_count").default(0),
  lockedUntil: time("locked_until"),
});
export const rateLimit = pgTable("rate_limit", {
  id: id(),
  key: text().unique().notNull(),
  count: integer().notNull(),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
});
export const roleEnum = pgEnum("role", ["creator", "brand", "agency", "admin"]);
export const membership = pgTable("memberships", {
  userId: owner().primaryKey(),
  role: roleEnum().notNull(),
  ...stamps(),
});
export const profiles = pgTable(
  "profiles",
  {
    userId: owner().primaryKey(),
    handle: text().notNull().unique(),
    display: text().notNull(),
    country: text().notNull(),
    details: jsonb().$type<Record<string, string>>().notNull(),
    avatar: text(),
    cover: text(),
    listed: boolean().notNull().default(false),
    ...stamps(),
  },
  (t) => [index("listing").on(t.listed, t.country)],
);
export const audit = pgTable(
  "audit_log",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    userId: owner(),
    event: text().notNull(),
    createdAt: time("created_at").defaultNow().notNull(),
  },
  (t) => [index("events_by_user").on(t.userId, t.createdAt)],
);
