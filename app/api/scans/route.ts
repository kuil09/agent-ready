import { NextRequest, NextResponse } from "next/server";
import { getScanQueue } from "@/lib/audit/queue";
import { getAuditStore } from "@/lib/audit/store";
import { normalizeHost, normalizeUrl } from "@/lib/audit/url";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const url = normalizeUrl(String(body.url ?? ""));
    const store = getAuditStore();
    const site = store.upsertSite(url, normalizeHost(url));
    const scan = store.createScan(site);

    getScanQueue().enqueue(scan.id);

    return NextResponse.json({
      scanId: scan.id,
      status: scan.status
    });
  } catch {
    return NextResponse.json(
      {
        error: "A valid public URL is required."
      },
      { status: 400 }
    );
  }
}
