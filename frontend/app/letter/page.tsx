"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { DemandLetter } from "@/components/DemandLetter";
import { AuthGate } from "@/components/AuthGate";
import { getAccessToken } from "@/lib/auth";
import { cn } from "@/lib/utils";

function PrinterIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="6 9 6 2 18 2 18 9" />
      <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
      <rect width="12" height="8" x="6" y="14" />
    </svg>
  );
}

function Share2Icon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
      <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
    </svg>
  );
}

function PencilIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  );
}

export default function LetterPage() {
  const t = useTranslations();
  const [html, setHtml] = useState("");
  const [editMode, setEditMode] = useState(false);
  const [editText, setEditText] = useState("");

  const [propertyAddress, setPropertyAddress] = useState("");
  const [paymentDeadline, setPaymentDeadline] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [landlordContact, setLandlordContact] = useState("");
  const [tenantSignature, setTenantSignature] = useState("");

  useEffect(() => {
    if (!getAccessToken()) {
      setHtml("");
      setEditText("");
      return;
    }
    try {
      const stored = localStorage.getItem("kg_letter");
      if (stored) {
        setHtml(stored);
        setEditText(stored);
      }
      const casesRaw = localStorage.getItem("kg_cases");
      if (casesRaw) {
        const cases = JSON.parse(casesRaw);
        const agreementCase = cases.find((c: any) => c.data?.endpoint === "/agreement");
        if (agreementCase?.data?.result?.data) {
          const d = agreementCase.data.result.data;
          if (d.rent) setPaymentMethod("Bank transfer / cash");
        }
      }
    } catch {}
  }, []);

  const handlePrint = () => window.print();

  const handleShare = () => {
    const text = encodeURIComponent(html.replace(/<[^>]*>/g, " ").slice(0, 500));
    window.open(`https://wa.me/?text=${text}`, "_blank");
  };

  const handleSaveEdit = () => {
    setHtml(editText);
    try { localStorage.setItem("kg_letter", editText); } catch {}
    setEditMode(false);
  };

  const enrichedHtml = (() => {
    if (!html) return "";
    let out = html;
    if (propertyAddress) {
      out = out.replace(/<\/h1>|<\/h2>|<p>/i, (m) => `<p><strong>Property:</strong> ${propertyAddress}</p>${m}`);
    }
    return out;
  })();

  const displayHtml = enrichedHtml || html;

  const missingFields = [
    !propertyAddress && "Property address",
    !paymentDeadline && "Payment deadline",
    !paymentMethod && "Payment method",
    !tenantSignature && "Your signature / name",
  ].filter(Boolean);

  return (
    <AuthGate>
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <h1 className="text-2xl font-bold text-[var(--ink-primary)]">{t("letterTitle")}</h1>
        <div className="flex flex-wrap gap-2">
          <Button
            onClick={() => { setEditMode((v) => !v); setEditText(html); }}
            className={cn(
              "h-11 px-4 rounded-xl border border-[var(--border-hairline)] flex items-center gap-2 text-sm font-medium transition-colors",
              editMode
                ? "bg-[var(--accent-emerald)] text-white border-[var(--accent-emerald)]"
                : "bg-white text-[var(--ink-primary)] hover:bg-[#fbf9f5]"
            )}
          >
            <PencilIcon className="h-4 w-4" />
            {editMode ? "Back to preview" : "Edit letter"}
          </Button>
          <Button
            onClick={handlePrint}
            className="h-11 px-4 rounded-xl bg-[var(--accent-emerald)] text-white hover:bg-[var(--accent-emerald-hover)] flex items-center gap-2 text-sm font-medium"
            aria-label={t("printPdf")}
          >
            <PrinterIcon className="h-4 w-4" />
            <span>{t("printPdf")}</span>
          </Button>
          <Button
            onClick={handleShare}
            className="h-11 px-4 rounded-xl border border-[var(--border-hairline)] bg-white text-[var(--ink-primary)] hover:bg-[#fbf9f5] flex items-center gap-2 text-sm font-medium"
            aria-label={t("shareWhatsApp")}
          >
            <Share2Icon className="h-4 w-4" />
            <span>{t("shareWhatsApp")}</span>
          </Button>
        </div>
      </div>

      {!editMode && missingFields.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 space-y-2 print:hidden">
          <div className="text-xs font-semibold text-amber-900">Complete your letter — fields missing:</div>
          <div className="grid gap-2 sm:grid-cols-2">
            <input
              type="text"
              placeholder="Property address (required)"
              value={propertyAddress}
              onChange={(e) => setPropertyAddress(e.target.value)}
              className="h-10 rounded-lg border border-amber-200 bg-white px-3 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]/60 focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
            <input
              type="text"
              placeholder="Payment deadline (e.g. 7 days from today)"
              value={paymentDeadline}
              onChange={(e) => setPaymentDeadline(e.target.value)}
              className="h-10 rounded-lg border border-amber-200 bg-white px-3 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]/60 focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
            <input
              type="text"
              placeholder="Payment method (bank transfer / cash / Easypaisa)"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="h-10 rounded-lg border border-amber-200 bg-white px-3 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]/60 focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
            <input
              type="text"
              placeholder="Landlord contact number"
              value={landlordContact}
              onChange={(e) => setLandlordContact(e.target.value)}
              className="h-10 rounded-lg border border-amber-200 bg-white px-3 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]/60 focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
            <input
              type="text"
              placeholder="Your full name (signature)"
              value={tenantSignature}
              onChange={(e) => setTenantSignature(e.target.value)}
              className="h-10 rounded-lg border border-amber-200 bg-white px-3 text-sm col-span-full text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]/60 focus:outline-none focus:ring-2 focus:ring-amber-400 sm:col-span-1"
            />
          </div>
        </div>
      )}

      <div className="rounded-xl border border-[var(--border-hairline)] bg-[#fbf9f5] px-4 py-3 text-xs text-[var(--ink-muted)] leading-relaxed print:hidden">
        <span className="font-semibold text-[var(--ink-primary)]">Not legal advice.</span>{" "}
        This letter is generated by AI for informational purposes only. Applicable law depends on your property&apos;s location.
        In Punjab, the Punjab Rented Premises Act 2009 may apply. Verify citations and consult a legal professional before sending.
      </div>

      {editMode ? (
        <div className="space-y-3">
          <textarea
            value={editText}
            onChange={(e) => setEditText(e.target.value)}
            rows={30}
            className="w-full rounded-2xl border border-[var(--border-hairline)] bg-white p-4 text-sm font-mono text-[var(--ink-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-emerald)] resize-y"
            spellCheck={false}
          />
          <div className="flex gap-3">
            <Button
              onClick={handleSaveEdit}
              className="h-11 px-6 rounded-xl bg-[var(--accent-emerald)] text-white hover:bg-[var(--accent-emerald-hover)] font-medium"
            >
              Save changes
            </Button>
            <Button
              onClick={() => setEditMode(false)}
              className="h-11 px-6 rounded-xl border border-[var(--border-hairline)] bg-white text-[var(--ink-primary)] hover:bg-[#fbf9f5]"
            >
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <div id="letter-content" className="rounded-2xl border border-[var(--border-hairline)] bg-white p-6 shadow-sm">
          {(propertyAddress || paymentDeadline || paymentMethod || tenantSignature) && (
            <div className="mb-4 pb-4 border-b border-[var(--border-hairline)] space-y-1 text-sm">
              {propertyAddress && (
                <div><span className="font-semibold">Property:</span> {propertyAddress}</div>
              )}
              {paymentDeadline && (
                <div><span className="font-semibold">Payment deadline:</span> {paymentDeadline}</div>
              )}
              {paymentMethod && (
                <div><span className="font-semibold">Payment method:</span> {paymentMethod}</div>
              )}
            </div>
          )}

          <DemandLetter html={displayHtml} />

          {tenantSignature && (
            <div className="mt-8 pt-4 border-t border-[var(--border-hairline)] space-y-6">
              <div className="space-y-1">
                <div className="text-sm font-semibold text-[var(--ink-primary)]">Yours sincerely,</div>
                <div className="mt-6 border-b border-[var(--ink-primary)] w-48" />
                <div className="text-sm text-[var(--ink-primary)] mt-1">{tenantSignature}</div>
                {landlordContact && (
                  <div className="text-xs text-[var(--ink-muted)]">Contact: {landlordContact}</div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {!html && (
        <div className="text-center text-sm text-[var(--ink-muted)] py-12">
          No letter generated yet. Complete the move-out comparison to generate your demand letter.
        </div>
      )}
    </div>
    </AuthGate>
  );
}
