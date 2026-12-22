import { mailCopy } from "./mail-view";
import { rows } from "./network";
import { sql } from "drizzle-orm";
import nodemailer from "nodemailer";
export async function alertRecipient(uid: string) {
  const { SMTP_URL, MAIL_FROM, BETTER_AUTH_URL } = process.env;
  if (!SMTP_URL || !MAIL_FROM) return;
  const [r] = await rows(
    sql`select u.email,l.locale from users u left join mail_locales l on l.uid=u.id join preferences p on u.id=p.uid where p.mail and u.email_verified and u.id=${uid} and not exists(select 1 from notices where recipient=u.id and mailed>now()-interval '15 minutes')`,
  );
  if (!r) return;
  const [claim] = await rows(
    sql`update notices set mailed=now() where id=(select max(id) from notices where recipient=${uid}) and mailed is null returning id`,
  );
  if (!claim) return;
  try {
    await nodemailer.createTransport(SMTP_URL).sendMail({
      from: MAIL_FROM,
      to: String(r.email),
      subject:
        "StreamersPoint · " +
        (mailCopy("", String(r.locale))?.notification ||
          "Notification / Bildirim"),
      text: BETTER_AUTH_URL + "/hub?tab=notifications",
    });
  } catch {
    await rows(sql`update notices set mailed=null where id=${claim.id}`);
    await (await import("./event-log")).recordEvent("mail");
    console.error("Notification delivery failed");
  }
}
