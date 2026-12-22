import { KickStart } from "../start28";
import { verifiedKick } from "@/lib/kick-owner";
import { prefs as requestLocale } from "@/lib/locale";
import { permissions } from "@/lib/staff";
import { rows } from "@/lib/network";
import { sql } from "drizzle-orm";
import { required } from "@/lib/access";
import { prefs } from "@/lib/locale";
import { names } from "@/lib/profile";
import { Exit } from "../controls";
import { ActionCard } from "../ui";
import { redirect } from "next/navigation";
import { ShieldCheck, Settings2, PenLine } from "lucide-react";
import { database } from "@/lib/db";
import { membership } from "@/lib/schema";
import { count } from "drizzle-orm";
export default async function Workspace() {
  const spText = (await requestLocale()).t;
  const { role, profile: p, user } = await required();
  if (!role) redirect("/onboarding");
  const { t, tr } = await prefs();
  const admin = role === "admin";
  const [kick] =
    role === "creator"
      ? await rows(
          sql`select ${verifiedKick(sql`${user.id}`)} as ok,exists(select 1 from market_limits where uid=${user.id}) as restricted,exists(select 1 from preferences where uid=${user.id} and paused) as paused`,
        )
      : [];
  const [checked] = await rows(
    sql`select 1 from brand_checks where uid=${user.id}`,
  );
  if (admin && !user.twoFactorEnabled) redirect("/security");
  const stats = (await permissions(user.id, admin)).superuser
    ? await database()
        .select({ role: membership.role, n: count() })
        .from(membership)
        .groupBy(membership.role)
    : [];
  return (
    <div className="wrap narrow block stack">
      <span className="eyebrow">
        {spText(names[role][0], names[role][1])} · StreamersPoint
      </span>
      <h2>{p?.display || user.name}</h2>
      {role === "creator" && p && (
        <KickStart
          channel={p.details.channel || ""}
          verified={!!kick?.ok}
          allowed={
            p.details.age === "adult" && !kick?.restricted && !kick?.paused
          }
        />
      )}
      <a href="/hub" className="btn primary">
        {t("Open dashboard", "Kontrol panelini aç")} →
      </a>
      <div className="panel stack">
        {p?.cover && <img className="cover" src={p.cover} alt="" />}
        {p?.avatar && <img className="avatar" src={p.avatar} alt="" />}
        <div className="row link">
          <ShieldCheck />
          {t("Verified email", "Doğrulanmış e-posta")} · {user.email}
        </div>
        {p && (
          <>
            <strong>
              @{p.handle} · {p.country}
            </strong>
            {role === "creator" ? (
              <>
                <p>
                  {p.details.platform} · {p.details.categories} ·{" "}
                  {p.details.languages}
                </p>
                <p>{p.details.bio}</p>
                <small>
                  {p.listed
                    ? t("Public listing", "Herkese açık")
                    : t("Private profile", "Gizli profil")}{" "}
                  ·{" "}
                  {kick?.ok
                    ? t("Kick channel verified.", "Kick kanalın doğrulandı.")
                    : t(
                        "Channel ownership not verified",
                        "Kanal sahipliği doğrulanmadı",
                      )}
                </small>
              </>
            ) : (
              <>
                <p>{p.details.website}</p>
                <p>
                  {role === "brand"
                    ? p.details.goals + " · " + p.details.budget + " USD"
                    : p.details.services}
                </p>
                <small>
                  {checked
                    ? t("Verified brand", "Doğrulanmış marka")
                    : t("Business not verified", "Kurum doğrulanmadı")}
                </small>
              </>
            )}
            {role !== "creator" && (
              <a className="btn" href="/onboarding">
                <PenLine />
                {t("Edit profile", "Profili düzenle")}
              </a>
            )}
          </>
        )}
        {admin &&
          stats.map((s) => (
            <p key={s.role}>
              {spText(names[s.role][0], names[s.role][1])} · {s.n}
            </p>
          ))}
      </div>
      {role === "brand" && (
        <ActionCard tr={tr} creator={false} href="/marketplace" />
      )}
      {role === "creator" &&
        (!p?.details.channel ? (
          <ActionCard tr={tr} creator href="/onboarding" />
        ) : (
          <a
            className="btn"
            href={p.details.channel}
            rel="noopener noreferrer"
            target="_blank"
          >
            {t("View channel", "Kanalı aç")}
          </a>
        ))}
      {role === "agency" && (
        <p>
          {t(
            "Your agency profile is private. Invite creators from their public profiles.",
            "Ajans profilin gizli. Yayıncıları açık profillerinden davet edebilirsin.",
          )}
        </p>
      )}
      <div className="row split">
        <a className="btn" href="/security">
          <Settings2 />
          {t("Security & data", "Güvenlik ve veriler")}
        </a>
        <Exit tr={tr} />
      </div>
    </div>
  );
}
