import { Type, type Schema } from "@google/genai";
import { GUARD_STEP_TIMEOUT_MS, GUARD_TOTAL_BUDGET_MS, guardModelChain } from "../config";
import { playbook } from "../data";
import { attemptTimeout, createClient, requestConfig, runChain } from "./gemini-core";

const str = { type: Type.STRING } as const;

const GUARD_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    segment: str,
    score: { type: Type.NUMBER },
    pattern_ids: { type: Type.ARRAY, items: str },
    flags: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: { quote: str, label_en: str, label_hi: str, why_en: str, why_hi: str },
        required: ["quote", "label_en", "label_hi", "why_en", "why_hi"],
        propertyOrdering: ["quote", "label_en", "label_hi", "why_en", "why_hi"],
      },
    },
  },
  required: ["segment", "score", "pattern_ids", "flags"],
  propertyOrdering: ["segment", "score", "pattern_ids", "flags"],
};

const playbookText = JSON.stringify(playbook.patterns.map((p) => ({ id: p.id, name_en: p.name_en, markers: p.markers })));

const SYSTEM = `You are the Kavach Live Call Guard. You see the rolling transcript of a phone call that is happening right now, and sometimes a new audio chunk of it.
- If an audio chunk is attached, transcribe it verbatim (Hindi in Devanagari, Hinglish as spoken) into "segment" as lines like 'Caller: text' or 'Victim: text'. If there is no audio, set segment to an empty string.
- Judge the WHOLE conversation so far (prior transcript plus the new segment): score 0-100 (0 harmless, 100 certain scam; 70+ means hang up now).
- flags: at most 5 red flags. quote MUST be copied character for character from the prior transcript or the new segment. label_en and label_hi are 2 to 6 words; why_en and why_hi are one short sentence for an elderly listener (Hindi in Devanagari).
- pattern_ids: matching playbook ids, or an empty list.
Be fast and concise.
PLAYBOOK: ${playbookText}`;

export interface GuardModelOutput {
  segment: string;
  score: number;
  pattern_ids: string[];
  flags: { quote: string; label_en: string; label_hi: string; why_en: string; why_hi: string }[];
}

/** One lightweight, short-timeout model call for a chunk. Lite model first, then the main models. */
export async function analyzeChunkLive(prior: string, audio?: { mimeType: string; data: Buffer }): Promise<{ out: GuardModelOutput; model: string }> {
  const ai = createClient();
  const deadline = Date.now() + GUARD_TOTAL_BUDGET_MS;
  const parts: object[] = [];
  if (audio) parts.push({ inlineData: { mimeType: audio.mimeType, data: audio.data.toString("base64") } });
  parts.push({ text: `PRIOR TRANSCRIPT:\n${prior || "(call just started)"}` });

  const { value } = await runChain(guardModelChain(), deadline, "Guard", async (a) => {
    const model = a.model;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), attemptTimeout(a, GUARD_STEP_TIMEOUT_MS));
    try {
      const res = await ai.models.generateContent({
        model,
        contents: [{ role: "user", parts }],
        config: requestConfig({ ai, model, label: "Guard", system: SYSTEM, parts, schema: GUARD_SCHEMA, timeoutMs: 0, maxOutputTokens: 1200 }, controller.signal),
      });
      if (!res.text) throw new Error("Guard: empty response");
      return { out: JSON.parse(res.text) as GuardModelOutput, model };
    } catch (e) {
      if (controller.signal.aborted) throw new Error("Guard call timed out");
      throw e;
    } finally {
      clearTimeout(timer);
    }
  });
  return value;
}
