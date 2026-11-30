import type { Metadata } from "next";
import { BusinessClient } from "@/components/BusinessClient";

export const metadata: Metadata = {
  title: "Business and market | Kavach-1930",
  description: "Investor brief: cited problem size, TAM/SAM/SOM, revenue lines, unit economics, competition, roadmap to 2036 and regulatory tailwinds.",
};

export default function BusinessPage() {
  return <BusinessClient />;
}
