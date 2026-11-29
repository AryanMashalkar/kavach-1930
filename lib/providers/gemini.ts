import { Type, type Schema } from "@google/genai";
import { LIVE_STEP_TIMEOUT_MS, LIVE_TOTAL_BUDGET_MS, modelChain } from "../config";
import { factBase, playbook } from "../data";
import { completedMembers } from "../stream-json";
import type { FullOut, IntakeOut, PipelineInput, SectionId } from "../types";
import { createClient, requestConfig, runChain } from "./gemini-core";
import type { Provider, SectionHandler } from "./types";

const str = { type: Type.STRING } as const;
const num = { type: Type.NUMBER } as const;
const strArray = { type: Type.ARRAY, items: str } as const;

const complaintSchema: Schema = {
  type: Type.OBJECT,
  properties: { incident_datetime: str, mode_of_contact: str, amount_lost: str, narrative: str },
  required: ["incident_datetime", "mode_of_contact", "amount_lost", "narrative"],
  propertyOrdering: ["incident_datetime", "mode_of_contact", "amount_lost", "narrative"],
};

const INTAKE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: { transcript: str, language: str },
  required: ["transcript", "language"],
};

/**
 * One schema for the whole analysis. propertyOrdering fixes the order in which the model writes the
 * sections, so the stream can reveal Pattern, Claim-Verifier, Risk Scorer and Action as each one completes.
 */
const FULL_ORDER = ["pattern_ids", "claims", "score", "confidence", "summary_en", "summary_hi", "evidence", "actions", "complaint"];
const FULL_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    pattern_ids: strArray,
    claims: {
      type: Type.ARRAY,
      items: { type: Type.OBJECT, properties: { quote: str, fact_id: str }, required: ["quote", "fact_id"], propertyOrdering: ["quote", "fact_id"] },
    },
    score: num,
    confidence: num,
    summary_en: str,
    summary_hi: str,
    evidence: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: { quote: str, kind: { type: Type.STRING, enum: ["flag", "safe"] }, why_en: str, why_hi: str, fact_id: { type: Type.STRING, nullable: true } },
        required: ["quote", "kind", "why_en", "why_hi"],
        propertyOrdering: ["quote", "kind", "why_en", "why_hi", "fact_id"],
      },
    },
    actions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: { title_en: str, title_hi: str, detail_en: str, detail_hi: str },
        required: ["title_en", "title_hi", "detail_en", "detail_hi"],
        propertyOrdering: ["title_en", "title_hi", "detail_en", "detail_hi"],
      },
    },
    complaint: {
      type: Type.OBJECT,
      nullable: true,
      properties: { en: complaintSchema, hi: complaintSchema },
      required: ["en", "hi"],
      propertyOrdering: ["en", "hi"],
    },
  },
  required: FULL_ORDER,
  propertyOrdering: FULL_ORDER,
};

/** Section completion rules: a section is done when its last member has fully arrived. */
const SECTION_DONE: { section: SectionId; key: string }[] = [
  { section: "pattern", key: "pattern_ids" },
  { section: "verifier", key: "claims" },
  { section: "scorer", key: "evidence" },
  { section: "action", key: "complaint" },
];

const playbookText = JSON.stringify(playbook.patterns.map((p) => ({ id: p.id, name_en: p.name_en, markers: p.markers, ask: p.ask, severity: p.severity })));
const factsText = JSON.stringify(factBase.facts.map((f) => ({ id: f.id, claim_en: f.claim_en, fact_en: f.fact_en })));

const ANALYZE_SYSTEM = `You are the whole Kavach analysis team in one pass. Fill every field in the order of the schema.
1. pattern_ids: playbook pattern ids that match the conversation. Use "benign_bank_notice" only for a genuine, harmless service message. Empty list if nothing matches.
2. claims: sentences where someone claims authority or states something the fact base contradicts. quote is a verbatim fragment, fact_id an id from the fact base.
3. score 0-100 (0 harmless, 100 certain scam; 70+ scam, 30-69 suspicious, under 30 likely safe) and confidence 0-1, then summary_en and summary_hi (simple language an elderly reader understands, Hindi in Devanagari), each at most 45 words.
4. evidence: at most 5 quotes (verbatim, short). kind "flag" for red flags, "safe" for reassuring signals. why_en and why_hi are one short sentence each. fact_id from the fact base or null.
5. actions: 4 to 5 urgency-ordered "do this now" steps (hang up, do not transfer, call 1930 within the golden hour, block card/UPI, save evidence) in English and Hindi, titles under 15 words, details one sentence.
6. complaint: if the verdict would be SCAM or SUSPICIOUS, a complaint in cybercrime.gov.in field order (incident_datetime, mode_of_contact, amount_lost, narrative) in English and Hindi, from the victim's point of view, narrative at most 80 words, saying clearly if the date or amount is unknown. Never include the victim's Aadhaar, PAN, card or account numbers. If likely safe, complaint is null.
PLAYBOOK: ${playbookText}
FACTS: ${factsText}`;

const INTAKE_SYSTEM = "You are the Intake agent. Return the transcript and its language.";

export function createGeminiProvider(): Provider {
  const ai = createClient();
  const deadline = Date.now() + LIVE_TOTAL_BUDGET_MS;
  // The model that last worked is tried first so a later call skips a model that is overloaded.
  let preferred = 0;

  async function runStream(model: string, transcript: string, onSection: SectionHandler, reported: Set<SectionId>): Promise<FullOut> {
    const controller = new AbortController();
    const ms = Math.min(LIVE_STEP_TIMEOUT_MS, Math.max(1000, deadline - Date.now()));
    const timer = setTimeout(() => controller.abort(new Error("Analysis timed out")), ms);
    try {
      const stream = await ai.models.generateContentStream({
        model,
        contents: [{ role: "user", parts: [{ text: `TRANSCRIPT:\n${transcript}` }] }],
        config: requestConfig({ ai, model, label: "Analysis", system: ANALYZE_SYSTEM, parts: [], schema: FULL_SCHEMA, timeoutMs: ms }, controller.signal),
      });
      let text = "";
      for await (const chunk of stream) {
        text += chunk.text ?? "";
        const members = completedMembers(text) as Partial<FullOut>;
        for (const { section, key } of SECTION_DONE) {
          if (key in members && !reported.has(section)) {
            reported.add(section);
            onSection(section, members);
          }
        }
      }
      const full = JSON.parse(text) as FullOut;
      if (!full || typeof full !== "object") throw new Error("Analysis: malformed response");
      return full;
    } catch (e) {
      if (controller.signal.aborted) throw new Error("Analysis timed out");
      throw e;
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    mode: "live",

    async intake(input: PipelineInput): Promise<IntakeOut> {
      if (input.kind === "text") return { transcript: input.text.replace(/\r\n/g, "\n").trim(), language: "Auto" };
      const media = { inlineData: { mimeType: input.mimeType, data: input.data.toString("base64") } };
      const instruction =
        input.kind === "audio"
          ? "Transcribe this call recording verbatim in its original language (Hindi in Devanagari, Hinglish as spoken). One line per speaker turn in the form '[mm:ss] Speaker: text', using labels Caller and Victim."
          : "Extract all text visible in this screenshot of a chat, SMS or notice, verbatim, one message per line as 'Sender: text'. Keep the original language.";
      const chain = modelChain();
      const { value, index } = await runChain(
        chain,
        deadline,
        "Intake",
        async (model) => {
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), Math.min(LIVE_STEP_TIMEOUT_MS, Math.max(1000, deadline - Date.now())));
          try {
            const res = await ai.models.generateContent({
              model,
              contents: [{ role: "user", parts: [media, { text: instruction }] }],
              config: requestConfig({ ai, model, label: "Intake", system: INTAKE_SYSTEM, parts: [], schema: INTAKE_SCHEMA, timeoutMs: 0 }, controller.signal),
            });
            if (!res.text) throw new Error("Intake: empty response");
            return JSON.parse(res.text) as IntakeOut;
          } catch (e) {
            if (controller.signal.aborted) throw new Error("Intake timed out");
            throw e;
          } finally {
            clearTimeout(timer);
          }
        },
        preferred,
      );
      preferred = index;
      return value;
    },

    async analyze(transcript, onSection) {
      const reported = new Set<SectionId>();
      const { value, index } = await runChain(modelChain(), deadline, "Analysis", (model) => runStream(model, transcript, onSection, reported), preferred);
      preferred = index;
      return value;
    },
  };
}
