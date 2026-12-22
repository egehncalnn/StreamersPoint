import { prefs as requestLocale } from "@/lib/locale";
import { Radio, BriefcaseBusiness, ArrowUpRight } from "lucide-react";
export async function ActionCard({
  creator,
  tr,
  href,
}: {
  creator: boolean;
  tr: boolean;
  href: string;
}) {
  const spText = (await requestLocale()).t;
  return (
    <a href={href} className={"action row " + (creator ? "creator" : "brand")}>
      <span className="symbol">
        {creator ? <Radio /> : <BriefcaseBusiness />}
      </span>
      <span>
        <b>
          {creator
            ? spText("Creator profile", "Yayıncı profili")
            : spText("Brand workspace", "Marka paneli")}
        </b>
        <small>
          {creator
            ? spText("Add your channel", "Kanalını ekle")
            : spText("Discover creators", "Yayıncıları keşfet")}
        </small>
      </span>
      <ArrowUpRight />
    </a>
  );
}
export function Platforms() {
  return (
    <span className="row platforms">
      <svg viewBox="0 0 24 24" aria-hidden="true" fill="#53ed26">
        <path d="M2 2H9V8H12V5H15V2H22V9H19V12H16V14H19V17H22V22H15V19H12V16H9V22H2Z" />
      </svg>
      Kick · Beta
    </span>
  );
}
