"use client";

import { useEffect, useMemo, useState } from "react";
import { buildShieldMessage, loadContact, normalizeContact, saveContact, smsLink, whatsappLink, type ShieldInfo } from "@/lib/family";
import { useLang } from "@/lib/i18n";
import { ChatIcon, UsersIcon } from "./icons";

/** "Alert my family": wa.me and sms: links with a bilingual warning, plus a trusted contact saved on this device. */
export function FamilyShield({ info }: { info: ShieldInfo }) {
  const { t } = useLang();
  const [contact, setContact] = useState("");
  const [input, setInput] = useState("");
  const [error, setError] = useState(false);

  useEffect(() => {
    const saved = loadContact();
    setContact(saved);
    setInput(saved ? saved.slice(2) : "");
  }, []);

  const message = useMemo(() => buildShieldMessage(info), [info]);

  const onSave = () => {
    const digits = normalizeContact(input);
    if (!digits) {
      setError(true);
      return;
    }
    setError(false);
    saveContact(digits);
    setContact(digits);
    setInput(digits.slice(2));
  };
  const onClear = () => {
    saveContact("");
    setContact("");
    setInput("");
  };

  return (
    <section aria-label={t("fam_title")} data-testid="family-shield" className="no-print card p-4 sm:p-5">
      <h2 className="flex items-center gap-2 text-lg font-extrabold">
        <UsersIcon width={22} height={22} className="text-accent-text" /> {t("fam_title")}
      </h2>
      <p className="mt-1 text-sm text-muted">{t("fam_hint")}</p>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label htmlFor="trusted" className="text-xs font-extrabold uppercase tracking-wider text-muted">{t("fam_contact")}</label>
          <div className="mt-1 flex items-center gap-2">
            <span className="num rounded-xl border border-line bg-surface-2 px-3 py-3 font-bold">+91</span>
            <input
              id="trusted"
              data-testid="trusted-contact"
              inputMode="numeric"
              autoComplete="tel-national"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="98765 43210"
              className="num min-h-12 w-full rounded-xl border border-line bg-bg px-3 text-base text-ink"
            />
          </div>
        </div>
        <button type="button" onClick={onSave} data-testid="save-contact" className="btn btn-ghost">{t("fam_save")}</button>
      </div>
      <p role="status" className="mt-2 min-h-5 text-sm font-semibold">
        {error && <span className="text-scam">{t("fam_bad")}</span>}
        {!error && contact && (
          <span className="text-safe">
            {t("fam_saved")}: <span className="num">+{contact.slice(0, 2)} {contact.slice(2)}</span>{" "}
            <button type="button" onClick={onClear} className="tap underline text-muted">{t("fam_clear")}</button>
          </span>
        )}
      </p>

      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <a data-testid="alert-whatsapp" href={whatsappLink(message, contact)} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
          <ChatIcon width={18} height={18} /> {t("fam_wa")}
        </a>
        <a data-testid="alert-sms" href={smsLink(message, contact)} className="btn btn-ghost">
          <ChatIcon width={18} height={18} /> {t("fam_sms")}
        </a>
      </div>
      <p className="mt-2 text-xs text-muted">{t("fam_stored")}</p>
    </section>
  );
}
