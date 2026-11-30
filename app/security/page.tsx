import type { Metadata } from "next";
import { SecurityClient } from "@/components/SecurityClient";

export const metadata: Metadata = {
  title: "Security | Kavach-1930",
  description: "Threat model, OWASP Top 10 for LLM Applications mapping, SSRF protections, privacy by design, rate limiting and responsible disclosure for Kavach-1930.",
};

export default function SecurityPage() {
  return <SecurityClient />;
}
