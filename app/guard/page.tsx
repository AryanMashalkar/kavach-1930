import type { Metadata } from "next";
import { GuardClient } from "@/components/GuardClient";

export const metadata: Metadata = { title: "Live Call Guard | Kavach-1930" };

export default function GuardPage() {
  return <GuardClient />;
}
