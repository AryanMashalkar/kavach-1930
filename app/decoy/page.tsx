import type { Metadata } from "next";
import { DecoyClient } from "@/components/DecoyClient";

export const metadata: Metadata = {
  title: "Kavach Decoy | Kavach-1930",
  description: "An AI scam-baiting decoy for WhatsApp and SMS scams. Kamla Devi ji stalls the scammer and gets them to reveal their UPI ID, number and link. You stay in control.",
};

export default function DecoyPage() {
  return <DecoyClient />;
}
