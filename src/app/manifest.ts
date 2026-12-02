import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Between Us",
    short_name: "Between Us",
    description: "A little space for everything that makes us, us.",
    start_url: "/",
    display: "standalone",
    background_color: "#2a0f24",
    theme_color: "#2a0f24",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}