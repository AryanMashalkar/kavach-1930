import { findSampleById, findSampleByText } from "@/data/samples";
import { hasLiveKey } from "./config";
import { runPipeline } from "./pipeline";
import { createDemoProvider } from "./providers/demo";
import { createGeminiProvider } from "./providers/gemini";
import type { PipelineInput, StreamEvent } from "./types";

const DEMO_ONLY_MESSAGE =
  "Demo mode: no Gemini key is active, so only the built-in sample cases can be analysed. Pick one of the samples to see the full pipeline.";

/** Runs the pipeline and emits stream events. Never throws. */
export async function analyze(input: PipelineInput, emit: (e: StreamEvent) => void): Promise<void> {
  const sample =
    input.kind === "text" ? (findSampleById(input.sampleId) ?? findSampleByText(input.text)) : undefined;
  const sampleInput: PipelineInput | undefined = sample ? { kind: "text", text: sample.intake.transcript, outLang: input.outLang } : undefined;

  const runDemo = async () => {
    const result = await runPipeline(sampleInput!, createDemoProvider(sample!), emit, sample!.id);
    emit({ type: "result", data: result });
  };

  try {
    if (!hasLiveKey()) {
      if (!sample) {
        emit({ type: "error", code: "demo_only", message: DEMO_ONLY_MESSAGE });
        return;
      }
      await runDemo();
      return;
    }

    try {
      const result = await runPipeline(sampleInput ?? input, createGeminiProvider(input.outLang), emit, sample?.id ?? null);
      emit({ type: "result", data: result });
    } catch (liveError) {
      console.error("[analyze] live pipeline failed:", (liveError as Error).message);
      if (!sample) {
        emit({
          type: "error",
          code: "ai_unavailable",
          message: "The AI service is busy or did not respond. Please try again in a moment, or try a built-in sample.",
        });
        return;
      }
      emit({ type: "fallback", reason: "The live AI service did not respond, so a cached demo result is shown." });
      await runDemo();
    }
  } catch (e) {
    console.error("[analyze] failed:", (e as Error).message);
    emit({ type: "error", code: "ai_unavailable", message: "Something went wrong while analysing this input. Please try a built-in sample." });
  }
}
