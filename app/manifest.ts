import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Mon suivi forme",
    short_name: "Ma forme",
    start_url: "/",
    display: "standalone",
    background_color: "#0f3d3e",
    theme_color: "#0f3d3e",
    lang: "fr",
    icons: [
      { src: "/icon", sizes: "512x512", type: "image/png" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
