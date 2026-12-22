import { cookies } from "next/headers";
import { mailCopy, mailView } from "./mail-view";
import { invited } from "./pilot";
import { betterAuth } from "better-auth";
import { twoFactor } from "better-auth/plugins";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { headers } from "next/headers";
import { mkdir, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import nodemailer from "nodemailer";
import { database } from "./db";
import * as schema from "./schema";
import { eq } from "drizzle-orm";
const env = process.env;
export function localMail() {
  return (
    !env.SMTP_URL &&
    /^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(env.BETTER_AUTH_URL || "")
  );
}
async function send(to: string, subject: string, text: string) {
  const lang = await cookies()
    .then((c) => c.get("lang")?.value || "en")
    .catch(() => "en");
  const copy = mailCopy(subject, lang);
  const url = text.split("\n").at(-1)!;
  if (localMail()) {
    const dir = (env.SP_TEST_DIR || ".local") + "/mail";
    await mkdir(dir, { recursive: true });
    if (
      subject.startsWith("Verify email") &&
      text.startsWith(env.BETTER_AUTH_URL + "/api/auth/verify-email?")
    ) {
      await mkdir(dir + "/links", { recursive: true });
      await writeFile(
        dir + "/links/" + Date.now() + ".html",
        mailView(subject, text, env.BETTER_AUTH_URL!, true, lang),
        { mode: 0o600 },
      );
    }
    await writeFile(
      dir + "/" + Date.now() + "-" + randomUUID() + ".txt",
      [to, subject, text].join("\n"),
      { mode: 0o600 },
    );
    return;
  }
  if (!env.SMTP_URL || !env.MAIL_FROM) throw Error("Configure SMTP");
  await nodemailer
    .createTransport(env.SMTP_URL)
    .sendMail({
      from: env.MAIL_FROM,
      to,
      subject: "StreamersPoint · " + (copy?.action || subject),
      text: copy ? [copy.detail, copy.warning, url].join("\n") : text,
      html: mailView(subject, text, env.BETTER_AUTH_URL!, false, lang),
      disableFileAccess: true,
      disableUrlAccess: true,
    })
    .catch(async () => {
      await (await import("./event-log")).recordEvent("mail");
      throw Error("Email delivery failed");
    });
}
export function providers() {
  return {
    ...(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
      ? {
          google: {
            clientId: env.GOOGLE_CLIENT_ID,
            clientSecret: env.GOOGLE_CLIENT_SECRET,
          },
        }
      : {}),
    ...(env.DISCORD_CLIENT_ID && env.DISCORD_CLIENT_SECRET
      ? {
          discord: {
            clientId: env.DISCORD_CLIENT_ID,
            clientSecret: env.DISCORD_CLIENT_SECRET,
          },
        }
      : {}),
  };
}
function initialize() {
  const db = database();
  return betterAuth({
    appName: "StreamersPoint",
    advanced: { ipAddress: { ipAddressHeaders: ["x-real-ip"] } },
    baseURL: env.BETTER_AUTH_URL,
    secret: env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(db, { provider: "pg", schema, transaction: true }),
    socialProviders: providers(),
    account: { encryptOAuthTokens: true, accountLinking: { enabled: false } },
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 12,
      maxPasswordLength: 128,
      requireEmailVerification: true,
      revokeSessionsOnPasswordReset: true,
      resetPasswordTokenExpiresIn: 3600,
      sendResetPassword: async ({ user, url }) =>
        send(user.email, "Reset password / Şifre sıfırlama", url),
    },
    emailVerification: {
      sendOnSignUp: true,
      autoSignInAfterVerification: false,
      expiresIn: 3600,
      sendVerificationEmail: async ({ user, url }) =>
        send(user.email, "Verify email / E-postanı doğrula", url),
    },
    user: {
      deleteUser: {
        enabled: true,
        sendDeleteAccountVerification: async ({ user, url }) =>
          send(
            user.email,
            "Confirm permanent deletion / Kalıcı silmeyi onayla",
            url,
          ),
      },
    },
    session: { expiresIn: 7 * 86400, updateAge: 86400 },
    verification: { storeIdentifier: "hashed" },
    rateLimit: {
      enabled: true,
      storage: "database",
      window: 60,
      max: 90,
      customRules: {
        "/sign-in/email": { window: 60, max: 8 },
        "/sign-up/email": { window: 60, max: 5 },
        "/request-password-reset": { window: 60, max: 4 },
        "/send-verification-email": { window: 60, max: 4 },
      },
    },
    plugins: [twoFactor({ issuer: "StreamersPoint" })],
    databaseHooks: {
      user: {
        create: {
          before: async (user) =>
            invited(user.email) ? { data: user } : false,
        },
      },
      session: {
        create: {
          after: async (s) => {
            const history = await db
              .select({ agent: schema.session.userAgent })
              .from(schema.session)
              .where(eq(schema.session.userId, s.userId));
            const unknown =
              history.length > 1 &&
              history.filter((h) => h.agent === s.userAgent).length === 1;
            await db.insert(schema.audit).values({
              userId: s.userId,
              event: unknown ? "new_device" : "session",
            });
            if (unknown) {
              const [u] = await db
                .select({ email: schema.user.email })
                .from(schema.user)
                .where(eq(schema.user.id, s.userId));
              if (u)
                await send(
                  u.email,
                  "New browser / Yeni tarayıcı",
                  "Check your sessions / Oturumlarını kontrol et\n" +
                    env.BETTER_AUTH_URL +
                    "/security",
                ).catch(() => console.error("Sign-in notification failed"));
            }
          },
        },
      },
    },
  });
}
let auth: ReturnType<typeof initialize>;
export const getAuth = () => (auth ??= initialize());
export const current = async () =>
  getAuth().api.getSession({ headers: await headers() });
export const trusted = (r: Request) =>
  r.headers.get("origin") === process.env.BETTER_AUTH_URL;
