export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function toAnalyze(origin: string, text: string, file = false) {
  const url = new URL("/analyze", origin);
  if (file) url.searchParams.set("share", "file_unsupported");
  else if (text) url.searchParams.set("shared", text.slice(0, 4000));
  return Response.redirect(url, 303);
}

/** Fallback for the Android share target when the service worker is not controlling the page. */
export async function POST(req: Request) {
  const origin = new URL(req.url).origin;
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return toAnalyze(origin, "");
  }
  const text = [form.get("title"), form.get("text"), form.get("url")].filter((v): v is string => typeof v === "string" && v.trim().length > 0).join("\n").trim();
  if (text) return toAnalyze(origin, text);
  return toAnalyze(origin, "", form.get("media") instanceof File);
}

export async function GET(req: Request) {
  const u = new URL(req.url);
  const text = ["title", "text", "url"].map((k) => u.searchParams.get(k)).filter((v): v is string => !!v && v.trim().length > 0).join("\n").trim();
  return toAnalyze(u.origin, text);
}
