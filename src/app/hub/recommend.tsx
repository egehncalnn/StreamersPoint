import { prefs as requestLocale } from "@/lib/locale";
import { currentKick } from "@/lib/kick-owner";
import { sql } from "drizzle-orm";
import { rows, publicCreator, stats, match, money } from "@/lib/network";
import { ratings } from "@/lib/ratings";
import type { Campaign } from "./queries";
import "./score.css";
const labels: Record<string, string> = {
  Industry: "Sektör",
  Platform: "Platform",
  Category: "Kategori",
  Language: "Dil",
  Country: "Ülke",
  Availability: "Müsaitlik",
  "Audience size": "İzleyici şartı",
  Audience: "Kitle etiketi",
  Format: "İçerik biçimi",
  Budget: "Ücret tercihi",
  Performance: "Yayın performansı",
  Completion: "Kampanya geçmişi",
};
export async function Fit({
  m,
  tr,
}: {
  m: ReturnType<typeof match>;
  tr: boolean;
}) {
  const spText = (await requestLocale()).t;
  const name = (v: string) =>
    v.replace(/^[A-Za-z ]+(?= \d+\/100$|$)/, (k) => spText(k, labels[k] || k));
  return (
    <div className="spMatch">
      <meter
        aria-label={spText("Fit score", "Uyum puanı")}
        min={0}
        max={100}
        value={m.score}
      />
      <strong>
        {spText("Campaign fit", "Kampanya uyumu")} · {m.score}/100
      </strong>
      <small>{m.reasons.map(name).join(" · ")}</small>
      {!!m.missing.length && (
        <small>
          {spText("Unmet criteria", "Karşılanmayan ölçütler")} ·{" "}
          {m.missing.map(name).join(" · ")}
        </small>
      )}
    </div>
  );
}
type Candidate = {
  handle: string;
  display: string;
  country: string;
  details: Record<string, string>;
  avgview: number | null;
};
export async function Suggested({
  campaign: c,
  tr,
}: {
  campaign: Campaign;
  tr: boolean;
}) {
  const spText = (await requestLocale()).t;
  const people =
    await rows<Candidate>(sql`select distinct on (p.handle) p.handle,p.display,p.country,p.details,case when pref.metrics then s.avgview end avgview
from profiles p join memberships ms on ms.user_id=p.user_id and ms.role='creator'
join connections k on k.uid=p.user_id and ${currentKick}
left join preferences pref on pref.uid=p.user_id left join (${stats}) s on s.uid=p.user_id
where ${publicCreator} and p.details->>'available'='yes' and position(k.provider in ${c.brief.platform})>0
and not exists(select 1 from applications a where a.creator=p.user_id and a.campaign=${c.id})
and not exists(select 1 from links l where l.kind='block' and ((l.actor=p.user_id and l.target=${c.brand}) or (l.target=p.user_id and l.actor=${c.brand})))`);
  const scores = await ratings({ handles: people.map((p) => p.handle) });
  const top = people
    .map((p) => ({
      p,
      m: match(
        c.brief,
        p.details,
        p.country,
        p.avgview == null ? null : Number(p.avgview),
        { fee: c.fee, rating: scores.get(p.handle), industry: c.industry },
      ),
    }))
    .filter((x) => x.m.eligible && x.m.preferred)
    .sort(
      (a, b) => b.m.score - a.m.score || a.p.handle.localeCompare(b.p.handle),
    )
    .slice(0, 5);
  return (
    <section className="sheet stack" id="suggestions">
      <h3>
        {spText("Suggested creators", "Önerilen yayıncılar")} · {c.title}
      </h3>
      <small>
        {spText(
          "Verified channels · Fit uses profile preferences and shared measurements.",
          "Doğrulanmış kanallar · Uyum puanı profil tercihleri ve paylaşılan ölçümlere dayanır.",
        )}
      </small>
      {!top.length && (
        <p>
          {spText(
            "No matching channel yet.",
            "Bu kampanya için henüz uygun kanal yok.",
          )}
        </p>
      )}
      {top.map(({ p, m }) => (
        <div key={p.handle} className="stack">
          <div className="row split">
            <b>
              {p.display} · @{p.handle}
            </b>
            <a
              className="link"
              href={"/creator/" + p.handle + "#offer-" + c.id}
            >
              {spText("View profile", "Profili incele")} ↗
            </a>
          </div>
          <Fit m={m} tr={tr} />
        </div>
      ))}
    </section>
  );
}
export async function ForCreator({
  items,
  tr,
}: {
  items: { c: Campaign; m: ReturnType<typeof match> }[];
  tr: boolean;
}) {
  const spText = (await requestLocale()).t;
  return (
    <section className="sheet stack">
      <h3>{spText("Recommended campaigns", "Sana uygun kampanyalar")}</h3>
      <small>
        {spText(
          "Open campaigns matched to your profile and connected channel.",
          "Profilin ve bağlı kanalınla eşleşen açık kampanyalar.",
        )}
      </small>
      {!items.length && (
        <p>{spText("No new matches yet.", "Şu an yeni eşleşme yok.")}</p>
      )}
      {items.slice(0, 3).map(({ c, m }) => (
        <a
          key={c.id}
          href={"/hub?tab=campaigns#campaign-" + c.id}
          className="stack"
        >
          <div className="row split">
            <b>
              {c.title} · {c.name}
            </b>
            <strong>{money(c.fee)} ↗</strong>
          </div>
          <small>
            {spText("Apply by", "Son başvuru")} · {c.deadline} ·{" "}
            {c.brief.platform}
          </small>
          <Fit tr={tr} m={m} />
        </a>
      ))}
    </section>
  );
}
