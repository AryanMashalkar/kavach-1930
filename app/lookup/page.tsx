import type { Metadata } from "next";
import { LookupClient } from "@/components/LookupClient";
import { SEED_BLOCKLIST } from "@/data/blocklist";

export const metadata: Metadata = { title: "Suspect Lookup | Kavach-1930", description: "Paste a phone number, UPI ID or link and get a plain-language risk check before you call back, pay or click." };

export default function LookupPage() {
  return <LookupClient blocklist={SEED_BLOCKLIST} />;
}
