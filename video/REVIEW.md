# Kavach-1930 case-study film: independent final review

Reviewed: `out/kavach-case-study.mp4` and `out/kavach-case-study-nobgm.mp4` (both 122.0 s, 1920×1080, 30 fps, H.264 + AAC 48 kHz stereo; the audio stream is 122.048 s).
Method: frames every 2 s, dense frames at 0–3.5 s, 29.5–32 s, 47.5–49.8 s (plus frames 1458–1472), and 116–121.5 s, full-res crops at 36/90/104/112 s. Audio decoded to PCM and measured per second and per frame with numpy, because the bundled Remotion ffmpeg has no `volumedetect`/`fps` filters. Facts were checked with web search. The checklist is `final-review.md` (P/F/V/S/B/D/A/Q).

## Verdict: **SHIP WITH FIXES**

The cold open is factual, sourced and ethical, and the product shots are real and sharp. Two honesty and wording problems and one audio-sync problem on the hero moment are worth fixing tonight. Each fix is small (copy edits plus one SFX constant) and needs one re-render.

## Prioritized issues

### Blockers
None.

### Major
1. **A2/A9: the hero slam's impact peaks about 1 s after the card lands.** The card lands and shakes at frames ~1462–1464 (48.7 s; see the frames 1458–1472 sheet). The no-BGM track has no new transient at 1462–1466 (it stays at −12.5 dBFS from the glitch bed), then drops to −25 dBFS at 1467 and swells to its peak of −6/−7 dBFS at frames ~1489–1506 (49.6–50.2 s). The reason is that `impact-movie-epic.mp3` is a 5 s swell whose peak sits about 0.97 s (~29 f) into the file, and `PEAK_F` in `src/timeline.ts:64` is **empty**, so `sfxFrom()` never compensates for peak lag (only the 1.28 f AAC offset). The loudest moment in the film arrives after the visual hit.
   **Fix:** measure and fill `PEAK_F` (at least `'impact-movie-epic.mp3': 29`), or pair the slam with a short transient (`bass-hit-short.mp3` / `impact-deep-whoosh.mp3`) and keep the epic swell as a tail. Apply the same check to the outro impact and to `riser-cine`. Re-render both versions.
2. **P3: "On WhatsApp, Kavach fights back." (title card, ~0:56–0:58, frame ~1700, sheet t031) overstates the product.** Decoy is a web chat where the user copies each suggested reply. The app's own screen says Kavach never sends anything and that you copy each reply and send it yourself, and that text is visible only briefly at the top of frame at ~1:04. A judge will read the card as an in-WhatsApp bot.
   **Fix:** use "Scam on WhatsApp? Kavach helps you fight back." Change the Decoy sub (timeline.ts:51) to something like "You copy each reply and send it. Fictional demo."
3. **P3/F3: the cold open's thesis is only implicitly backed.** The case involved CBI impersonation, a fake Supreme Court hearing and a forged order. The Live Guard demo script is a different one (an NCB "parcel seized" call; transcript and Pattern line at ~0:36–0:47). The film never claims a match, but "What if he had Kavach?" followed by a different script invites the question. The demo does flag "Digital arrest (fake CBI / ED / police on video call)" and "Forced to stay on the line", which is the bridge.
   **Fix (copy only):** make the guard sub at timeline.ts:49 read "It names each red flag as it happens: fake CBI, 'digital arrest', 'don't hang up'." This ties the flags back to the case. Optionally add "Simulated call." to the sub at line 48 (the on-screen chip already says "Simulated demo call", but it is small).

### Minor
4. **Score mismatch:** the meter tops out at **68/100 SUSPICIOUS** (t024–t026, ~46–51 s), then the alarm says **Risk: 86/100** (frames 1462+). Attentive judges will notice. **Fix:** let the meter reach its final state (≥86) before the cut, or crop or avoid the "Risk: 86/100" line.
5. **"Reconstruction" label is weak** (frames ~30–200). It is small (~20 px), muted grey on navy, and tilted −10°. It is present on every call-card frame, which is good, but it is the least legible text on screen. **Fix:** raise it to ≥26 px at `--muted` or brighter, and consider "Reconstruction · not real footage".
6. **Credit line is smaller than the spec says.** The spec asks for 32 px; it measures about 20 px at 1080p (sheet t003–t014, bottom left). It is level and legible on a monitor but marginal on a projector. **Fix:** 26–32 px as specified.
7. **Typography:** "He went to the police on 30 / August." breaks the date across lines (t013–t014, ~24–28 s). **Fix:** use a non-breaking space in "30 August".
8. **Caption collisions with UI text.**
   - ~0:42–0:51: captions sit on top of the red-flag cards and gauge.
   - ~1:12–1:16: the "LINK https://cbi-clearance…" row is hidden under the caption until the camera moves.
   - ~1:24–1:29: UI text ("…seen 2026-10-01)", "Warning signs") pokes out beside the caption scrim.

   **Fix:** widen or darken the scrim (full-width gradient on the bottom ~22%), or nudge the PageCam framing up about 60 px on those shots.
9. **"Link X-ray follows every redirect."** The tool caps at 5 redirects / 5 s / 1 MB (its own "Safe by design" line). The sub "This look-alike SBI domain is 3 days old" is a cached fictional demo (the badge says DEMO REPORT, FICTIONAL SITE). **Fix:** "follows the redirect chain" and "…3 days old (demo)".
10. **"Built to resist prompt injection."** This is defensible: the /security page documents heuristic limits. "Hardened against prompt injection" would be more precise. Optional.
11. **Loudness:** the BGM master is about −21 dBFS RMS with a −2.2 dBFS peak and **0 clipped samples**; the no-BGM master is about −27 dBFS RMS with a −4.3 dBFS peak. That is a bit quiet next to typical web or judging-room playback. **Fix:** optionally normalise the BGM version up about 3–4 dB (target about −16 LUFS integrated, true peak ≤ −1 dBTP). The no-BGM version has long digital-silence stretches (35–40, 43–47, 52–55, 81–86, 100–104 s); this is expected for an SFX-only stem and needs no action.
12. **The odometer's intermediate frames** (t015, ~28 s) show half-rolled glyphs. This is expected motion and not a defect. The rounding ₹1,935.51 → "₹1,936" is fine and matches /business; ThePrint reports ₹1,918 cr from a different data cut, so keep the MHA source line as is.

## Checklist results (with evidence)

**(1) Cold open: facts and ethics** ✓
Spot-checked by web search:
- Reuters via ThePrint: fake CBI and a Skype "Supreme Court" hearing with a CJI impersonator.
- PTI via Scroll and ThePrint, plus The Tribune: ₹7 crore in instalments on 28–29 Aug 2024; reported to Ludhiana cyber police on 30 Aug; ₹5.25 crore recovered; 2 arrested from Guwahati with Assam Police.
- Inc42 and PIB (MHA Rajya Sabha reply, 12 Mar 2025): ₹1,935.51 cr lost in 2024 and ₹91.14 cr in 2022.
- One outlet later reports ₹5.24 cr; "≈₹5.25 crore" covers both.

On screen there is no photo, likeness, voice or quote of the victim, and he is not named ("the chairman of one of India's largest textile groups"). The call card is labelled "Reconstruction" (see minor 5). Sources are credited on every case frame and on the national figure ("Source: MHA written reply, Rajya Sabha (Mar 2025), via Inc42").

**(2) Readability** ✓ with notes
- Full-res crops at 36 s and 90 s show crisp UI text, about 18–24 px effective; there is no texture blur.
- The 0:34–0:36 wide establishing frame of the full page is unreadable but brief and intentional.
- Hero captions are about 58 px and white on a scrim.
- See minors 5, 6 and 8.

**(3) Pacing and holds** ✓
- The cold open reads in order: dateline types in at 0.5–2 s, the card at 1 s, and the headline by 2.5 s. There is no dead black lead-in.
- The turn rolls level at about 31.3–31.6 s (frame 940), and the whoosh pre-swell onset (30.35 s) leads it.
- The alarm hold runs about 48.5–56 s, which is enough.
- The Console graph (1:41–1:49) is slightly static but acceptable.
- The wordmark is fully in by ~119 s and holds about 3 s (≥1 s rule ✓).
- The HANG UP slam lands visually (ring, dust, shake at frames 1462–1472), but its sound arrives late (major 1).

**(4) Visual consistency** ✓
- Navy `#080f20` base, saffron accents, scam red `#ff7b72` on ₹ figures and FAKE stamps, alarm red, Manrope, Devanagari rendered correctly (यह फ्रॉड है), 18 px cards.
- Act 1's cold desaturated look plus the −10° tilt is a documented, intentional deviation, and it restores cleanly at the turn.
- There is no drift into unrelated styles.

**(5) Technical** ✓ except major 1
- No black or glitch frames observed in the 2 s sampling or the dense windows.
- No clipping.
- The A/V of the roll and the alarm pre-glitch (onset frame 1449.6 against shot start 1449) is on time.
- The impact peak lags the slam (major 1).
- The BGM kick-grid alignment was not re-measured (the spec claims ~12 ms); not verified here.
- Both deliverables come from one timeline: identical per-second levels for 0–31 s, where there is no BGM (A8 ✓).

**(6) Overclaims**
- Major: "On WhatsApp…" (major 2).
- Minor: "every redirect" and the demo domain (minor 9); score mismatch (minor 4).
- Done well: business numbers are labelled "(our estimates)"; Decoy and the QR sample are labelled "Fictional demo" and "Sample code, fictional"; console data shows DEMO DATA.

**Data safety (D)** ✓
Only fixtures appear (Inspector Vikram Rathore, +91 0123456789, example-scam.test). Note that the sample VPA `sbi.refund.desk@okaxis` uses a real PSP suffix. It is harmless as a scam example, but `@fakebank` (already used in the pasted UPI string) would be more consistent.

## Rating: **7.5 / 10**
A well-sourced, ethically handled cold open and crisp real-product shots. Points lost because the hero slam's sound lands a second late and one title card overclaims WhatsApp integration; both are fixable in under an hour.
