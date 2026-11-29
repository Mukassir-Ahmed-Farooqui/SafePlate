import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "SafePlate Hyderabad",
    short_name: "SafePlate",
    description: "Food hygiene records for Hyderabad eateries: verified inspections, news and citizen evidence.",
    start_url: "/",
    display: "standalone",
    background_color: "#F5F7F6",
    theme_color: "#123E5C",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
