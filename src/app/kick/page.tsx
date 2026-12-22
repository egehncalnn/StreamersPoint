import { visitor } from "@/lib/access";
import { prefs } from "@/lib/locale";
import { Channel } from "./channel";
import "./channel.css";
export default async function Page() {
  const { tr } = await prefs(),
    a = await visitor();
  return (
    <Channel
      tr={tr}
      role={a?.role || ""}
      linkedName={
        a?.role === "creator"
          ? URL.parse(a.profile?.details.channel || "")?.pathname.split(
              "/",
            )[1] || ""
          : ""
      }
    />
  );
}
