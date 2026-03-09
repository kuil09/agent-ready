import { notFound } from "next/navigation";
import { ScanView } from "@/components/scan-view";
import { createSamplePayload, SAMPLE_SCAN_ID } from "@/lib/audit/sample-report";
import { getAuditStore } from "@/lib/audit/store";

export const dynamic = "force-dynamic";

export default async function ScanPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const payload =
    id === SAMPLE_SCAN_ID ? createSamplePayload() : getAuditStore().getScanPayload(id);

  if (!payload) {
    notFound();
  }

  return (
    <main className="scan-shell">
      <ScanView scanId={id} initialPayload={payload} />
    </main>
  );
}
