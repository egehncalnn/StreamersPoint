import { redirect } from "next/navigation";
import { ownAccount } from "@/lib/access";
import { prefs } from "@/lib/locale";
import Security from "./security";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ guard?: string }>;
}) {
  const { guard } = await searchParams;
  const { t } = await prefs();
  const a = await ownAccount();
  if (!a) redirect("/access");
  return (
    <>
      {" "}
      {guard && (
        <p className="wrap narrow error" role="alert">
          {guard === "freeze"
            ? t(
                "Financial actions are paused.",
                "Finansal işlemler geçici olarak durduruldu.",
              )
            : t(
                "Enable two-factor authentication and sign in again before confirming this action.",
                "Bu işlem için iki aşamalı doğrulamayı açıp yeniden giriş yapın. İşlemi 15 dakika içinde tekrarlayın.",
              )}
        </p>
      )}
      <Security
        tr={(await prefs()).tr}
        enabled={!!a.user.twoFactorEnabled}
        email={a.user.email}
      />
    </>
  );
}
