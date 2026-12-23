import type { MetadataRoute } from "next";

export const dynamic = "force-static";

const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Atsibodo",
    short_name: "Atsibodo",
    description: "Galvos skausmų, vaistų ir menkių dienoraštis",
    start_url: `${base}/`,
    scope: `${base}/`,
    display: "standalone",
    background_color: "#faf7f5",
    theme_color: "#7c3aed",
    lang: "lt",
    icons: [
      { src: `${base}/icon.png`, sizes: "512x512", type: "image/png" },
      { src: `${base}/apple-touch-icon.png`, sizes: "180x180", type: "image/png" },
    ],
  };
}
