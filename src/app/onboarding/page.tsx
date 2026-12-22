import { required } from "@/lib/access";
import { prefs } from "@/lib/locale";
import { redirect } from "next/navigation";
import Editor from "./editor";
export default async function Onboarding() {
  const a = await required();
  if (a.role === "admin") redirect("/workspace");
  const { tr } = await prefs();
  const p = a.profile;
  return (
    <Editor
      tr={tr}
      email={a.user.email}
      role={a.role}
      data={
        p
          ? {
              ...p.details,
              display: p.display,
              country: p.country,
              handle: p.handle,
            }
          : { display: a.user.name }
      }
    />
  );
}
