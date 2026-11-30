import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Kavach-1930: AI shield against scams",
    short_name: "Kavach",
    description: "Check a suspicious call, chat or screenshot. Verdict, proof and a ready 1930 complaint.",
    start_url: "/analyze",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#0b1b3f",
    theme_color: "#0b1b3f",
    categories: ["security", "utilities"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Check a call or message", url: "/analyze", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Live Call Guard", url: "/guard", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Suspect Lookup", url: "/lookup", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
    // Android share sheet: text shared from WhatsApp or SMS lands on /analyze pre-filled; screenshots are handed over by the service worker.
    share_target: {
      action: "/share-target",
      method: "POST",
      enctype: "multipart/form-data",
      params: { title: "title", text: "text", url: "url", files: [{ name: "media", accept: ["image/*"] }] },
    },
  } as MetadataRoute.Manifest;
}
