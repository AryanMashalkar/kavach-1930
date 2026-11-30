# Kavach-1930: case-study film · design spec

Mode: video-shotcraft **autonomous creation** (pipeline stages 0–7, no approval pauses).
Output: 1920×1080, 30 fps, 3660 frames (2:02). Two renders from one timeline:
`out/kavach-case-study.mp4` (BGM + SFX) and `out/kavach-case-study-nobgm.mp4` (SFX only, `--props=props-nobgm.json`).

## 1. Product brief

Kavach-1930 is an AI shield for Indian families against "digital arrest" and UPI scams. It checks a call, chat,
screenshot, link or QR code; explains the manipulation in Hindi and English; drafts a complaint for helpline 1930;
and offers a B2B per-check API, a bank fraud console with fraud-ring graphs and STIX 2.1 export.
Audience: BUILD 2036 judges (TiE Global Summit 2026; entrepreneurs and investors), Frontier 03: Digital Infrastructure.
Core claim of the film: the most famous digital-arrest case in India followed a script that Kavach detects at
every step: the call, the fake authority, the pressure, the money move.

## 2. Requirement → execution decisions

| Requirement | Decision |
|---|---|
| ~2:00, 1920×1080, 30 fps | 3660 f = 122 s |
| Cold open on a real, verified case | S.P. Oswal / Vardhman case (2024), facts verified across ≥2 outlets (§7); no photo, likeness, voice or quotes of the victim; neutral wording ("the chairman of one of India's largest textile groups") |
| Credit sources on screen | Level (untilted) 32 px credit line under the whole case section; separate credit for the national figure |
| "What if he had Kavach?" turn | Dutch-roll-to-level: act 1 hangs at −10°, the world rolls level on the first BGM downbeat |
| Real screens | All product shots are 2× captures of the app running locally in `KAVACH_DEMO_MODE=1` (fictional data). No hand-built replicas of existing pages |
| Hero moment | HANG UP NOW / यह फ्रॉड है alarm, score-slam with ring, dust and shake on the beat, 7 s hold |
| English + key Hindi | Captions in English; the alarm caption carries "यह फ्रॉड है।"; QR verdict shown in English and Hindi on the real screen |
| Close | Group-photo outro: Kavach-1930 · Hang up. Report. Recover. · Helpline 1930 · cybercrime.gov.in · BUILD 2036 |
| Deterministic | No Date.now / Math.random; grain seeds and dust/particles derive from frame/index |
| BGM | `bgm-tech-house.mp3` (skill library, Mixkit); enters at the turn; two deliverables (with / without BGM) |
| Data safety | Only fictional demo data appears (app's own fixtures: "Inspector Vikram Rathore", `example-scam.test`, `+91 0123456789`). `.env.local` and `Build 2036.txt` never opened |
| Readability (orchestrator note) | Captions 58 px / 36 px subs on scrim; page cams push to ≥1.3× on 2× textures so on-screen UI text is ≥ ~20 px; minor beats kept short |

## 3. Visual tokens (from `app/globals.css`, dark theme, plus computed alarm colour)

| Token | Value | Use in film |
|---|---|---|
| bg | `#080f20` | base |
| surface / surface-2 | `#0f1a33` / `#162446` | chips, cards |
| border | `#243560` | hairlines |
| text / muted | `#edf1fb` / `#a9b6d3` | type |
| accent (saffron) | `#ff9933`, text `#ffad5c` | highlight words, rules, beams, scan line |
| scam | `#ff7b72` | FAKE stamps, ₹ figures |
| alarm red | `#b21010` (sampled from the live overlay) | alarm flood |
| safe | `#4fe0a0` | recovery pill |
| hero-bg | `.hero-bg` radial saffron + blue over `#0b1b3f→#080f20` | turn, title cards, QR scan |
| Fonts | Manrope Variable 500–800; Noto Sans Devanagari Variable (copied from the app's @fontsource packages) | all type |
| Radius | 18 px cards, pills 999 | |
| Motion personality | "professional trust" preset: ~21 f entrances, bezier(0,0,0.2,1), no overshoot on fades; overshoot only where something lands (y1>1) | |

Act 1 deliberately departs from the product's warm hero-bg (cold, desaturated navy, grain, vignette, −10° tilt):
it is the victim's world, not the product's. The turn restores the product look; this is the story's hinge.

## 4. Feature → shot mapping (cards verified in `gallery/api/library.json`)

| Feature / beat | Card · style | Exact demo source adapted | Notes |
|---|---|---|---|
| Act 1 tension + turn | `tension-camera-moves` · `dutch-roll-to-level` | demos/camera/tension-camera-moves/DutchRollToLevel.tsx | −10°, ±0.8° drift, 14 f out-cubic roll to +1.2°, 10 f settle, scale 1.15→1.08 kept |
| National scale figure | `odometer-digit-roll` | demos/data/odometer-digit-roll/OdometerDigitRoll.tsx | 4 rolling digits (card limit ≤6), true digits 1-9-3-6, 0.85 rows/f, 7 f stagger, lock pulse |
| Turn + breathing card | `paper-title-card` | demos/typography/paper-title-card/PaperTitleCard.tsx | press-in 4+4i, 9 f, scale 1.28→1, blur 7→0; reskinned navy/Manrope/saffron |
| Live Guard alarm | `slam-entrance-moves` · `score-slam` | demos/effects/slam-entrance-moves/ScoreSlam.tsx | 8→14 f in(quad) 2.5→0.97, ring 14 f, 8 seeded dust, 18 px shake 5 f; one of two slams in the film |
| Decoy intel panel | `spotlight-hero-card` | demos/opening/spotlight-hero-card/SpotlightHeroCard.tsx | lock 32 f, push 16 f, rise/hover/reseat 48/58/112/130, two beam laps 60–74 / 80–100, 3D annotation; camera then settles on the panel for reading |
| QR scanner | `scan-bracket-sweep` | demos/effects/scan-bracket-sweep/ScanBracketSweep.tsx | 5 passes, 12 % end pause, inOutSine; brackets re-derived for a 595×348 doc (arm 68 < short edge/4), trail direction flips with pass |
| Outro | `outro-group-photo-launch` | demos/outro/outro-group-photo-launch/OutroGroupPhotoLaunch.tsx | 6 feature cutouts fly in (cue 4+3i, FLY y1=1.4), crane, stage light, dust, letterpress wordmark, ≥70 f hold |
| Guard climb, Decoy chat, QR verdict, X-ray, Console, Proof | PageCam (assets/lib) | assets/lib/PageCam.tsx | 3D path (CSS `zoom` rasterisation, Q2) forced on every key |

Copies of the reference demos are kept in `reference-demos/` (excluded from the TS build).

## 5. Storyboard

| # | Time | Shot | Key motion / content |
|---|---|---|---|
| C1 | 0:00–0:07 | The call | Dateline types in (LUDHIANA · 28 AUGUST 2024); reconstruction "incoming video call" card with pulsing rings; headline "A call from the “CBI”." presses in |
| C2 | 0:07–0:14 | The fake court | "Then a “Supreme Court” hearing, on a Skype video call."; three claims struck and stamped FAKE (alternating stamp SFX) |
| C3 | 0:14–0:20 | The loss | "₹7 crore" presses in with red glow + bass hit; "five instalments, 28–29 August 2024" |
| C4 | 0:20–0:25 | Police | "He went to the police on 30 August." ≈₹5.25 crore recovered · 2 arrested |
| C5 | 0:25–0:30 | National scale | Odometer ₹1,936 crore lost to digital-arrest scams in 2024 (₹91 crore in 2022) |
| T | 0:30–0:33 | The turn | "What if he had Kavach?"; world rolls level on the first BGM downbeat; cold → hero-bg |
| P1 | 0:33–0:48 | Live Call Guard | 8 real states crossfaded as the meter climbs 12→68→86 (SCAM); push into the gauge, pan to the red flags (fake CBI, “digital arrest”, “don’t hang up, tell no one”), back to the gauge at 86 |
| P2 | 0:48–0:56 | HANG UP NOW | Red flood, alarm card slams on a beat (ring, dust, shake, impact SFX); "यह फ्रॉड है" caption; slow push hold |
| Card | 0:56–0:59 | "Scam on WhatsApp? Kavach helps you fight back." | |
| P3a | 0:58–1:04 | Decoy chat | slow drift down the real chat |
| P3b | 1:04–1:14 | Intel extracted | spotlight locks, panel lifts, beam laps, reseats; camera settles on name / ID / phone / link |
| P4a | 1:14–1:20 | QR scan | sample "refund" QR scanned by saffron brackets and line |
| P4b | 1:20–1:27 | QR verdict | push into "Scanning this will SEND ₹4,999 FROM your account" (EN + HI) |
| P5 | 1:27–1:37 | Link X-ray | "follows the redirect chain"; RDAP "3 days old (demo)" ringed |
| P6 | 1:37–1:49 | Bank console | crane from 30° tilt onto fraud-ring graph; pan to "Export STIX 2.1 bundle" |
| P7 | 1:49–1:57 | Proof | /business cost-per-check row (estimates, labelled), whip pan to /security OWASP LLM01 |
| O | 1:57–2:02 | Lockup | group photo of feature cutouts around Kavach-1930; riser → impact → sparkle; hold |

Frame-level timeline: `src/timeline.ts` (`SHOTS`, single source). Product beats are anchored to `beatF(n)`.

## 6. Sound

- BGM `bgm-tech-house.mp3`: librosa grid fit BPM 123.994, T 0.48389 s, residual p95 14 ms. beat_track's t0 (1.7266 s) locked to the off-beat;
  a 35–120 Hz kick-onset fold put kicks at +0.475 T, so the kick grid t0 = 1.9564 s is used. Post-render check: kicks land within ~12 ms of `beatF(n)`.
  Trimmed so source beat 16 lands on frame 940 (the roll-level hit); all product-beat cuts are on `beatF(n)` (4-beat bars).
  Volume 0→0.34 in 18 f, out over 60 f. Act 1 has no music: heartbeat swell (26 hits, 0.18→0.5→0.14) + tech hum room tone.
- Whole-frame hits (R4 ≤3): roll-to-level (B0), alarm slam (beatF 36), outro wordmark impact.
- SFX table `SFX` in `src/timeline.ts`, all relative to shot starts, with `sfxFrom()` applying the
  sound-design §4.6 output offset (1.28 f, documented value, not re-measured on this machine).
- Sources/licences: `public/audio/ATTRIBUTION.md` (Mixkit licence, copied from the skill library).

## 7. Verified case facts (cold open)

Each item was confirmed in at least two independent reports. Indian Express and BBC articles were not surfaced by search;
the film credits the outlets actually checked.

| Fact used on screen | Sources |
|---|---|
| Victim: S.P. Oswal, chairman of the Vardhman Group (Ludhiana textile group); named only in this spec, not on screen | Reuters; PTI via ThePrint; Business Standard |
| Fraudsters posed as CBI / federal investigators and accused him of money laundering | Reuters (via The Star / ThePrint); Business Today; Business Standard |
| A fake online "Supreme Court" hearing over Skype, with an impersonator of then-CJI D.Y. Chandrachud | Reuters; LiveLaw; Bar & Bench; Deccan Herald |
| A forged Supreme Court order sent on WhatsApp | Reuters; Business Standard; WION |
| ₹7 crore paid to two accounts in five instalments on 28 and 29 August 2024 | PTI via ThePrint / Scroll; Business Today |
| He approached Ludhiana cyber-crime police on 30 August | PTI via ThePrint |
| ≈₹5.25 crore recovered; two arrested (from Guwahati with Assam Police) | PTI via Scroll / ThePrint; The Tribune; Deccan Herald |
| National: ₹1,935.51 crore lost to digital-arrest scams in 2024 (shown rounded as ₹1,936 crore, as on the app's /business page), ₹91.14 crore in 2022 | MHA written reply in Rajya Sabha, via Inc42 (already cited in `data/business.ts`) |

URLs:
- https://theprint.in/india/indian-textile-baron-duped-with-fake-supreme-court-hearing-document-shows/2291452 (Reuters)
- https://www.thestar.com.my/tech/tech-news/2024/10/01/indian-textile-baron-duped-with-fake-supreme-court-hearing-document-shows (Reuters)
- https://theprint.in/india/punjab-vardhman-group-chairman-duped-of-rs-7-crore-by-inter-state-gang-of-cyber-frauds/2291032 (PTI)
- https://scroll.in/latest/1073888/scroll_in (PTI)
- https://www.business-standard.com/companies/news/digital-arrest-and-rs-7-crore-heist-how-vardhman-group-head-was-tricked-124100100832_1.html
- https://www.businesstoday.in/india/story/vardhman-group-chairman-sp-oswal-duped-of-rs-7-crore-by-fraudsters-posing-as-cbi-2-held-448075-2024-09-30
- https://www.tribuneindia.com/news/ludhiana/vardhman-group-owner-paul-oswal-duped-of-rs-7-crore-2-arrested-in-ludhiana
- https://www.livelaw.in/top-stories/scammers-fake-supreme-court-hearing-impersonate-cji-dupe-industrialist-of-7-crore-271253
- https://www.deccanherald.com/india/virtual-courtroom-cji-a-verdict-how-cyber-fraudsters-duped-textile-baron-of-rs-7-crore-with-fake-supreme-court-hearing-3213698
- https://inc42.com/buzz/indians-lost-inr-1935-cr-to-digital-arrest-scams-in-2024-govt

Wording choices: "Reconstruction" labels the hand-built call card; no dialogue is attributed to the victim;
the line "By then, the money had already moved." is a factual consequence of the 28–29 Aug transfers before the 30 Aug report.

## 8. Rule deviations (aesthetic-rules)

- Q3/B-style tilt: the −10° dutch angle lasts the whole 30 s case section (card says "pain section only"; here the pain section is long by design). Text is kept large to stay readable at the angle.
- S1: `heartbeat-single` and `tech-hum-futuristic` are atmosphere beds, not product-promo vocabulary; used only in the documentary act.
- Styleframe stage skipped: the product's own design system is strict and was used directly; QA stills in `out/qa/` served as the styleframe check.

## 9. Review fixes (independent review REVIEW.md, 7.5/10 → applied)

| Item | Fix |
|---|---|
| 1 Slam sound late | `PEAK_F` now holds measured RMS-peak lags for every SFX (librosa; e.g. impact-movie-epic 43 f, impact-deep-whoosh 17 f, riser-cine 35 f, sparkle 44 f, whoosh-big 22 f). Alarm = bass-hit-short transient on the landing + impact-movie-epic swell peaking on the landing. Riser crests into the outro stamp. Every SFX target is now its visual hit frame. Audio-only render check: alarm energy peak f1461 vs card landing f1462–1463 (wav, before the 1.28 f AAC offset), outro stamp f3545 vs target f3545, roll f934 vs whoosh target f936. |
| 2 Overclaim | Card: "Scam on WhatsApp? Kavach helps you fight back." (card extended to 6 beats so the line holds ≥1 s). Decoy sub: "You copy each reply and send it. Fictional demo." |
| 3 Bridge | Guard subs: "A simulated scam call: every scam line pushes the risk up." / "Fake CBI officer · “digital arrest” · “don’t hang up, tell no one”." |
| 4 86 vs 68 | Re-captured the final 86/100 state (alarm dismissed) and composited its cards onto the pre-alarm layout (`guard-step-7c.png`, the "You hung up" banner removed); the meter reaches 86/SCAM ~2 s before the slam. |
| 5 Labels | "Reconstruction · not real footage" 27 px saffron; credit lines 34 px, brighter. |
| 6 | Non-breaking space in "30 August". |
| 7 Caption collisions | Taller, darker caption scrim (400 px, 0.9–0.97); guard, decoy-intel and QR cameras reframed upward. |
| 8 X-ray copy | "follows the redirect chain", "3 days old (demo)". |
| 9 Loudness | BGM 0.34→0.52, SFX ×1.2, hot hits trimmed. Final: BGM version peak −1.51 dBFS, RMS −18.1 dBFS (was ≈−21), 0 clipped samples; SFX-only peak −2.62 dBFS, RMS −27.4 dBFS. |

Final hit-to-sound check on the rendered no-BGM mp4 (30 fps frame RMS peak vs visual hit): roll-level 0 f, alarm landing 0 f, ₹7 crore −1 f, FAKE stamp 0 f, STIX click 0 f, outro wordmark −3 f (riser crest and impact are near-equal peaks; within the ≤3 f tolerance).

## 10. Voice-over cut (`KavachCaseStudyVO` → out/kavach-case-study-vo.mp4 + .srt)

Narration: 248 words, calm Indian-English documentary register, Gemini TTS (voice Charon), one clip per line,
placed at its scene anchor (or 6 f after the previous line). Durations come from `src/vo-durations.json` (written by `scripts/tts.mjs`).
Mix: BGM ducked to 0.33 (−9.6 dB) under speech with 7 f ramps; SFX ×0.75 (−2.5 dB) under speech; the lower-third captions are
replaced by burned-in subtitles (44 px Manrope, white on a navy 0.78 plate, bottom-centre, ≤2 lines × ≤42 chars, timed by
character share of each measured clip); the case-source credit line moves to the top-left in this cut.

| # | Anchor | Line (subtitle text; the TTS text spells CBI/ID and numbers for pronunciation) |
|---|---|---|
| v01 | call (+16 f) | Ludhiana, August 2024. The chairman of a major textile group gets a call from the “CBI”, about money laundering. |
| v02 | court (+10 f) | Then, a “Supreme Court” hearing on Skype, with a fake judge, and a forged court order. |
| v03 | loss (+8 f) | In two days, he moves ₹7 crore. |
| v04 | recovery (+6 f) | Police recover about ₹5.25 crore, and arrest two men. |
| v05 | national (+6 f) | Across India, “digital arrest” scams took more than ₹1,900 crore in 2024. |
| v06 | turn (+8 f) | What if he had Kavach? |
| v07 | guard (+14 f) | Live Call Guard listens on speaker. In this simulated call, the risk climbs with every scam line, and Kavach names each red flag. A fake officer. A “digital arrest”. “Don’t hang up, tell no one.” |
| v08 | alarm (+20 f) | Then, the alarm. Hang up now. यह फ्रॉड है। This is fraud. |
| v09 | card2 (+4 f) | Scam on WhatsApp? Kavach Decoy suggests slow, polite replies that keep the scammer talking. You copy and send each one. |
| v10 | decoyIntel (+30 f) | As he talks, Kavach pulls out his name, officer ID, number and link, ready for the blocklist and a 1930 complaint. |
| v11 | qrScan (+20 f) | A “refund” QR code? Kavach reads it first. Scanning this would send money from your account, not to it. |
| v12 | xray (+10 f) | Link X-ray follows the redirect chain. In this demo, the look-alike bank site is just three days old. |
| v13 | console (+20 f) | For banks, Kavach links cases that share a UPI ID, a number or a domain into fraud rings, and exports them as STIX. |
| v14 | proof (+8 f) | A per-check API for banks, UPI apps and telcos, built to resist prompt injection. |
| v15 | outro (+30 f) | Kavach-1930. Hang up. Report. Recover. Helpline 1930. |

Workflow: `node scripts/tts.mjs` → `tsx scripts/make-srt.ts` → `npx remotion render src/index.ts KavachCaseStudyVO out/kavach-case-study-vo.mp4`.
