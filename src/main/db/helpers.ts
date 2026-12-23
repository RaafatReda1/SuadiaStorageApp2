import { getLiveDb } from './connection';
import { auditLogs } from './schema';

export function writeAuditLog(params: {
  staffId: number | null;
  action: string;
  entityType: string;
  entityId?: string | number | null;
  summaryAr: string;
  payload?: unknown;
}): void {
  try {
    getLiveDb()
      .insert(auditLogs)
      .values({
        staffId: params.staffId,
        action: params.action,
        entityType: params.entityType,
        entityId:
          params.entityId === undefined || params.entityId === null
            ? null
            : String(params.entityId),
        summaryAr: params.summaryAr,
        payloadJson: params.payload ? JSON.stringify(params.payload) : null,
      })
      .run();
  } catch {
    // Non-fatal audit logging failure
  }
}
