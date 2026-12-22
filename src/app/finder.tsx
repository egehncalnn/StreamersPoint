"use client";
import { useText as useLocaleText } from "@/app/language";
import { useText } from "@/app/language";
import { useState } from "react";
import {
  ArrowRight,
  Search,
  AtSign,
  Radio,
  Check,
  UsersRound,
} from "lucide-react";
import { PlatformMark } from "./marks";

export function Finder({ tr, signed }: { tr: boolean; signed: boolean }) {
  const spText = useLocaleText(false);
  const t = useText(tr);
  const [creator, setCreator] = useState(false);
  const network = "Kick";
  const [handle, write] = useState("");
  const platform = network || (creator ? "Kick" : "");
  const host = "kick.com/";
  return (
    <div className="finder">
      <div className="finderTabs">
        {(signed ? [false] : [false, true]).map((v) => (
          <button
            type="button"
            key={String(v)}
            aria-pressed={v === creator}
            onClick={() => setCreator(v)}
          >
            {v ? <Radio /> : <UsersRound />}
            {v
              ? t("My channel", "Kanalım")
              : t("Creator search", "Yayıncı ara")}
          </button>
        ))}
        {signed && (
          <a className="row" href="/hub">
            <Radio />
            {t("Workspace", "Panelim")}
            <ArrowRight />
          </a>
        )}
      </div>
      <div className="finderMain">
        <fieldset>
          <legend>{t("Streaming platform", "Yayın platformu")}</legend>
          <div className="platformPick">
            <a className="btn" href="/kick">
              <PlatformMark name="Kick" />
              {t("Check a Kick channel", "Kick kanalı sorgula")} ↗
            </a>
          </div>
        </fieldset>
        {creator ? (
          <form
            action={signed ? "/onboarding" : "/access"}
            method="get"
            onSubmit={() => {
              try {
                sessionStorage.setItem(
                  "spChannelDraft",
                  JSON.stringify({
                    platform,
                    channel: "https://" + host + handle,
                    expires: Date.now() + 1800000,
                  }),
                );
              } catch {}
            }}
          >
            {!signed && (
              <>
                <input type="hidden" name="mode" value="register" />
                <input type="hidden" name="role" value="creator" />
              </>
            )}
            <label>
              {t("Channel username", "Kanal kullanıcı adı")}
              <span className="inside">
                <AtSign />
                <span>{host}</span>
                <input
                  autoComplete="off"
                  maxLength={60}
                  pattern="[A-Za-z0-9_\-]+"
                  placeholder={spText("channel", "kanalın")}
                  required
                  value={handle}
                  onChange={(e) => write(e.target.value)}
                />
              </span>
            </label>
            <small>
              {t(
                "Confirm ownership from your dashboard after setting up your profile.",
                "Profilini oluşturduktan sonra kanal sahipliğini panelinden doğrula.",
              )}
            </small>
            <button className="btn primary">
              {t("Continue to profile", "Profile devam et")}
              <ArrowRight />
            </button>
          </form>
        ) : (
          <form action="/marketplace">
            <input type="hidden" name="platform" value={network} />
            <label>
              {t("Name or category", "Ad veya kategori")}
              <span className="inside">
                <Search />
                <input
                  name="q"
                  maxLength={60}
                  placeholder={t(
                    "Search names, games or topics",
                    "İsim, oyun veya konu ara",
                  )}
                />
              </span>
            </label>
            <div className="finderOptions">
              <label className="check">
                <input type="checkbox" name="verified" />
                <span>
                  <Check />
                </span>
                {t("Verified channel", "Doğrulanmış kanal")}
              </label>
              <label className="check">
                <input type="checkbox" name="available" />
                <span>
                  <Check />
                </span>
                {t("Available", "Müsait")}
              </label>
            </div>
            <button className="btn primary">
              {t("Search directory", "Yayıncıları göster")}
              <ArrowRight />
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
