import { NextResponse } from "next/server";
import { getAuditStore } from "@/lib/audit/store";

export const runtime = "nodejs";

export async function GET(
  _: Request,
  { params }: { params: Promise<{ host: string }> }
) {
  const { host } = await params;
  const history = getAuditStore().getHistory(decodeURIComponent(host));
  return NextResponse.json({ history });
}
