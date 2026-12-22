import { prefs as requestLocale } from "@/lib/locale";
import { prefs } from "@/lib/locale";
import { current } from "@/lib/auth";
import { BrandDemo, CreatorDemo } from "./demo";
import "./lab.css";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>;
}) {
  const spText = (await requestLocale()).t;
  const { tr } = await prefs();
  const creator = (await searchParams).role === "creator";
  const View = creator ? CreatorDemo : BrandDemo;
  return (
    <>
      <nav className="wrap demoRole">
        <a href="/demo" aria-current={!creator ? "page" : undefined}>
          {spText("Brand demo", "Marka demosu")}
        </a>
        <a
          href="/demo?role=creator"
          aria-current={creator ? "page" : undefined}
        >
          {spText("Creator demo", "Yayıncı demosu")}
        </a>
      </nav>
      <View tr={tr} signed={!!(await current())} />
    </>
  );
}
