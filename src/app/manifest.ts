import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "StreamersPoint",
    short_name: "StreamersPoint",
    description: "Kick creators and brands",
    start_url: "/hub",
    scope: "/",
    display: "standalone",
    background_color: "#08080d",
    theme_color: "#100b20",
    icons: [192, 512].map((n) => ({
      src: "/sp-" + n + ".png",
      sizes: n + "x" + n,
      type: "image/png",
      purpose: "any",
    })),
  };
}
