import { cookies } from "next/headers";
export async function region() {
  const zone = (await cookies()).get("spzone")?.value || "UTC";
  return Intl.supportedValuesOf("timeZone").includes(zone) ? zone : "UTC";
}
