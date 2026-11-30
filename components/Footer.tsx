"use client";

import Link from "next/link";
import { useLang } from "@/lib/i18n";
import { InstallButton } from "./InstallButton";
import { useL } from "./useL";

export function Footer() {
  const { t } = useLang();
  const L = useL();
  const links: [string, string][] = [
    ["/analyze", L("Check a call", "कॉल जाँचें")],
    ["/guard", L("Live Guard", "लाइव गार्ड")],
    ["/rescue", L("Rescue", "बचाव")],
    ["/business", L("Business", "व्यवसाय")],
    ["/architecture", L("Architecture", "आर्किटेक्चर")],
    ["/eval", L("Evaluation", "मूल्यांकन")],
    ["/lookup", L("Suspect Lookup", "संदिग्ध जाँच")],
    ["/xray", L("Link X-ray", "लिंक एक्स-रे")],
    ["/qr", L("QR Scanner", "QR स्कैनर")],
    ["/security", L("Security", "सुरक्षा")],
    ["/academy", L("Academy", "अकादमी")],
    ["/pulse", L("Scam Pulse", "ठगी नब्ज़")],
    ["/console", L("Fraud Console", "फ़्रॉड कंसोल")],
    ["/developers", L("API", "API")],
  ];
  return (
    <footer className="no-print mx-auto max-w-5xl px-4 py-10 text-sm text-muted">
      <nav aria-label={L("Footer", "फ़ुटर")} className="mb-4 flex flex-wrap gap-x-1">
        {links.map(([href, label]) => (
          <Link key={href} href={href} className="tap px-2 font-bold text-ink underline">{label}</Link>
        ))}
        <InstallButton />
      </nav>
      <p>
        {t("footer")}{" "}
        <a className="tap font-bold text-accent-text underline" href="tel:1930">1930</a>.
      </p>
      <p className="mt-2">{L("Privacy: nothing is stored on our servers. History stays in your browser.", "गोपनीयता: हमारे सर्वर पर कुछ संग्रहित नहीं होता। इतिहास आपके ब्राउज़र में रहता है।")}</p>
    </footer>
  );
}
