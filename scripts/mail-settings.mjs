import { parse } from "dotenv";
import { randomUUID } from "node:crypto";
import { readFile, writeFile, rename, unlink } from "node:fs/promises";
import nodemailer from "nodemailer";

export function settings(host, user, password, from) {
  if (
    !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i.test(host) ||
    !/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(from) ||
    !user ||
    !password ||
    /[\r\n\0]/.test(user + password)
  )
    throw Error("input");
  const encode = (s) =>
    encodeURIComponent(s).replace(
      /[!'()*]/g,
      (c) => "%" + c.charCodeAt(0).toString(16),
    );
  return {
    SMTP_URL:
      "smtps://" + encode(user) + ":" + encode(password) + "@" + host + ":465",
    MAIL_FROM: from,
  };
}
/** @param {(url:string, options:object)=>{verify():Promise<unknown>,sendMail(message:{from:string,to:string,subject:string,text:string}):Promise<{accepted:unknown[],rejected?:unknown[]}>,close():void}} transport */
export async function configure(
  path,
  values,
  transport = nodemailer.createTransport,
) {
  const original = await readFile(path, "utf8");
  const updated =
    original
      .replace(/^[ \t]*(?:export\s+)?(?:SMTP_URL|MAIL_FROM)[ \t]*=.*$/gm, "")
      .trimEnd() +
    "\nSMTP_URL=" +
    values.SMTP_URL +
    "\nMAIL_FROM=" +
    values.MAIL_FROM +
    "\n";
  const parsed = parse(updated);
  if (Object.entries(values).some(([k, v]) => parsed[k] !== v))
    throw Error("input");
  const smtp = transport(values.SMTP_URL, {
    disableFileAccess: true,
    disableUrlAccess: true,
  });
  try {
    await smtp.verify();
    const result = await smtp.sendMail({
      from: values.MAIL_FROM,
      to: values.MAIL_FROM,
      subject: "StreamersPoint · Bağlantı testi",
      text: "Bu ileti StreamersPoint posta kurulumu için gönderildi. Hesap doğrulama ve şifre yenileme iletileri bu adresten gönderilecek.",
    });
    if (!result.accepted?.length || result.rejected?.length)
      throw Error("rejected");
  } finally {
    smtp.close();
  }
  const temp = path + "." + randomUUID() + ".tmp";
  await writeFile(temp, updated, { flag: "wx", mode: 0o600 });
  try {
    if ((await readFile(path, "utf8")) !== original) throw Error("changed");
    await rename(temp, path);
  } catch (e) {
    await unlink(temp);
    throw e;
  }
}
