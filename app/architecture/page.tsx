import type { Metadata } from "next";
import { ArchitectureClient } from "@/components/ArchitectureClient";

export const metadata: Metadata = {
  title: "Architecture | Kavach-1930",
  description: "How a check flows: intake, one structured Gemini call with model fallback, quote verifier, PII guard, verdict. Plus Live Guard, demo mode and privacy notes.",
};

export default function ArchitecturePage() {
  return <ArchitectureClient />;
}
