"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Lang } from "./types";

export const LANG_KEY = "kavach-lang";

type Entry = { en: string; hi: string };
const e = (en: string, hi: string): Entry => ({ en, hi });

/** UI strings. {name} placeholders are filled by t(key, vars). */
export const DICT = {
  nav_home: e("Home", "होम"),
  nav_analyze: e("Analyze", "जाँच"),
  nav_guard: e("Live Guard", "लाइव गार्ड"),
  nav_rescue: e("Rescue", "बचाव"),
  nav_business: e("Business", "व्यवसाय"),
  lang_toggle: e("हिंदी", "English"),
  lang_toggle_label: e("Switch to Hindi", "Switch to English"),
  footer: e("Kavach-1930 is a prototype built for BUILD 2036. Samples are fictional. If you have lost money, call", "कवच-1930 BUILD 2036 के लिए बना एक प्रोटोटाइप है। सभी नमूने काल्पनिक हैं। अगर आपके पैसे जा चुके हैं तो तुरंत कॉल करें"),
  common_copy: e("Copy", "कॉपी करें"),
  common_close: e("Close", "बंद करें"),

  // Landing
  hero_badge: e("AI shield for Indian families", "भारतीय परिवारों के लिए AI कवच"),
  hero_title_a: e("Is that call a", "क्या वह कॉल"),
  hero_title_b: e("digital arrest", "डिजिटल अरेस्ट"),
  hero_title_c: e("scam?", "की ठगी है?"),
  hero_sub: e("कॉल या मैसेज असली है या ठगी? 20 सेकंड में जानें।", "कॉल या मैसेज असली है या ठगी? 20 सेकंड में जानें।"),
  hero_body: e("Give Kavach a suspicious call recording, chat or SMS. It returns a risk verdict, shows the exact sentences that give the scam away, explains it in Hindi or English, and drafts a complaint for helpline 1930.", "कवच को संदिग्ध कॉल रिकॉर्डिंग, चैट या SMS दें। वह जोखिम का फ़ैसला देता है, ठगी पकड़ने वाले ठीक वही वाक्य दिखाता है, हिंदी या अंग्रेज़ी में समझाता है और 1930 के लिए शिकायत का मसौदा तैयार करता है।"),
  cta_check: e("Check a call / message", "कॉल / मैसेज जाँचें"),
  cta_guard: e("Guard a live call", "लाइव कॉल पर नज़र रखें"),
  privacy_short: e("Nothing you upload is stored.", "आप जो भी अपलोड करते हैं, वह सहेजा नहीं जाता।"),
  stats_title: e("The scale of the problem", "समस्या कितनी बड़ी है"),
  stats_note: e("Figures as reported from replies of the Government of India in Parliament (2024 data). Open each source to verify.", "आँकड़े संसद में भारत सरकार के उत्तरों पर आधारित रिपोर्टों से हैं (2024 का डेटा)। सत्यापन के लिए हर स्रोत खोलें।"),
  stat_source: e("Source", "स्रोत"),
  how_title: e("How it works in 3 steps", "3 आसान चरणों में कैसे काम करता है"),
  how1_t: e("Give it the call or chat", "कॉल या चैट दें"),
  how1_d: e("Upload a recording or screenshot, paste text, or put a live call on speaker.", "रिकॉर्डिंग या स्क्रीनशॉट अपलोड करें, टेक्स्ट चिपकाएँ, या लाइव कॉल स्पीकर पर रखें।"),
  how2_t: e("Kavach shows the proof", "कवच सबूत दिखाता है"),
  how2_d: e("Six agents score the risk. Every evidence quote is checked word for word against what was said.", "छह एजेंट जोखिम आँकते हैं। हर सबूत वाला वाक्य, कही गई बात से शब्दशः मिलाया जाता है।"),
  how3_t: e("Act in the golden hour", "गोल्डन आवर में कदम उठाएँ"),
  how3_d: e("Hang up, alert family, freeze the money, and get a ready complaint for 1930 and cybercrime.gov.in.", "कॉल काटें, परिवार को बताएँ, पैसा फ्रीज़ कराएँ और 1930 व cybercrime.gov.in के लिए तैयार शिकायत पाएँ।"),
  teaser_guard_t: e("Live Call Guard", "लाइव कॉल गार्ड"),
  teaser_guard_d: e("Put a suspicious call on speaker. The risk meter climbs as red flags appear, and the screen turns red with HANG UP NOW before you send a rupee.", "संदिग्ध कॉल स्पीकर पर रखें। लाल झंडे दिखते ही जोखिम मीटर चढ़ता है, और पैसे भेजने से पहले स्क्रीन लाल होकर कहती है: अभी कॉल काटें।"),
  teaser_guard_cta: e("Try the live call demo", "लाइव कॉल डेमो आज़माएँ"),
  teaser_api_t: e("For banks, UPI apps and telcos", "बैंकों, UPI ऐप और टेलीकॉम के लिए"),
  teaser_api_d: e("The Kavach API lets banks and telecoms screen suspicious calls and messages in real time. Try the sandbox key, the fraud-team console and the scam pulse.", "Kavach API बैंकों और टेलीकॉम कंपनियों को संदिग्ध कॉल और मैसेज तुरंत जाँचने देता है। सैंडबॉक्स कुंजी, फ़्रॉड-टीम कंसोल और ठगी नब्ज़ आज़माएँ।"),
  teaser_api_badge: e("Live sandbox", "लाइव सैंडबॉक्स"),
  privacy_title: e("Our privacy promise", "हमारा गोपनीयता वादा"),
  privacy_1: e("Audio, screenshots and transcripts are analysed and never stored on our servers.", "ऑडियो, स्क्रीनशॉट और ट्रांसक्रिप्ट की जाँच होती है, हमारे सर्वर पर सहेजे नहीं जाते।"),
  privacy_2: e("Your Aadhaar, PAN, card and account numbers are masked in every result.", "आपके आधार, PAN, कार्ड और खाता नंबर हर नतीजे में छिपा दिए जाते हैं।"),
  privacy_3: e("Kavach never files a complaint or moves money for you. You stay in control.", "कवच आपकी ओर से न शिकायत दर्ज करता है, न पैसे भेजता है। नियंत्रण आपके हाथ में रहता है।"),
  impact_title: e("Your impact so far", "अब तक आपका असर"),
  impact_checks: e("Checks run", "की गई जाँचें"),
  impact_scams: e("Scams caught", "पकड़ी गई ठगी"),
  impact_rupees: e("Estimated rupees protected", "अनुमानित बचाए गए रुपये"),
  impact_note: e("From this browser only. Estimate: {n} per scam caught, the 2024 average reported loss per incident.", "केवल इसी ब्राउज़र से। अनुमान: हर पकड़ी गई ठगी पर {n}, जो 2024 में प्रति घटना औसत रिपोर्ट किया गया नुकसान है।"),
  agents_title: e("Six agents, one verdict you can verify", "छह एजेंट, एक फ़ैसला जिसे आप जाँच सकते हैं"),
  agents_body: e("Every check runs through a visible pipeline. Evidence quotes are checked word for word against the transcript, so the verdict never rests on invented proof.", "हर जाँच एक दिखाई देने वाली प्रक्रिया से गुज़रती है। सबूत वाले वाक्य ट्रांसक्रिप्ट से शब्दशः मिलाए जाते हैं, इसलिए फ़ैसला गढ़े हुए सबूत पर नहीं टिकता।"),

  // Analyze
  an_title: e("Check a call or message", "कॉल या मैसेज जाँचें"),
  an_sub: e("संदिग्ध कॉल या मैसेज जाँचें", "Check a suspicious call or message"),
  playbook: e("Playbook v{v} · updated {d}", "प्लेबुक v{v} · अपडेट {d}"),
  try_sample: e("Try a sample (all fictional)", "नमूना आज़माएँ (सभी काल्पनिक)"),
  tab_upload: e("Upload", "अपलोड"),
  tab_record: e("Record", "रिकॉर्ड"),
  tab_paste: e("Paste", "चिपकाएँ"),
  input_mode: e("Input mode", "इनपुट का तरीका"),
  drop_text: e("Drop a call recording or screenshot here, or tap to choose", "कॉल रिकॉर्डिंग या स्क्रीनशॉट यहाँ छोड़ें, या चुनने के लिए टैप करें"),
  drop_sub: e("mp3, m4a, wav, ogg, webm or png, jpg, webp. Up to 15 MB.", "mp3, m4a, wav, ogg, webm या png, jpg, webp। 15 MB तक।"),
  rec_hint: e("Put the call on speaker, then record up to a few minutes. Audio is analysed and never stored.", "कॉल स्पीकर पर रखें, फिर कुछ मिनट तक रिकॉर्ड करें। ऑडियो की जाँच होती है, उसे सहेजा नहीं जाता।"),
  rec_start: e("Start recording", "रिकॉर्डिंग शुरू करें"),
  rec_wait: e("Waiting for permission...", "अनुमति का इंतज़ार..."),
  rec_now: e("Recording", "रिकॉर्डिंग"),
  rec_stop: e("Stop and analyze", "रोकें और जाँचें"),
  paste_ph: e("Paste the WhatsApp chat, SMS or call transcript here (Hindi, English or Hinglish)", "व्हाट्सएप चैट, SMS या कॉल ट्रांसक्रिप्ट यहाँ चिपकाएँ (हिंदी, अंग्रेज़ी या हिंग्लिश)"),
  paste_label: e("Paste a suspicious message or call transcript", "संदिग्ध संदेश या कॉल ट्रांसक्रिप्ट चिपकाएँ"),
  err_paste_empty: e("Paste the message or call transcript first (at least a few words).", "पहले संदेश या कॉल ट्रांसक्रिप्ट चिपकाएँ (कम से कम कुछ शब्द)।"),
  err_file_type: e("is not a supported file type. Use mp3, m4a, wav, ogg or webm audio, or a png, jpg or webp screenshot.", "समर्थित फ़ाइल प्रकार नहीं है। mp3, m4a, wav, ogg या webm ऑडियो, या png, jpg या webp स्क्रीनशॉट इस्तेमाल करें।"),
  err_file_big: e("is too large. The limit is 15 MB, please choose a smaller file.", "बहुत बड़ी है। सीमा 15 MB है, कृपया छोटी फ़ाइल चुनें।"),
  err_file_empty: e("is empty.", "खाली है।"),
  paste_btn: e("Analyze text", "टेक्स्ट जाँचें"),
  trace: e("Agent trace", "एजेंट ट्रेस"),
  working: e("Working...", "काम जारी..."),
  err_title: e("We could not analyse that", "हम इसकी जाँच नहीं कर सके"),
  try_a_sample: e("Try a sample", "नमूना आज़माएँ"),
  dismiss: e("Dismiss", "हटाएँ"),
  quotes_verified: e("quotes verified", "वाक्य सत्यापित"),
  demo_mode: e("Demo mode", "डेमो मोड"),
  confidence: e("Confidence", "भरोसा"),
  pattern_one: e("Matched pattern", "मिला पैटर्न"),
  pattern_many: e("Matched patterns", "मिले पैटर्न"),
  red_flags: e("Red flags", "लाल झंडे"),
  why_safe: e("Why it looks safe", "यह सुरक्षित क्यों लगता है"),
  tap_hint: e("Tap an item to jump to the exact words in the transcript.", "ट्रांसक्रिप्ट में ठीक वही शब्द देखने के लिए किसी बिंदु पर टैप करें।"),
  no_evidence: e("No verified evidence quotes were found for this input.", "इस इनपुट के लिए कोई सत्यापित सबूत नहीं मिला।"),
  the_fact: e("The fact", "असली तथ्य"),
  consistent_with: e("Consistent with", "इससे मेल खाता है"),
  transcript: e("Transcript", "ट्रांसक्रिप्ट"),
  transcript_hint: e("Highlighted sentences are the evidence. Victim identifiers are masked.", "हाइलाइट किए वाक्य ही सबूत हैं। पीड़ित की पहचान वाले नंबर छिपाए गए हैं।"),
  true_facts: e("What is actually true", "असल में सच क्या है"),
  facts_back: e("Facts that back this up", "इसका समर्थन करने वाले तथ्य"),
  source: e("Source", "स्रोत"),
  do_now: e("Do this now", "अभी यह करें"),
  what_to_do: e("What to do", "क्या करें"),
  act_now: e("Do this now", "अभी करें"),
  act_next: e("Next", "फिर"),
  act_then: e("Then", "उसके बाद"),

  // Verdict extras
  sent_money: e("I already sent money", "मैंने पैसे भेज दिए हैं"),
  explain_parents: e("Explain to my parents", "मेरे माता-पिता को समझाएँ"),
  explain_stop: e("Stop reading aloud", "पढ़ना बंद करें"),
  explain_nov: e("No Hindi voice was found on this device, so the browser may read it in another voice. The Hindi text is shown below.", "इस डिवाइस पर हिंदी आवाज़ नहीं मिली, इसलिए ब्राउज़र किसी और आवाज़ में पढ़ सकता है। हिंदी पाठ नीचे दिखाया गया है।"),
  explain_unsup: e("Read-aloud is not supported in this browser. Please read the Hindi text below to your parents.", "इस ब्राउज़र में बोलकर सुनाना उपलब्ध नहीं है। कृपया नीचे का हिंदी पाठ अपने माता-पिता को पढ़कर सुनाएँ।"),
  explain_text_title: e("Reading in Hindi", "हिंदी में पढ़ा जा रहा पाठ"),

  // Complaint
  c_title: e("Complaint draft for cybercrime.gov.in", "cybercrime.gov.in के लिए शिकायत का मसौदा"),
  c_notice: e("AI-drafted, review before filing; Kavach never submits.", "AI द्वारा बनाया मसौदा, दर्ज करने से पहले जाँचें; कवच कभी स्वयं जमा नहीं करता।"),
  c_notice2: e("Kavach never files a complaint on your behalf. Review this draft, edit any field, then submit it yourself at", "कवच आपकी ओर से शिकायत दर्ज नहीं करता। इस मसौदे को जाँचें, कोई भी खाना बदलें, फिर स्वयं यहाँ जमा करें:"),
  c_or_call: e("or call 1930.", "या 1930 पर कॉल करें।"),
  c_lang: e("Complaint language", "शिकायत की भाषा"),
  c_none_needed: e("No complaint is needed because this does not look like a scam.", "शिकायत की ज़रूरत नहीं है क्योंकि यह ठगी नहीं लगती।"),
  c_edit_hint: e("Every field is editable. Your edits stay on this page.", "हर खाना बदला जा सकता है। आपके बदलाव इसी पेज पर रहते हैं।"),
  c_copy: e("Copy complaint", "शिकायत कॉपी करें"),
  c_copied: e("Copied", "कॉपी हो गया"),
  c_copied_msg: e("Complaint copied to your clipboard.", "शिकायत आपके क्लिपबोर्ड पर कॉपी हो गई।"),
  c_copy_fail: e("Could not copy. Select the text and copy it manually.", "कॉपी नहीं हो सका। पाठ चुनकर हाथ से कॉपी करें।"),
  c_pdf: e("Download PDF", "PDF डाउनलोड करें"),
  c_pdf_busy: e("Preparing PDF...", "PDF बन रहा है..."),
  c_pdf_fail: e("The PDF could not be created. Use Print and choose Save as PDF.", "PDF नहीं बन सका। प्रिंट चुनकर PDF में सेव करें।"),
  c_print: e("Print", "प्रिंट करें"),
  f_when: e("Incident date and time", "घटना की तारीख और समय"),
  f_mode: e("Mode of contact", "संपर्क का माध्यम"),
  f_suspects: e("Suspect numbers, UPI IDs and links", "संदिग्ध नंबर, UPI ID और लिंक"),
  f_amount: e("Amount lost", "खोई हुई राशि"),
  f_narrative: e("Narrative", "विवरण"),
  f_none: e("None found in the input", "इनपुट में कोई नहीं मिला"),

  // Family Shield
  fam_title: e("Alert my family", "मेरे परिवार को सचेत करें"),
  fam_hint: e("Send a bilingual warning with the verdict to someone you trust.", "भरोसेमंद व्यक्ति को फ़ैसले के साथ द्विभाषी चेतावनी भेजें।"),
  fam_contact: e("Trusted contact number", "भरोसेमंद संपर्क का नंबर"),
  fam_save: e("Save contact", "संपर्क सहेजें"),
  fam_saved: e("Saved on this device", "इस डिवाइस पर सहेजा गया"),
  fam_clear: e("Remove", "हटाएँ"),
  fam_bad: e("Enter a 10-digit mobile number.", "10 अंकों का मोबाइल नंबर लिखें।"),
  fam_wa: e("Alert on WhatsApp", "WhatsApp पर बताएँ"),
  fam_sms: e("Alert by SMS", "SMS से बताएँ"),
  fam_stored: e("Stored only in this browser.", "केवल इसी ब्राउज़र में रखा गया।"),

  // Guard
  g_title: e("Live Call Guard", "लाइव कॉल गार्ड"),
  g_sub: e("Put the suspicious call on speaker. Kavach listens in short chunks and warns you before you pay.", "संदिग्ध कॉल स्पीकर पर रखें। कवच छोटे हिस्सों में सुनता है और पैसे भेजने से पहले चेतावनी देता है।"),
  g_start: e("Guard this call", "इस कॉल पर नज़र रखें"),
  g_sim: e("Simulate live scam call", "लाइव ठगी कॉल का डेमो चलाएँ"),
  g_stop: e("Stop", "रोकें"),
  g_listening: e("Listening", "सुन रहा है"),
  g_simulating: e("Simulated demo call", "सिम्युलेटेड डेमो कॉल"),
  g_sim_note: e("A scripted, fictional scam call. No real person, number or account.", "एक लिखी हुई काल्पनिक ठगी कॉल। कोई असली व्यक्ति, नंबर या खाता नहीं।"),
  g_idle: e("Ready", "तैयार"),
  g_done: e("Call ended", "कॉल समाप्त"),
  g_hung: e("You hung up. Stay safe.", "आपने कॉल काट दी। सुरक्षित रहें।"),
  g_meter: e("Live risk", "लाइव जोखिम"),
  g_transcript: e("Rolling transcript", "लाइव ट्रांसक्रिप्ट"),
  g_transcript_empty: e("The transcript will appear here as the call is heard.", "कॉल सुनते ही ट्रांसक्रिप्ट यहाँ दिखेगा।"),
  g_flags: e("Red flags found", "मिले लाल झंडे"),
  g_flags_empty: e("No red flags yet.", "अभी कोई लाल झंडा नहीं।"),
  g_summary: e("Guarded so far", "अब तक की निगरानी"),
  g_flag_count: e("red flags", "लाल झंडे"),
  g_pattern: e("Pattern", "पैटर्न"),
  g_pattern_none: e("Not identified yet", "अभी पहचान नहीं हुई"),
  g_chunks: e("chunks analysed", "हिस्सों की जाँच हुई"),
  g_nomic: e("No microphone could be started on this device.", "इस डिवाइस पर माइक्रोफ़ोन शुरू नहीं हो सका।"),
  g_nomic_hint: e("You can still see the Guard work with the simulated call.", "आप सिम्युलेटेड कॉल से भी गार्ड का काम देख सकते हैं।"),
  g_denied: e("Microphone permission was denied. Allow it in your browser, or try the simulated call.", "माइक्रोफ़ोन की अनुमति नहीं मिली। ब्राउज़र में अनुमति दें, या सिम्युलेटेड कॉल आज़माएँ।"),
  g_mic_note: e("Audio is sent in short chunks, analysed and never stored.", "ऑडियो छोटे हिस्सों में भेजा जाता है, जाँचा जाता है और सहेजा नहीं जाता।"),
  g_error: e("Could not reach the Guard service. Retrying with the next chunk.", "गार्ड सेवा तक नहीं पहुँच सके। अगले हिस्से में फिर कोशिश होगी।"),
  a_hang: e("HANG UP NOW", "HANG UP NOW"),
  a_fraud: e("यह फ्रॉड है", "यह फ्रॉड है"),
  a_why: e("This call matches a known scam", "यह कॉल जानी-पहचानी ठगी से मेल खाती है"),
  a_hung: e("I hung up", "मैंने कॉल काट दी"),
  a_sent: e("I already sent money", "मैंने पैसे भेज दिए हैं"),
  a_close: e("Close alarm", "अलार्म बंद करें"),
  a_hint: e("Do not send money. Do not share OTP or PIN. Real police never ask for money on a call.", "पैसे न भेजें। OTP या PIN न बताएँ। असली पुलिस कॉल पर कभी पैसे नहीं माँगती।"),
  a_risk: e("Risk", "जोखिम"),

  // Rescue
  r_title: e("Golden-Hour Rescue", "गोल्डन आवर बचाव"),
  r_sub: e("Money already sent? The first hour matters most. Follow these steps now.", "पैसे भेज दिए हैं? पहला घंटा सबसे अहम है। अभी ये कदम उठाएँ।"),
  r_amount: e("Amount sent (Rs)", "भेजी गई राशि (रुपये)"),
  r_time: e("When did you send it?", "आपने कब भेजा?"),
  r_now: e("Set to now", "अभी का समय लगाएँ"),
  r_since: e("Time since transfer", "ट्रांसफर के बाद बीता समय"),
  r_left: e("Golden hour left", "गोल्डन आवर में बचा समय"),
  r_over: e("The golden hour has passed. Call 1930 anyway: recovery is still possible.", "गोल्डन आवर बीत चुका है। फिर भी 1930 पर कॉल करें: रकम वापस आ सकती है।"),
  r_progress: e("Golden hour progress", "गोल्डन आवर की प्रगति"),
  r_freeze: e("Freeze the money: tick each step", "पैसा फ्रीज़ कराएँ: हर कदम पर टिक करें"),
  r_s1: e("Call the cyber-fraud helpline", "साइबर फ्रॉड हेल्पलाइन पर कॉल करें"),
  r_s1d: e("Dial 1930 and give the amount, time, and the receiver's account or UPI ID.", "1930 डायल करें और राशि, समय और पाने वाले का खाता या UPI ID बताएँ।"),
  r_s2: e("Call your bank's fraud line", "अपने बैंक की फ्रॉड लाइन पर कॉल करें"),
  r_s2d: e("Use the number printed on your card or inside your official bank app. Ask them to hold or reverse the transaction.", "कार्ड पर छपा या आधिकारिक बैंक ऐप का नंबर इस्तेमाल करें। लेन-देन रोकने या वापस करने को कहें।"),
  r_s3: e("Block UPI and cards in your app", "अपने ऐप में UPI और कार्ड ब्लॉक करें"),
  r_s3d: e("Open your bank or UPI app, block the UPI ID and the card, and change your UPI PIN.", "अपना बैंक या UPI ऐप खोलें, UPI ID और कार्ड ब्लॉक करें और UPI PIN बदलें।"),
  r_s4: e("Report on cybercrime.gov.in", "cybercrime.gov.in पर शिकायत करें"),
  r_s4d: e("File the complaint below on the national portal. Kavach cannot do this for you.", "नीचे की शिकायत राष्ट्रीय पोर्टल पर दर्ज करें। कवच यह आपकी ओर से नहीं कर सकता।"),
  r_call1930: e("Call 1930 now", "अभी 1930 पर कॉल करें"),
  r_open_portal: e("Open cybercrime.gov.in", "cybercrime.gov.in खोलें"),
  r_evidence: e("Collect evidence: tick what you have saved", "सबूत जुटाएँ: जो सहेज लिया उस पर टिक करें"),
  r_e1: e("Screenshots of the chat, call log and any links", "चैट, कॉल लॉग और लिंक के स्क्रीनशॉट"),
  r_e2: e("Payment receipt with the transaction (UTR) number", "लेन-देन (UTR) नंबर वाली भुगतान रसीद"),
  r_e3: e("Bank statement showing the debit", "डेबिट दिखाने वाला बैंक स्टेटमेंट"),
  r_e4: e("The scammer's phone number, UPI ID, account or website", "ठग का फ़ोन नंबर, UPI ID, खाता या वेबसाइट"),
  r_e5: e("Do not delete the chat or block the number yet", "अभी चैट डिलीट न करें और नंबर ब्लॉक न करें"),
  r_complaint: e("Your complaint, pre-filled", "आपकी शिकायत, पहले से भरी हुई"),
  r_context: e("Pre-filled from your last check: {p}", "आपकी पिछली जाँच से भरा गया: {p}"),
  r_done_count: e("{a} of {b} steps done", "{b} में से {a} कदम पूरे"),
  r_saved: e("Your ticks and entries are saved on this device.", "आपके टिक और भरी जानकारी इसी डिवाइस पर सहेजी गई है।"),

  // Errors
  e_title: e("Something went wrong", "कुछ गड़बड़ हो गई"),
  e_body: e("This page hit an unexpected problem. Your data was not lost. Please try again.", "इस पेज में अनपेक्षित समस्या आ गई। आपका डेटा सुरक्षित है। कृपया फिर कोशिश करें।"),
  e_retry: e("Try again", "फिर कोशिश करें"),
  e_home: e("Go to home", "होम पर जाएँ"),
} satisfies Record<string, Entry>;

export type Key = keyof typeof DICT;

interface Ctx {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: Key, vars?: Record<string, string | number>) => string;
}

const LangContext = createContext<Ctx>({ lang: "en", setLang: () => {}, t: (k) => DICT[k].en });

export function LangProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    try {
      if (localStorage.getItem(LANG_KEY) === "hi") setLangState("hi");
    } catch {
      /* storage unavailable */
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try {
      localStorage.setItem(LANG_KEY, l);
    } catch {
      /* storage unavailable */
    }
  }, []);

  const t = useCallback<Ctx["t"]>(
    (key, vars) => {
      let s: string = DICT[key][lang];
      if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
      return s;
    },
    [lang],
  );

  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t]);
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export const useLang = () => useContext(LangContext);
