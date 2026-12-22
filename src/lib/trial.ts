export const tasks = [
  [
    "channel",
    "creator",
    "Check your channel connection",
    "Kanal bağlantını kontrol et",
    "/hub?tab=analytics",
  ],
  [
    "market",
    "creator",
    "Find a suitable campaign",
    "Uygun bir kampanya bul",
    "/hub?tab=campaigns",
  ],
  [
    "proposal",
    "creator",
    "Review a proposal",
    "Bir teklifi incele",
    "/hub?tab=deals",
  ],
  [
    "company",
    "brand",
    "Check verification status",
    "Doğrulama durumunu kontrol et",
    "/hub?tab=verification",
  ],
  [
    "brief",
    "brand",
    "Prepare a campaign draft",
    "Kampanya taslağı hazırla",
    "/hub?tab=create",
  ],
  [
    "shortlist",
    "brand",
    "Compare two creators",
    "İki yayıncıyı karşılaştır",
    "/marketplace",
  ],
  [
    "review",
    "brand",
    "Read a campaign report",
    "Kampanya raporunu incele",
    "/hub?tab=analytics",
  ],
  [
    "support",
    "both",
    "Locate the support form",
    "Destek formunu bul",
    "/hub?tab=support",
  ],
] as const;
export const results = {
  alone: ["On my own", "Tek başıma"],
  assisted: ["With help", "Yardımla"],
  stuck: ["I got stuck", "Takıldım"],
} as const;
export const reasons = {
  none: ["No issue", "Sorun yok"],
  navigation: ["Hard to find", "Bulmak zor"],
  unclear: ["Unclear wording", "Açıklama yetersiz"],
  connection: ["Connection problem", "Bağlantı sorunu"],
  data: ["Data unavailable", "Veri eksik"],
  other: ["Other", "Diğer"],
} as const;
export type Answer = {
  task: string;
  result: keyof typeof results;
  reason: keyof typeof reasons;
};
export function allowedTasks(role: string) {
  return tasks.filter((x) => x[1] === role || x[1] === "both");
}
