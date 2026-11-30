import type { Metadata } from "next";
import { RescueClient } from "@/components/RescueClient";

export const metadata: Metadata = { title: "Golden-Hour Rescue | Kavach-1930" };

export default function RescuePage() {
  return <RescueClient />;
}
