import type { Metadata } from "next";
import { AcademyClient } from "@/components/AcademyClient";

export const metadata: Metadata = { title: "Kavach Academy: Scam Simulator | Kavach-1930", description: "Practise six realistic scam conversations in a safe simulator. Get coached on every reply and earn a Scam-Proof certificate." };

export default function AcademyPage() {
  return <AcademyClient />;
}
