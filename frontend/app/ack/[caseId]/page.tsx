"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useParams, useSearchParams, useRouter } from "next/navigation";
import { AuthGate } from "@/components/AuthGate";
import { LandlordAck } from "@/components/LandlordAck";
import { ErrorState } from "@/components/ErrorState";
import { ackCase, getCase, updateCase, deleteCase, removeCaseLocally } from "@/lib/api";

export default function AckPage() {
  const t = useTranslations();
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const caseId = typeof params.caseId === "string" ? params.caseId : "";
  const shareToken = searchParams.get("token");
  const [acknowledged, setAcknowledged] = useState(false);
  const [acknowledgedAt, setAcknowledgedAt] = useState<string | undefined>(undefined);
  const [savedNote, setSavedNote] = useState<string | null>(null);
  const [aiSummary, setAiSummary] = useState<any>(null);
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [propertyLocation, setPropertyLocation] = useState("");
  const [googleMapsUrl, setGoogleMapsUrl] = useState("");
  const [savingMeta, setSavingMeta] = useState(false);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const loadCase = async (isMounted?: () => boolean) => {
    setLoading(true);
    setLoadError(null);
    try {
      const remote = await getCase(caseId, shareToken);
      if (isMounted && !isMounted()) return;
      setAiSummary(remote.result?.data ?? remote.result ?? null);
      setImageUrls(Array.isArray(remote.image_urls) ? remote.image_urls : []);
      setTitle(remote.title || "");
      setPropertyLocation(remote.property_location || "");
      setGoogleMapsUrl(remote.google_maps_url || "");
      if (remote.share_token && typeof window !== "undefined") {
        setShareUrl(`${window.location.origin}/ack/${caseId}?token=${remote.share_token}`);
      }
      setAcknowledged(!!remote.acknowledged);
      setAcknowledgedAt(remote.acknowledged_at || undefined);
      setSavedNote(remote.landlord_note || null);
    } catch (err: any) {
      let foundLocal = false;
      try {
        const stored = localStorage.getItem(`kg_case_${caseId}`);
        if (stored && (!isMounted || isMounted())) {
          const data = JSON.parse(stored);
          setAiSummary(data.result?.data ?? data.result ?? null);
          setAcknowledged(!!data.acknowledged);
          setAcknowledgedAt(data.acknowledgedAt || undefined);
          setSavedNote(data.landlordNote || null);
          foundLocal = true;
        }
      } catch {}
      if (!foundLocal && (!isMounted || isMounted())) {
        setLoadError(err?.message || "Could not load this rental record.");
      }
    } finally {
      if (!isMounted || isMounted()) setLoading(false);
    }
  };

  useEffect(() => {
    let mounted = true;
    if (caseId) {
      loadCase(() => mounted);
    } else {
      setLoading(false);
      setLoadError("No case ID was provided.");
    }

    return () => {
      mounted = false;
    };
  }, [caseId, shareToken]);

  const handleConfirm = async (landlordNote?: string) => {
    let ackTime = new Date().toISOString();
    try {
      const res = await ackCase(caseId, landlordNote, shareToken);
      ackTime = res.acknowledged_at || ackTime;
    } catch {}

    try {
      const existing = localStorage.getItem(`kg_case_${caseId}`);
      const data = existing ? JSON.parse(existing) : {};
      localStorage.setItem(
        `kg_case_${caseId}`,
        JSON.stringify({
          ...data,
          acknowledged: true,
          acknowledgedAt: ackTime,
          ...(landlordNote ? { landlordNote } : {}),
        })
      );
      setAcknowledged(true);
      setAcknowledgedAt(ackTime);
      if (landlordNote) setSavedNote(landlordNote);
    } catch {}
  };

  const handleSaveMeta = async () => {
    setSavingMeta(true);
    setActionError(null);
    try {
      await updateCase(caseId, {
        title: title.trim() || undefined,
        property_location: propertyLocation.trim() || undefined,
        google_maps_url: googleMapsUrl.trim() || undefined,
      });
    } catch (err: any) {
      setActionError(err?.message || "Failed to save changes.");
    } finally {
      setSavingMeta(false);
    }
  };

  const handleDeleteAgreement = async () => {
    if (!window.confirm("Remove this agreement permanently?")) return;
    setActionError(null);
    try {
      await deleteCase(caseId);
      removeCaseLocally(caseId);
      router.push("/");
    } catch (err: any) {
      setActionError(err?.message || "Failed to remove agreement.");
    }
  };

  const handleCopyShare = () => {
    if (!shareUrl) return;
    navigator.clipboard?.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  if (loading) {
    return (
      <div
        role="status"
        aria-label={t("loading")}
        className="max-w-2xl mx-auto p-4 sm:p-6 space-y-4"
      >
        <div className="h-24 rounded-2xl bg-[var(--border-hairline)]/60 animate-pulse" />
        <div className="h-44 rounded-2xl bg-[var(--border-hairline)]/45 animate-pulse" />
        <span className="sr-only">{t("loading")}</span>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="min-h-[65dvh] bg-[var(--bg-paper)] p-4 flex items-center justify-center">
        <ErrorState
          variant="page"
          message={loadError}
          onRetry={caseId ? () => loadCase() : undefined}
          navActions={[
            { label: t("backToHome"), href: "/", icon: "home" },
            { label: t("agreement"), href: "/agreement", icon: "agreement" },
            { label: t("inspect"), href: "/inspect", icon: "inspect" },
          ]}
        />
      </div>
    );
  }

  const content = (
    <div className="min-h-[100dvh] bg-[var(--bg-paper)] p-4 rtl:pl-4 ltr:pr-4">
      <div className="max-w-2xl mx-auto space-y-4">
        {actionError && (
          <ErrorState
            message={actionError}
            onDismiss={() => setActionError(null)}
            navActions={[{ label: t("backToHome"), href: "/", icon: "home" }]}
          />
        )}
        {/* Share CTA for Renter */}
        {!shareToken && shareUrl && (
          <div className="rounded-xl border-2 border-[var(--accent-emerald)]/30 bg-emerald-50/70 p-4 space-y-3">
            <div>
              <h2 className="text-sm font-bold text-emerald-950">
                Send to Landlord for Review
              </h2>
              <p className="text-xs text-emerald-900 mt-0.5 leading-relaxed">
                Share this secure link with your landlord so they can review AI findings, your comments, and all captured photos without needing an account.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyShare}
                className="px-4 py-2 rounded-lg bg-[var(--accent-emerald)] text-white text-xs font-semibold hover:bg-[var(--accent-emerald-hover)] transition-colors cursor-pointer"
              >
                {copied ? "✓ Link Copied!" : "Copy Landlord Link"}
              </button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(
                  `Please review and acknowledge our tenancy agreement on Kiraya Guard: ${shareUrl}`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 rounded-lg border border-emerald-300 bg-white text-emerald-900 text-xs font-semibold hover:bg-emerald-100/60 transition-colors"
              >
                Share via WhatsApp
              </a>
            </div>
          </div>
        )}

        {/* Rename, House Location & Remove (Renter only) */}
        {!shareToken && (
          <div className="rounded-xl border border-[var(--border-hairline)] bg-white p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
                Agreement Details &amp; Location
              </span>
              <button
                type="button"
                onClick={handleDeleteAgreement}
                className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
              >
                Remove Agreement
              </button>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Rename agreement (e.g. DHA Phase 5 Flat)"
                className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-paper)] px-3 py-2 text-xs text-[var(--ink-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-emerald)]"
              />
              <input
                type="text"
                value={propertyLocation}
                onChange={(e) => setPropertyLocation(e.target.value)}
                placeholder="House address / area"
                className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-paper)] px-3 py-2 text-xs text-[var(--ink-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-emerald)]"
              />
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="url"
                value={googleMapsUrl}
                onChange={(e) => setGoogleMapsUrl(e.target.value)}
                placeholder="Paste Google Maps link (https://maps.google.com/...)"
                className="flex-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-paper)] px-3 py-2 text-xs text-[var(--ink-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-emerald)]"
              />
              <button
                type="button"
                onClick={handleSaveMeta}
                disabled={savingMeta}
                className="px-4 py-2 rounded-lg bg-[var(--accent-emerald)] text-white text-xs font-semibold hover:bg-[var(--accent-emerald-hover)] disabled:opacity-50 transition-colors cursor-pointer shrink-0"
              >
                {savingMeta ? "Saving…" : "Save Details"}
              </button>
            </div>
          </div>
        )}

        {/* Property Location Banner (visible to Landlord too) */}
        {(title || propertyLocation || googleMapsUrl) && (
          <div className="rounded-xl border border-[var(--border-hairline)] bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              {title && <div className="text-sm font-bold text-[var(--ink-primary)]">{title}</div>}
              {propertyLocation && <div className="text-xs text-[var(--ink-muted)]">{propertyLocation}</div>}
            </div>
            {googleMapsUrl && (
              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-semibold text-[var(--accent-emerald)] hover:underline"
              >
                Open in Google Maps ↗
              </a>
            )}
          </div>
        )}

        <LandlordAck
          caseId={caseId}
          aiSummary={aiSummary}
          imageUrls={imageUrls}
          shareUrl={shareUrl}
          onConfirm={handleConfirm}
          acknowledged={acknowledged}
          acknowledgedAt={acknowledgedAt}
          savedNote={savedNote}
        />
      </div>
    </div>
  );

  return shareToken ? content : <AuthGate>{content}</AuthGate>;
}
