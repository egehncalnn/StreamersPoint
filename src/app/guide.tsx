"use client";
import { useText } from "@/app/language";
import { useAudience } from "./audience";
import {
  ArrowUpRight,
  Radio,
  Handshake,
  ClipboardList,
  Search,
  Send,
  FileCheck2,
} from "lucide-react";
export function Guide({ tr, signed }: { tr: boolean; signed: boolean }) {
  const [brand, set] = useAudience();
  const t = useText(tr);
  const items = brand
    ? [
        [
          t("Set the brief", "Kampanyayı tanımla"),
          t(
            "Choose the audience, format, dates and fee for each creator.",
            "Hedef kitleni, içerik biçimini, tarihleri ve yayıncı başına ücreti belirle.",
          ),
        ],
        [
          t("Build a shortlist", "Yayıncıları karşılaştır"),
          t(
            "Review verified channels and see why each match was suggested.",
            "Doğrulanmış kanalları ve her yayıncının neden önerildiğini incele.",
          ),
        ],
        [
          t("Send an offer", "Teklif gönder"),
          t(
            "Agree on the terms and review the content once it’s delivered.",
            "Koşullarda anlaş, yayın sonrası teslim edilen içeriği değerlendir.",
          ),
        ],
      ]
    : [
        [
          t("Connect your channel", "Kanalını bağla"),
          t(
            "Set up your profile and verify your Kick account.",
            "Profilini oluştur, Kick hesabını doğrula.",
          ),
        ],
        [
          t("Compare campaigns", "Kampanyaları keşfet"),
          t(
            "Check the fee, requirements and deadline before applying.",
            "Başvurmadan önce ücreti, koşulları ve son başvuru tarihini incele.",
          ),
        ],
        [
          t("Agree on terms", "Markayla anlaş"),
          t(
            "Discuss the offer, go live and share your work with the brand.",
            "Teklifi görüş, yayına çık ve çalışmanı markayla paylaş.",
          ),
        ],
      ];
  return (
    <section id="how" className="wrap guide">
      <div className="guideHead">
        <h2>{t("How it works", "Nasıl çalışır?")}</h2>
        <div className="switchRole">
          {[false, true].map((v) => (
            <a
              id={v ? "brands" : "creators"}
              key={String(v)}
              href={v ? "#brands" : "#creators"}
              onClick={() => set(v)}
              aria-current={brand === v ? "true" : undefined}
            >
              {v
                ? t("For brands", "Markalar")
                : t("For creators", "Yayıncılar")}
            </a>
          ))}
        </div>
      </div>
      <div className="chapters">
        {items.map(([title, body], i) => {
          const Icon = (
            brand
              ? [ClipboardList, Search, Send]
              : [Radio, FileCheck2, Handshake]
          )[i];
          return (
            <article key={title}>
              <div className="stepMark">
                <Icon />
                <span>0{i + 1}</span>
              </div>
              <h3>{title}</h3>
              <p>{body}</p>
            </article>
          );
        })}
      </div>
      <a
        className="plain"
        href={
          signed
            ? "/hub"
            : "/access?mode=register&role=" + (brand ? "brand" : "creator")
        }
      >
        {signed
          ? t("Workspace", "Panelim")
          : brand
            ? t("Create a brand account", "Marka hesabı aç")
            : t("Create a profile", "Yayıncı profili oluştur")}
        <ArrowUpRight />
      </a>
    </section>
  );
}
