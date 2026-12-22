import { visitor } from "@/lib/access";
import { privateBeta } from "@/lib/pilot";
import { promotion } from "@/lib/promotion";
import { prefs } from "@/lib/locale";
import { notFound } from "next/navigation";
import { Visit } from "./visit";
export default async function Page({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  if (privateBeta()) await visitor();
  const { code } = await params,
    { tr, t } = await prefs();
  const p = await promotion(code);
  if (!p) notFound();
  return (
    <section className="wrap narrow block">
      <article className="sheet stack">
        <span className="eyebrow">
          {t("Sponsored campaign", "Sponsorlu kampanya")} · {p.name}
        </span>
        <h2>{p.title}</h2>
        <p>
          {t("Destination", "Hedef")} · {new URL(p.link).hostname}
        </p>
        <Visit code={code} tr={tr} link={p.link} />
        <small>
          {t(
            "Page views and outbound clicks are counted without cookies.",
            "Sayfa görüntülemeleri ve dış bağlantı tıklamaları çerez kullanılmadan sayılır.",
          )}
        </small>
      </article>
    </section>
  );
}
