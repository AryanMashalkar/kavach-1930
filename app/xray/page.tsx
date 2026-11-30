import type { Metadata } from "next";
import { XrayClient } from "@/components/XrayClient";
import { DEMO_EXAMPLES } from "@/lib/xray";

export const metadata: Metadata = {
  title: "Link X-ray | Kavach-1930",
  description: "Safely inspect a suspicious link: redirect chain, domain age, certificate, page text and brand-impersonation check, with a plain-language verdict in English and Hindi.",
};

export default function XrayPage() {
  return <XrayClient examples={DEMO_EXAMPLES.map(({ url, label }) => ({ url, label }))} />;
}
