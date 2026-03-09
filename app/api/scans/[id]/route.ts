import { NextResponse } from "next/server";
import { createSamplePayload, SAMPLE_SCAN_ID } from "@/lib/audit/sample-report";
import { getAuditStore } from "@/lib/audit/store";

export const runtime = "nodejs";

export async function GET(
  _: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (id === SAMPLE_SCAN_ID) {
    return NextResponse.json(createSamplePayload());
  }

  const payload = getAuditStore().getScanPayload(id);
  if (!payload) {
    return NextResponse.json(
      {
        error: "Scan not found."
      },
      { status: 404 }
    );
  }

  return NextResponse.json(payload);
}
