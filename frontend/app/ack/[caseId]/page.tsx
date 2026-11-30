"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useParams } from "next/navigation";
import { AuthGate } from "@/components/AuthGate";
import { LandlordAck } from "@/components/LandlordAck";
import { ackCase, getCase } from "@/lib/api";

export default function AckPage() {
  const t = useTranslations();
  const params = useParams();
  const caseId = typeof params.caseId === "string" ? params.caseId : "";
  const [acknowledged, setAcknowledged] = useState(false);
  const [acknowledgedAt, setAcknowledgedAt] = useState<string | undefined>(undefined);
  const [savedNote, setSavedNote] = useState<string | null>(null);
  const [aiSummary, setAiSummary] = useState<any>(null);
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    async function load() {
      try {
        const remote = await getCase(caseId);
        if (!mounted) return;
        setAiSummary(remote.result?.data ?? remote.result ?? null);
        setImageUrls(Array.isArray(remote.image_urls) ? remote.image_urls : []);
        setAcknowledged(!!remote.acknowledged);
        setAcknowledgedAt(remote.acknowledged_at || undefined);
        setSavedNote(remote.landlord_note || null);
      } catch {
        try {
          const stored = localStorage.getItem(`kg_case_${caseId}`);
          if (stored && mounted) {
            const data = JSON.parse(stored);
            setAiSummary(data.result?.data ?? data.result ?? null);
            setAcknowledged(!!data.acknowledged);
            setAcknowledgedAt(data.acknowledgedAt || undefined);
            setSavedNote(data.landlordNote || null);
          }
        } catch {}
      } finally {
        if (mounted) setLoading(false);
      }
    }

    if (caseId) load();
    else setLoading(false);

    return () => {
      mounted = false;
    };
  }, [caseId]);

  const handleConfirm = async (landlordNote?: string) => {
    let ackTime = new Date().toISOString();
    try {
      const res = await ackCase(caseId, landlordNote);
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

  if (loading) return <div className="p-4">{t("loading")}</div>;

  return (
    <AuthGate>
      <div className="min-h-screen bg-gray-50 p-4 rtl:pl-4 ltr:pr-4">
        <div className="max-w-2xl mx-auto">
          <LandlordAck
            caseId={caseId}
            aiSummary={aiSummary}
            imageUrls={imageUrls}
            onConfirm={handleConfirm}
            acknowledged={acknowledged}
            acknowledgedAt={acknowledgedAt}
            savedNote={savedNote}
          />
        </div>
      </div>
    </AuthGate>
  );
}
