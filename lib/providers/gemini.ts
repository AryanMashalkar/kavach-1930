import { GoogleGenAI, Type, type Schema } from "@google/genai";
import { GEMINI_API_KEY, LIVE_STEP_TIMEOUT_MS, LIVE_TOTAL_BUDGET_MS, modelChain } from "../config";
import { factBase, playbook } from "../data";
import type { ActionOut, IntakeOut, PatternOut, PipelineInput, ScoreOut, VerifyOut } from "../types";
import type { Provider, ScoreContext } from "./types";

const str = { type: Type.STRING } as const;
const num = { type: Type.NUMBER } as const;
const strArray = { type: Type.ARRAY, items: str } as const;

const complaintSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    incident_datetime: str,
    mode_of_contact: str,
    amount_lost: str,
    narrative: str,
  },
  required: ["incident_datetime", "mode_of_contact", "amount_lost", "narrative"],
};

const SCHEMAS = {
  intake: {
    type: Type.OBJECT,
    properties: { transcript: str, language: str },
    required: ["transcript", "language"],
  } as Schema,
  pattern: {
    type: Type.OBJECT,
    properties: { pattern_ids: strArray },
    required: ["pattern_ids"],
  } as Schema,
  verify: {
    type: Type.OBJECT,
    properties: {
      claims: {
        type: Type.ARRAY,
        items: { type: Type.OBJECT, properties: { quote: str, fact_id: str }, required: ["quote", "fact_id"] },
      },
    },
    required: ["claims"],
  } as Schema,
  score: {
    type: Type.OBJECT,
    properties: {
      score: num,
      confidence: num,
      summary_en: str,
      summary_hi: str,
      evidence: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            quote: str,
            kind: { type: Type.STRING, enum: ["flag", "safe"] },
            why_en: str,
            why_hi: str,
            fact_id: { type: Type.STRING, nullable: true },
          },
          required: ["quote", "kind", "why_en", "why_hi"],
        },
      },
    },
    required: ["score", "confidence", "summary_en", "summary_hi", "evidence"],
  } as Schema,
  action: {
    type: Type.OBJECT,
    properties: {
      actions: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: { title_en: str, title_hi: str, detail_en: str, detail_hi: str },
          required: ["title_en", "title_hi", "detail_en", "detail_hi"],
        },
      },
      complaint: {
        type: Type.OBJECT,
        nullable: true,
        properties: { en: complaintSchema, hi: complaintSchema },
        required: ["en", "hi"],
      },
    },
    required: ["actions"],
  } as Schema,
};

const BASE_RULES = `You are part of Kavach-1930, a scam-detection pipeline protecting Indian families from "digital arrest" and UPI scams. Input may be Hindi, English or Hinglish. Return only JSON matching the schema. Never invent facts. All "quote" fields MUST be copied character for character from the transcript.`;

function withTimeout<T>(p: Promise<T>, label: string, ms: number): Promise<T> {
  let timer: NodeJS.Timeout;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${label} timed out`)), LIVE_STEP_TIMEOUT_MS);
  });
  return Promise.race([p, timeout]).finally(() => clearTimeout(timer));
}

export function createGeminiProvider(): Provider {
  const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY() });
  const deadline = Date.now() + LIVE_TOTAL_BUDGET_MS;

  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
  const isTransient = (e: unknown) => /(429|500|502|503|504)|overload|high demand|unavailable|rate|quota|resource_exhausted/i.test(String((e as Error)?.message ?? e));
  // The model that last worked is tried first so later steps skip a model that is overloaded.
  let preferred = 0;

  async function callModel(model: string, label: string, system: string, parts: object[], schema: Schema): Promise<string> {
    const res = await withTimeout(
      ai.models.generateContent({
        model,
        contents: [{ role: "user", parts }],
        config: {
          systemInstruction: `${BASE_RULES}
${system}`,
          responseMimeType: "application/json",
          responseSchema: schema,
          temperature: 0.1,
        },
      }),
      label,
      Math.min(LIVE_STEP_TIMEOUT_MS, Math.max(1000, deadline - Date.now())),
    );
    if (!res.text) throw new Error(`${label}: empty response`);
    return res.text;
  }

  async function call<T>(label: string, system: string, parts: object[], schema: Schema): Promise<T> {
    const chain = modelChain();
    let lastError: unknown;
    for (let i = preferred; i < chain.length; i++) {
      // One short retry on transient errors (429/503) before moving to the next model.
      for (let attempt = 0; attempt < 2; attempt++) {
        if (Date.now() >= deadline) throw new Error(`${label}: live time budget exhausted`);
        try {
          const text = await callModel(chain[i], label, system, parts, schema);
          const parsed = JSON.parse(text) as T;
          preferred = i;
          return parsed;
        } catch (e) {
          lastError = e;
          if (!isTransient(e) || attempt === 1) break;
          await sleep(1200);
        }
      }
    }
    throw lastError instanceof Error ? lastError : new Error(`${label} failed`);
  }

  const playbookText = JSON.stringify(
    playbook.patterns.map((p) => ({ id: p.id, name_en: p.name_en, markers: p.markers, ask: p.ask, severity: p.severity })),
  );
  const factsText = JSON.stringify(factBase.facts.map((f) => ({ id: f.id, claim_en: f.claim_en, fact_en: f.fact_en })));

  return {
    mode: "live",

    async intake(input: PipelineInput): Promise<IntakeOut> {
      if (input.kind === "text") {
        return { transcript: input.text.replace(/\r\n/g, "\n").trim(), language: "Auto" };
      }
      const media = { inlineData: { mimeType: input.mimeType, data: input.data.toString("base64") } };
      const instruction =
        input.kind === "audio"
          ? "Transcribe this call recording verbatim in its original language (Hindi in Devanagari, Hinglish as spoken). One line per speaker turn in the form '[mm:ss] Speaker: text', using labels Caller and Victim."
          : "Extract all text visible in this screenshot of a chat, SMS or notice, verbatim, one message per line as 'Sender: text'. Keep the original language.";
      return call<IntakeOut>("Intake", "You are the Intake agent.", [media, { text: instruction }], SCHEMAS.intake);
    },

    pattern(transcript: string): Promise<PatternOut> {
      return call<PatternOut>(
        "Pattern",
        `You are the Pattern agent. Choose the playbook pattern ids that match this conversation. Use "benign_bank_notice" only if it is a genuine, harmless service message. Return an empty list if nothing matches.\nPLAYBOOK: ${playbookText}`,
        [{ text: `TRANSCRIPT:\n${transcript}` }],
        SCHEMAS.pattern,
      );
    },

    verify(transcript: string, patternIds: string[]): Promise<VerifyOut> {
      return call<VerifyOut>(
        "Claim-Verifier",
        `You are the Claim-Verifier agent. Find sentences where someone claims authority or makes a factual claim that contradicts the fact base. For each, return the verbatim sentence fragment as quote and the id of the contradicting fact.\nFACTS: ${factsText}`,
        [{ text: `MATCHED PATTERNS: ${patternIds.join(", ") || "none"}\nTRANSCRIPT:\n${transcript}` }],
        SCHEMAS.verify,
      );
    },

    score(transcript: string, ctx: ScoreContext): Promise<ScoreOut> {
      return call<ScoreOut>(
        "Risk Scorer",
        `You are the Risk Scorer. Give a 0-100 risk score (0 harmless, 100 certain scam) and confidence 0-1. 70+ means scam, 30-69 suspicious, under 30 likely safe. Provide up to 6 evidence quotes. kind "flag" for red flags, "safe" for reassuring signals. fact_id must be an id from the fact base or omitted. Write summary and reasons in simple English and Hindi (Devanagari) suitable for an elderly reader.\nFACTS: ${factsText}`,
        [{ text: `PATTERNS: ${ctx.patternIds.join(", ") || "none"}\nCLAIM CHECKS: ${JSON.stringify(ctx.claims)}\nTRANSCRIPT:\n${transcript}` }],
        SCHEMAS.score,
      );
    },

    act(transcript: string, ctx): Promise<ActionOut> {
      return call<ActionOut>(
        "Action",
        `You are the Action agent. Write an urgency-ordered "do this now" list (most urgent first): hang up, do not transfer, call 1930 within the golden hour, block card/UPI, save evidence. Provide English and Hindi. If the verdict is SCAM or SUSPICIOUS also draft a complaint in cybercrime.gov.in field order (incident_datetime, mode_of_contact, amount_lost, narrative) in English and Hindi, from the victim's point of view; state clearly if the date or amount is unknown. Do not include the victim's Aadhaar, PAN, card or account numbers. If the verdict is LIKELY SAFE set complaint to null.`,
        [{ text: `VERDICT: ${ctx.verdict} (${ctx.score})\nPATTERNS: ${ctx.patternIds.join(", ") || "none"}\nTRANSCRIPT:\n${transcript}` }],
        SCHEMAS.action,
      );
    },
  };
}
