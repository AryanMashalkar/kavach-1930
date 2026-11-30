"""Fill the BUILD 2036 prototype submission template with Kavach-1930 content.
Usage (from deck/): python build_deck.py  ->  Kavach-1930_BUILD2036_Submission.pptx"""
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE, MSO_CONNECTOR
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from PIL import Image
import os

SHOTS = "../docs/screenshots"
NAVY, INK, SAFF, RED, GREEN, MUTED, WHITE = (RGBColor(0x0B, 0x15, 0x30), RGBColor(0x1F, 0x29, 0x37), RGBColor(0xE8, 0x8A, 0x00),
                                             RGBColor(0xC6, 0x28, 0x28), RGBColor(0x1B, 0x7F, 0x4C), RGBColor(0x55, 0x60, 0x70), RGBColor(0xFF, 0xFF, 0xFF))
TINT = RGBColor(0xF3, 0xF5, 0xFA)
FONT = "Calibri"

p = Presentation("template.pptx")
S = list(p.slides)


def title_box(slide):
    return [sh for sh in slide.shapes if sh.has_text_frame][0]


def set_title(slide, text, top=0.92, size=22):
    old = title_box(slide); old._element.getparent().remove(old._element)
    tb = slide.shapes.add_textbox(Inches(0.45), Inches(top), Inches(9.1), Inches(0.5))
    tf = tb.text_frame; tf.word_wrap = True; tf.vertical_anchor = MSO_ANCHOR.TOP
    tf.margin_left = tf.margin_right = Inches(0.05); tf.margin_top = tf.margin_bottom = 0
    r = tf.paragraphs[0].add_run(); r.text = text
    r.font.size, r.font.bold, r.font.name, r.font.color.rgb = Pt(size), True, FONT, NAVY


def text(slide, x, y, w, h, items, size=12, color=INK, bold_first=False, bullet=False, align=PP_ALIGN.LEFT, anchor=MSO_ANCHOR.TOP):
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame; tf.word_wrap = True; tf.vertical_anchor = anchor
    tf.margin_left = tf.margin_right = Inches(0.05); tf.margin_top = tf.margin_bottom = Inches(0.03)
    for i, it in enumerate(items if isinstance(items, list) else [items]):
        para = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        para.alignment = align; para.space_after = Pt(3)
        runs = it if isinstance(it, tuple) else (None, it)
        label, body = runs
        if bullet:
            r0 = para.add_run(); r0.text = "▸ "; r0.font.size = Pt(size); r0.font.color.rgb = SAFF; r0.font.name = FONT
        if label:
            r = para.add_run(); r.text = label + " "; r.font.bold = True; r.font.size = Pt(size); r.font.color.rgb = NAVY; r.font.name = FONT
        r = para.add_run(); r.text = body; r.font.size = Pt(size); r.font.name = FONT
        r.font.color.rgb = color; r.font.bold = bold_first and i == 0
    return tb


def card(slide, x, y, w, h, fill=TINT, line=None):
    s = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h))
    s.adjustments[0] = 0.08
    s.fill.solid(); s.fill.fore_color.rgb = fill
    if line is None: s.line.fill.background()
    else: s.line.color.rgb = line; s.line.width = Pt(1)
    s.shadow.inherit = False
    return s


def pic(slide, name, x, y, w, h, border=True):
    """Fit an image inside the box, centred, preserving aspect ratio."""
    path = os.path.join(SHOTS, name)
    iw, ih = Image.open(path).size
    scale = min(w / iw, h / ih)
    pw, ph = iw * scale, ih * scale
    px, py = x + (w - pw) / 2, y + (h - ph) / 2
    im = slide.shapes.add_picture(path, Inches(px), Inches(py), Inches(pw), Inches(ph))
    if border:
        im.line.color.rgb = RGBColor(0xC9, 0xD1, 0xE0); im.line.width = Pt(0.75)
    return im


def stat(slide, x, y, w, big, small, color=SAFF):
    card(slide, x, y, w, 1.05)
    text(slide, x, y + 0.08, w, 0.55, big, size=24, color=color, align=PP_ALIGN.CENTER, bold_first=True)
    text(slide, x + 0.08, y + 0.6, w - 0.16, 0.42, small, size=10, color=MUTED, align=PP_ALIGN.CENTER)


# ---------- 1. Title ----------
s = S[0]
boxes = {sh.text_frame.text.strip(): sh for sh in s.shapes if sh.has_text_frame}
def fill_label(sh, label, value, size=16):
    tf = sh.text_frame; tf.clear()
    r = tf.paragraphs[0].add_run(); r.text = label + " "; r.font.bold = True; r.font.size = Pt(size); r.font.name = FONT; r.font.color.rgb = NAVY
    r = tf.paragraphs[0].add_run(); r.text = value; r.font.size = Pt(size); r.font.name = FONT; r.font.color.rgb = INK
fill_label(boxes["Team Name :"], "Team Name :", "Kavach-1930")
fill_label(boxes["Team Leader Name :"], "Team Leader Name :", "Aryan Mashalkar")
PS = boxes["Problem Statement :"]; PS.top = Inches(4.62)
fill_label(boxes["Problem Statement :"], "Problem Statement :", "Frontier 03 · Digital Infrastructure: an AI trust layer against “digital arrest” & UPI scams", size=14)

# ---------- 2. Brief ----------
s = S[1]; set_title(s, "Brief about the Prototype")
text(s, 0.45, 1.5, 5.2, 3.7, [
    ("Kavach-1930", "is an AI shield for Indian families against “digital arrest” and UPI scams."),
    ("Input:", "a call recording, live call on speaker, WhatsApp chat, screenshot, SMS, link or QR code."),
    ("Output in seconds:", "SCAM / SUSPICIOUS / SAFE verdict with a 0–100 risk score, the exact sentences that give it away (verified word-for-word), a Hindi/English explanation, and an auto-drafted complaint for 1930 / cybercrime.gov.in."),
    ("Hero:", "Live Call Guard flashes HANG UP NOW · यह फ्रॉड है mid-call; Kavach Decoy wastes a scammer’s time while extracting his UPI ID, number and links."),
    ("For banks:", "public API, fraud-team console with fraud-ring graph and STIX 2.1 export."),
], size=12, bullet=True)
pic(s, "home-desktop.png", 5.85, 1.5, 3.7, 3.6)

# ---------- 3. Opportunity ----------
s = S[2]; set_title(s, "Opportunity: why Kavach is different")
cols = [
    ("How is it different?", ["Caller-ID apps flag numbers; Kavach reads the conversation itself and explains WHY it is a scam.",
                              "Every evidence quote is verified verbatim: no hallucinated evidence.",
                              "Goes past detection: complaint drafting, golden-hour rescue, decoy intel."]),
    ("How does it solve it?", ["Live Call Guard warns DURING the call, before money moves.",
                               "Hindi-first, voice + read-aloud for elders.",
                               "QR & Link X-ray stop the two most common UPI traps.",
                               "Rescue mode: 1930 countdown + freeze steps."]),
    ("USP", ["Real case: ₹7 crore lost to a fake “Supreme Court” hearing (2024). Kavach flags that exact script.",
             "Consumer app + B2B API from one engine.",
             "Built like a security company: injection-resistant, SSRF-safe, privacy-by-design."]),
]
for i, (h, items) in enumerate(cols):
    x = 0.45 + i * 3.08
    card(s, x, 1.55, 2.9, 3.0)
    text(s, x + 0.12, 1.65, 2.7, 0.4, h, size=15, color=SAFF, bold_first=True)
    text(s, x + 0.12, 2.1, 2.7, 3.0, items, size=12.5, bullet=True)

# ---------- 4. Features ----------
s = S[3]; set_title(s, "Features offered by the solution")
feats = [
    ("Scam Analyzer", "audio / image / text → verdict, verified quotes, complaint"),
    ("Live Call Guard", "rolling risk meter + full-screen HANG UP alarm"),
    ("Kavach Decoy", "AI persona stalls scammers, extracts intel"),
    ("QR / UPI Scanner", "shows a QR will SEND money, not receive it"),
    ("Link X-ray", "redirects, RDAP domain age, TLS, look-alikes"),
    ("Golden-Hour Rescue", "1930 countdown, freeze steps, evidence list"),
    ("Family Shield", "one-tap WhatsApp/SMS alert to family"),
    ("Kavach Academy", "scam simulator, Scam-Proof Score certificate"),
    ("Bank Console & API", "auto-triage, fraud rings, STIX 2.1 export"),
]
for i, (h, d) in enumerate(feats):
    r, c = divmod(i, 3)
    x, y = 0.45 + c * 3.08, 1.55 + r * 1.22
    card(s, x, y, 2.9, 1.08)
    text(s, x + 0.1, y + 0.08, 2.7, 0.35, h, size=13, color=NAVY, bold_first=True)
    text(s, x + 0.1, y + 0.45, 2.7, 0.6, d, size=10.5, color=MUTED)

# ---------- 5. Process flow ----------
s = S[4]; set_title(s, "Process flow: from suspicious call to safe outcome")
steps = [("1 · Intake", "Call audio, mic, chat, screenshot, link or QR"),
         ("2 · Normalise", "Strip zero-width & homoglyphs, flag prompt injection"),
         ("3 · AI analysis", "One structured Gemini call, hedged model fallback"),
         ("4 · Verify", "Quotes checked verbatim; PII masked"),
         ("5 · Act", "Verdict, alarm, complaint, rescue, family alert")]
w, gap, y = 1.62, 0.25, 1.75
for i, (h, d) in enumerate(steps):
    x = 0.45 + i * (w + gap)
    fill = RED if i == 4 else NAVY
    sh = card(s, x, y, w, 1.45, fill=fill)
    text(s, x + 0.08, y + 0.1, w - 0.16, 0.35, h, size=12.5, color=WHITE, bold_first=True)
    text(s, x + 0.08, y + 0.5, w - 0.16, 0.9, d, size=10, color=WHITE)
    if i < 4:
        a = s.shapes.add_shape(MSO_SHAPE.RIGHT_ARROW, Inches(x + w + 0.03), Inches(y + 0.6), Inches(0.19), Inches(0.25))
        a.fill.solid(); a.fill.fore_color.rgb = SAFF; a.line.fill.background()
card(s, 0.45, 3.5, 9.1, 1.7)
text(s, 0.6, 3.58, 8.8, 0.35, "Use cases", size=13, color=SAFF, bold_first=True)
text(s, 0.6, 3.95, 4.3, 1.2, [("Citizen:", "checks a “CBI officer” call → SCAM 97 → hangs up, alerts family, files 1930 complaint."),
                              ("Already paid?", "Rescue mode starts the golden-hour countdown and freeze steps.")], size=10.5, bullet=True)
text(s, 5.0, 3.95, 4.4, 1.2, [("Bank fraud team:", "flagged calls auto-triaged; shared UPI IDs cluster into fraud rings; export to SOC as STIX 2.1."),
                              ("Developers:", "POST /api/v1/analyze with a sandbox key.")], size=10.5, bullet=True)

# ---------- 6. Wireframes / mock ----------
s = S[5]; set_title(s, "Product screens (mobile-first)")
for i, (n, cap) in enumerate([("home-mobile.png", "Home"), ("analyze-result-mobile.png", "Verdict + evidence"),
                              ("guard-mobile.png", "Live Call Guard"), ("qr-mobile.png", "QR / UPI scanner"), ("rescue-mobile.png", "Golden-hour rescue")]):
    x = 0.45 + i * 1.84
    pic(s, n, x, 1.5, 1.7, 3.3)
    text(s, x, 4.85, 1.7, 0.3, cap, size=10, color=MUTED, align=PP_ALIGN.CENTER)

# ---------- 7. Architecture ----------
s = S[6]; set_title(s, "Architecture of the proposed solution")
pic(s, "architecture-desktop.png", 0.45, 1.5, 5.4, 3.7)
text(s, 6.0, 1.5, 3.55, 3.7, [
    ("Frontend:", "Next.js App Router PWA, Hindi/English, share target."),
    ("API routes:", "/api/analyze, /api/guard, /api/xray, /api/v1/analyze (rate-limited)."),
    ("AI layer:", "Gemini via @google/genai, structured JSON, hedged multi-model race, timeouts."),
    ("Trust layer:", "quote verifier, PII guard, injection detector, SSRF-safe fetcher."),
    ("Data:", "versioned scam playbook + fact base with official sources. No database; nothing stored."),
    ("Resilience:", "demo-mode cache keeps flagship flows working offline."),
], size=10.5, bullet=True)

# ---------- 8. Technologies ----------
s = S[7]; set_title(s, "Technologies used")
tech = [("Frontend", "Next.js · React · TypeScript · Tailwind CSS · PWA (service worker, share target)"),
        ("AI", "Google Gemini (gemini-3.1-flash-lite primary, hedged fallback chain) · structured JSON output · Web Speech API (hi-IN read-aloud)"),
        ("Security", "Prompt-injection detector & normaliser · SSRF guard with DNS pinning · RDAP · TLS inspection · rate limiting · PII masking"),
        ("Interop", "REST API (/api/v1/analyze) · STIX 2.1 & CSV export · jsQR · jsPDF complaint export"),
        ("Quality", "150+ automated checks · live Gemini eval harness (68 cases incl. adversarial) · Playwright browser tests"),
        ("Deploy", "Vercel serverless · env-configured models · zero-database, privacy-by-design")]
for i, (h, d) in enumerate(tech):
    y = 1.5 + i * 0.62
    card(s, 0.45, y, 9.1, 0.54)
    text(s, 0.6, y + 0.04, 1.4, 0.46, h, size=13, color=SAFF, bold_first=True, anchor=MSO_ANCHOR.MIDDLE)
    text(s, 2.0, y + 0.04, 7.45, 0.46, d, size=11, anchor=MSO_ANCHOR.MIDDLE)

# ---------- 9. Cost ----------
s = S[8]; set_title(s, "Estimated implementation cost")
stat(s, 0.45, 1.55, 2.15, "≈ ₹0.35", "AI cost per check (estimate)")
stat(s, 2.75, 1.55, 2.15, "₹2", "B2B API price per check (proposed)")
stat(s, 5.05, 1.55, 2.15, "≈ 83%", "gross margin before hosting (estimate)", color=GREEN)
stat(s, 7.35, 1.55, 2.2, "₹0", "prototype hosting (Vercel + Gemini free tiers)", color=GREEN)
text(s, 0.45, 2.8, 9.1, 2.4, [
    ("Pilot (90 days, proposed):", "cloud + AI usage for ~50,000 checks ≈ ₹20k–25k; one engineer + part-time designer."),
    ("Scale:", "serverless, so cost grows linearly with checks; hedged requests roughly double AI cost only on slow calls."),
    ("Revenue lines:", "per-check API for banks / UPI apps / telcos, enterprise scam-awareness training (Kavach Academy), B2G with I4C / state cyber cells."),
    ("Note:", "all figures are estimates from public Gemini pricing and stated assumptions; details on the in-app /business page."),
], size=11.5, bullet=True)

# ---------- 10. Snapshots ----------
s = S[9]; set_title(s, "Snapshots of the prototype")
grid = [("decoy" if os.path.exists(os.path.join(SHOTS, "decoy-desktop.png")) else "guard-desktop.png", "Live Call Guard"),
        ("console-graph.png", "Fraud-ring graph"), ("xray.png", "Link X-ray"),
        ("analyze-desktop.png", "Scam Analyzer"), ("business-desktop.png", "Business model"), ("rescue-desktop.png", "Golden-hour rescue")]
grid[0] = ("guard-desktop.png", "Live Call Guard")
for i, (n, cap) in enumerate(grid):
    r, c = divmod(i, 3)
    x, y = 0.45 + c * 3.08, 1.45 + r * 1.9
    pic(s, n, x, y, 2.9, 1.55)
    text(s, x, y + 1.55, 2.9, 0.28, cap, size=10, color=MUTED, align=PP_ALIGN.CENTER)

# ---------- 11. Performance ----------
s = S[10]; set_title(s, "Prototype performance & benchmarking")
stat(s, 0.45, 1.5, 2.15, "56 / 56", "scored cases correct (live Gemini, 68-case set)", color=GREEN)
stat(s, 2.75, 1.5, 2.15, "0", "false alarms on 17 genuine messages incl. hard negatives", color=GREEN)
stat(s, 5.05, 1.5, 2.15, "5 / 5", "adversarial cases (prompt injection, obfuscation)")
stat(s, 7.35, 1.5, 2.2, "≈ 4.5 s", "median live analysis latency (hedged)")
text(s, 0.45, 2.75, 5.2, 2.45, [
    ("Test set:", "68 fictional cases modelled on public I4C / RBI / TRAI advisories: 40 scams across 12 types, 20 benign, 8 adversarial."),
    ("Honest reporting:", "12 cases errored from Gemini rate limits / timeouts and are shown as errors, not counted as wins."),
    ("Pattern accuracy:", "91% of scams labelled with the right scam type."),
    ("Engineering:", "150+ automated checks (SSRF, injection, quotes, QR, campaigns) pass on every build."),
], size=11, bullet=True)
from pptx.chart.data import CategoryChartData
from pptx.enum.chart import XL_CHART_TYPE, XL_LEGEND_POSITION, XL_LABEL_POSITION
cd = CategoryChartData(); cd.categories = ["Scams (40)", "Genuine (20)", "Adversarial (8)"]
cd.add_series("Correct (0 wrong)", (34, 17, 5)); cd.add_series("Errored (API limit)", (6, 3, 3))
gf = s.shapes.add_chart(XL_CHART_TYPE.BAR_STACKED, Inches(5.85), Inches(2.75), Inches(3.7), Inches(2.45), cd)
ch = gf.chart; ch.has_legend = True; ch.legend.position = XL_LEGEND_POSITION.BOTTOM; ch.legend.include_in_layout = False
ch.legend.font.size = Pt(9); ch.has_title = True; ch.chart_title.text_frame.text = "Live Gemini eval, 30 Nov 2026"
ch.chart_title.text_frame.paragraphs[0].runs[0].font.size = Pt(11); ch.chart_title.text_frame.paragraphs[0].runs[0].font.bold = True
for ser, col in zip(ch.series, (GREEN, RGBColor(0x8A, 0x94, 0xA6))):
    ser.format.fill.solid(); ser.format.fill.fore_color.rgb = col
ch.plots[0].gap_width = 60; ch.plots[0].has_data_labels = True
dl = ch.plots[0].data_labels; dl.font.size = Pt(9); dl.font.color.rgb = WHITE; dl.position = XL_LABEL_POSITION.CENTER
ch.category_axis.tick_labels.font.size = Pt(9); ch.value_axis.tick_labels.font.size = Pt(8); ch.value_axis.has_major_gridlines = False

# ---------- 12. Future ----------
s = S[11]; set_title(s, "Additional details & future development")
text(s, 0.45, 1.5, 4.45, 3.7, [
    ("Indore launch plan (proposed):", "pilot with Indore Cyber Cell / MP Police 1930 desk, local cooperative banks and colleges for Kavach Academy. No partner engaged yet."),
    ("Next 6 months:", "native Android call-screening, WhatsApp Business bot, more Indian languages in voice."),
    ("Data moat:", "opt-in community blocklist of scam UPI IDs, numbers and domains shared with banks via STIX."),
], size=11.5, bullet=True)
card(s, 5.1, 1.5, 4.45, 3.7)
text(s, 5.25, 1.6, 4.2, 0.35, "Roadmap to 2036", size=14, color=SAFF, bold_first=True)
text(s, 5.25, 2.0, 4.2, 3.1, [("2027:", "consumer app + 3 bank API pilots"),
                              ("2028:", "telco network-level call screening"),
                              ("2030:", "national scam-intel exchange with I4C"),
                              ("2036:", "every Indian payment and call protected by a real-time trust layer")], size=11.5, bullet=True)

# ---------- 13. Links ----------
s = S[12]; set_title(s, "GitHub & Demo video URL")
for i, (h, v) in enumerate([("GitHub repository", "https://github.com/<your-username>/kavach-1930"),
                            ("Demo video (2:05)", "https://youtu.be/<your-video-id>"),
                            ("Live prototype", "https://<your-app>.vercel.app")]):
    y = 1.6 + i * 1.15
    card(s, 0.45, y, 9.1, 0.95)
    text(s, 0.65, y + 0.1, 8.7, 0.35, h, size=13, color=SAFF, bold_first=True)
    text(s, 0.65, y + 0.45, 8.7, 0.4, v, size=14, color=NAVY)

# ---------- 14. Hackathon requirements ----------
s = S[13]; set_title(s, "BUILD 2036 fit")
text(s, 0.45, 1.5, 5.2, 3.7, [
    ("Frontier 03 · Digital Infrastructure:", "a verifiable trust layer and AI-resilient cybersecurity for India’s payments and calls."),
    ("Working AI prototype:", "deployed, demo mode for reliability, live Gemini mode with the real pipeline."),
    ("Impact case:", "₹1,935 crore lost to digital-arrest scams in 2024 (MHA reply in Rajya Sabha, via Inc42)."),
    ("Responsible AI:", "no data stored, PII masked, evidence verified, Decoy never sends money or OTPs, honest eval."),
], size=11.5, bullet=True)
pic(s, "security-desktop.png" if os.path.exists(os.path.join(SHOTS, "security-desktop.png")) else "developers-desktop.png", 5.85, 1.5, 3.7, 3.7)

p.save("Kavach-1930_BUILD2036_Submission.pptx")
print("saved")
