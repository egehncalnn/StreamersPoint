import { z } from "zod";
export const roles = ["creator", "brand", "agency"] as const;
export type Role = (typeof roles)[number];
export type Lang = "tr" | "en";
export const names = {
  creator: ["Creator", "Yayıncı"],
  brand: ["Brand", "Marka"],
  agency: ["Agency", "Ajans"],
  admin: ["Administrator", "Yönetici"],
};
export const imageTypes = ["image/jpeg", "image/webp", "image/png"];
const required = z.string().trim().min(1).max(200);
const optional = z.string().trim().max(200).default("");
const website = z.url({ protocol: /^https$/ }).max(300);
const url = website.or(z.literal("")).default("");
const base = {
  handle: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_]{3,30}$/),
  display: required,
  country: required,
};
export const sectors = [
  "technology",
  "education",
  "gaming",
  "sports",
  "arts",
] as const;
const company = {
  website,
  industry: z.enum(sectors),
  contact: required,
  registration: optional,
  countries: required,
};
export const profileSchema = z
  .discriminatedUnion("role", [
    z.object({
      ...base,
      role: z.literal("creator"),
      platform: z.enum(["Kick", "Twitch", "Kick + Twitch"]),
      channel: website,
      languages: required,
      categories: required,
      bio: z.string().trim().min(1).max(1500),
      social: url,
      preferences: optional,
      audienceTags: optional,
      minFee: z
        .string()
        .regex(/^([0-9]{1,9}([.][0-9]{1,2})?)?$/)
        .default(""),
      industries: optional,
      formats: optional,
      schedule: optional,
      kitColor: z.enum(["iris", "ocean", "ember"]).default("iris"),
      kit: z.enum(["yes", "no"]).default("no"),
      ...Object.fromEntries(
        [1, 2, 3].flatMap((n) => [
          ["service" + n, optional],
          [
            "price" + n,
            z
              .string()
              .regex(/^([1-9][0-9]{0,6}([.][0-9]{1,2})?)?$/)
              .default(""),
          ],
        ]),
      ),
      available: z.enum(["yes", "no"]),
      age: z.enum(["adult", "minor"]),
      listed: z.enum(["yes", "no"]),
    }),
    z.object({
      ...base,
      ...company,
      role: z.literal("brand"),
      audience: required,
      goals: required,
      budget: z.string().regex(/^\d{1,9}(\.\d{1,2})?$/),
    }),
    z.object({
      ...base,
      ...company,
      role: z.literal("agency"),
      services: required,
    }),
  ])
  .superRefine((v, c) => {
    if (v.role === "creator") {
      const packages = v as Record<string, string>;
      for (const i of [1, 2, 3])
        if (!!packages["service" + i] !== !!packages["price" + i])
          c.addIssue({
            code: "custom",
            path: [(packages["service" + i] ? "price" : "service") + i],
            message: "package",
          });
      const u = URL.parse(v.channel);
      if (
        !u ||
        !["kick.com", "www.kick.com", "twitch.tv", "www.twitch.tv"].includes(
          u.hostname,
        ) ||
        !/^\/[a-zA-Z0-9_-]+\/?$/.test(u.pathname) ||
        u.username ||
        u.password ||
        u.port ||
        !v.platform
          .toLowerCase()
          .includes(u.hostname.replace("www.", "").split(".")[0])
      )
        c.addIssue({ code: "custom", path: ["channel"], message: "channel" });
    }
  });
export function mayList(p: z.infer<typeof profileSchema>) {
  return p.role === "creator" && p.age === "adult" && p.listed === "yes";
}
