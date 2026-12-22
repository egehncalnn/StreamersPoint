import { z } from "zod";
export const types = [
  "Logo",
  "Banner",
  "Chat",
  "Product",
  "Social",
  "Video",
  "Promo",
  "Ambassador",
  "Long-term",
];
export const typeLabels = [
  "Yayın içi logo",
  "Sponsor bannerı",
  "Sohbet duyurusu",
  "Ürün tanıtımı",
  "Sosyal medya",
  "Video entegrasyonu",
  "Promosyon kodu",
  "Marka elçiliği",
  "Uzun vadeli sponsorluk",
];
export const initial = {
  title: "",
  goal: "",
  platform: "Kick",
  format: "Logo",
  audience: "",
  category: "*",
  language: "*",
  country: "*",
  minimum: "0",
  total: "",
  fee: "",
  slots: "1",
  deadline: "",
  starts: "",
  ends: "",
  deliverables: "",
  reporting: "",
  conditions: "",
  assets: "",
  landing: "",
};
export type Fields = typeof initial;
export type Key = keyof Fields;
export const pages: Key[][] = [
  ["title", "goal", "platform", "format"],
  ["audience", "category", "language", "country", "minimum"],
  ["total", "fee", "slots", "deadline", "starts", "ends"],
  ["deliverables", "reporting", "assets", "landing", "conditions"],
];
export function pick(data: Record<string, string>) {
  return Object.fromEntries(
    (Object.keys(initial) as Key[]).map((k) => [
      k,
      String(data[k] ?? initial[k]).trim(),
    ]),
  ) as Fields;
}
export function cost(raw: string) {
  if (!/^\d{1,9}([.,]\d{1,2})?$/.test(raw)) return 0;
  const [d, f = ""] = raw.split(/[.,]/);
  return Number(d) * 100 + Number(f.padEnd(2, "0"));
}
export function validUrl(v: string) {
  const u = URL.parse(v);
  return (
    !!u &&
    u.protocol === "https:" &&
    !u.username &&
    !u.password &&
    u.hostname.includes(".") &&
    !u.hostname.endsWith(".local")
  );
}
export function allowed(content: string) {
  const normalized = content
    .normalize("NFKD")
    .toLowerCase()
    .replace(/\p{M}/gu, "")
    .replaceAll("ı", "i");
  return !/(?:^|[^a-z0-9])(?:bahis\w*|kumar\w*|casino\w*|kasino\w*|betting|gambling|vapes?|vaping|tobacco|sigara\w*|alkol\w*|alcohol\w*|porn\w*|18\+)(?=$|[^a-z0-9])/.test(
    normalized,
  );
}
export function validate(
  v: Fields,
  tr: boolean,
  today = new Date().toISOString().slice(0, 10),
) {
  const t = (a: string, b: string) => (tr ? b : a);
  const errors: Partial<Record<Key, string>> = {};
  for (const k of pages.flat()) {
    if (!v[k] && k !== "assets" && k !== "landing")
      errors[k] = t("Required", "Bu alan gerekli");
    else if (
      v[k].length >
      (k === "title"
        ? 140
        : ["conditions", "deliverables", "reporting"].includes(k)
          ? 2400
          : 500)
    )
      errors[k] = t("Text too long", "Metin çok uzun");
    else if (
      v[k] &&
      ["title", "goal", "conditions", "deliverables", "reporting"].includes(
        k,
      ) &&
      v[k].length < 2
    )
      errors[k] = t("Enter at least 2 characters", "En az iki karakter gir");
    else if (!allowed(v[k]))
      errors[k] = t(
        "Restricted campaign content",
        "Bu kampanya içeriğine izin verilmiyor",
      );
  }
  if (
    !types.includes(v.format) ||
    !["Kick", "Twitch", "Kick + Twitch"].includes(v.platform)
  )
    errors.format = t(
      "Check format and platform",
      "Tür ve platformu kontrol et",
    );
  if (!/^\d{1,8}$/.test(v.minimum))
    errors.minimum = t(
      "Enter a nonnegative integer",
      "Sıfır veya pozitif tam sayı gir",
    );
  if (!/^[1-9]\d{0,2}$/.test(v.slots) || Number(v.slots) > 500)
    errors.slots = t("Enter 1–500", "1–500 arasında sayı gir");
  for (const k of ["total", "fee"] as const)
    if (cost(v[k]) < 100)
      errors[k] = t(
        "Minimum $1, up to two decimals",
        "En az 1 USD, en çok iki ondalık basamak",
      );
  if (
    !errors.fee &&
    !errors.slots &&
    !errors.total &&
    cost(v.fee) * Number(v.slots) > cost(v.total)
  )
    errors.total = t(
      "Budget does not cover every slot",
      "Bütçe tüm kontenjanları karşılamıyor",
    );
  for (const k of ["deadline", "starts", "ends"] as const)
    if (!z.iso.date().safeParse(v[k]).success)
      errors[k] = t("Enter a valid date", "Geçerli bir tarih gir");
  if (!errors.deadline && v.deadline < today)
    errors.deadline = t("Deadline has passed", "Başvuru tarihi geçmiş");
  if (v.starts < v.deadline)
    errors.starts = t(
      "Start on or after the deadline",
      "Başlangıç, son başvurudan önce olamaz",
    );
  if (v.ends < v.starts)
    errors.ends = t(
      "End on or after the start date",
      "Bitiş, başlangıçtan önce olamaz",
    );
  if (v.assets && !validUrl(v.assets))
    errors.assets = t("Enter an HTTPS link", "HTTPS bağlantısı gir");
  if (v.landing && !validUrl(v.landing))
    errors.landing = t("Use HTTPS", "HTTPS bağlantısı gir");
  return errors;
}
export function domainMatch(email: string, site: string) {
  const domain = email.split("@").at(-1)?.toLowerCase();
  const host = URL.parse(site)?.hostname.replace(/^www\./, "");
  return (
    !!domain &&
    !!host &&
    (host === domain ||
      host.endsWith("." + domain) ||
      domain.endsWith("." + host))
  );
}

export function ownLanding(link: string, site: string) {
  const u = URL.parse(link),
    v = URL.parse(site);
  return !!(
    u &&
    v &&
    validUrl(link) &&
    validUrl(site) &&
    u.origin === v.origin &&
    !u.port &&
    !u.hash
  );
}
