import type { Metadata } from "next";
import { EvalClient } from "@/components/EvalClient";
import results from "@/data/eval-results.json";
import { EVAL_CASES } from "@/data/eval-cases";

export const metadata: Metadata = {
  title: "Evaluation | Kavach-1930",
  description: "Labeled synthetic transcripts scored for accuracy, precision, recall and false-positive rate, with a confusion matrix and per-case results.",
};

export default function EvalPage() {
  const meta = EVAL_CASES.map((c) => ({ id: c.id, title: c.title, label: c.label, type: c.type, basis: c.basis, text: c.text, category: c.category }));
  return <EvalClient results={results as never} meta={meta} />;
}
