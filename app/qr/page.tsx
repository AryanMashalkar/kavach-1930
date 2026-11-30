import type { Metadata } from "next";
import { QrClient } from "@/components/QrClient";
import { SEED_BLOCKLIST } from "@/data/blocklist";

export const metadata: Metadata = {
  title: "QR / UPI Scanner | Kavach-1930",
  description: "Scan a QR code before you pay: Kavach decodes UPI payment intents, explains what scanning would do, and flags scam signs, in English and Hindi.",
};

export default function QrPage() {
  return <QrClient blocklist={SEED_BLOCKLIST} />;
}
