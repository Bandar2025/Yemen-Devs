// ==============================================================================
// Yemen Developers Community — IAuditLoggerContract (Layer 11)
// ==============================================================================

export interface AuditEventInput {
  readonly actorId?: string | null;
  readonly action: string;
  readonly targetType?: string;
  readonly targetId?: string;
  readonly ipHash?: string;
  readonly userAgent?: string;
  readonly metadata?: Record<string, unknown>;
}

export interface IAuditLoggerContract {
  recordEvent(event: AuditEventInput): Promise<void>;
}
