import { runAuditScan } from "@/lib/audit/engine";
import { getAuditStore } from "@/lib/audit/store";

class LocalScanQueue {
  private running = new Set<string>();

  enqueue(scanId: string): void {
    if (this.running.has(scanId)) {
      return;
    }

    this.running.add(scanId);
    setTimeout(async () => {
      try {
        await runAuditScan(getAuditStore(), scanId);
      } finally {
        this.running.delete(scanId);
      }
    }, 20);
  }
}

declare global {
  // eslint-disable-next-line no-var
  var __scanQueue: LocalScanQueue | undefined;
}

export function getScanQueue(): LocalScanQueue {
  if (!globalThis.__scanQueue) {
    globalThis.__scanQueue = new LocalScanQueue();
  }
  return globalThis.__scanQueue;
}
