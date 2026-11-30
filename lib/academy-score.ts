import { SCENARIOS, levelFor, maxPoints } from "@/data/academy";

/** Best points earned per scenario id (replaying keeps the best result). */
export type Progress = Record<string, number>;

export function scoreFromProgress(progress: Progress) {
  const done = SCENARIOS.filter((s) => typeof progress[s.id] === "number");
  if (!done.length) return { score: 0, completed: 0, total: SCENARIOS.length };
  const pts = done.reduce((sum, s) => sum + Math.min(progress[s.id], maxPoints(s)), 0);
  const max = done.reduce((sum, s) => sum + maxPoints(s), 0);
  return { score: Math.round((pts / max) * 100), completed: done.length, total: SCENARIOS.length };
}

export function certificateLines(o: { name: string; score: number; completed: number; date: Date; lang: "en" | "hi" }): string[] {
  const hi = o.lang === "hi";
  const level = levelFor(o.score).name[o.lang];
  const date = o.date.toLocaleDateString(hi ? "hi-IN" : "en-IN", { day: "numeric", month: "long", year: "numeric" });
  return [
    hi ? "स्कैम-प्रूफ़ प्रमाणपत्र" : "Scam-Proof Certificate",
    hi ? "यह प्रमाणित किया जाता है कि" : "This certifies that",
    o.name,
    hi ? `ने कवच अकादमी में स्कैम-प्रूफ़ स्कोर ${o.score}/100 हासिल किया` : `earned a Scam-Proof Score of ${o.score}/100 in Kavach Academy`,
    `${hi ? "बैज" : "Badge"}: ${level}`,
    `${hi ? "परिदृश्य" : "Scenarios"}: ${o.completed}/${SCENARIOS.length}  |  ${date}`,
  ];
}
