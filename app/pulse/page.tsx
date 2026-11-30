import type { Metadata } from "next";
import { PulseClient } from "@/components/PulseClient";

export const metadata: Metadata = { title: "National Scam Pulse | Kavach-1930", description: "Trending scam types, a state-wise heat map and the newest scam playbook patterns. Demo data." };

export default function PulsePage() {
  return <PulseClient />;
}
