// ==============================================================================
// Yemen Developers Community — Supabase Server Audit Logger (Layer 12 Server)
// ==============================================================================

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { AuditEventInput, IAuditLoggerContract } from '../../11-repository-contracts';
import type { SupabaseAdapterConfig } from './SupabaseAuthAdapter';

export class SupabaseAuditLogger implements IAuditLoggerContract {
  private readonly serviceClient: SupabaseClient;

  constructor(config: Pick<SupabaseAdapterConfig, 'url' | 'serviceRoleKey'>) {
    this.serviceClient = createClient(config.url, config.serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
  }

  async recordEvent(event: AuditEventInput): Promise<void> {
    try {
      await this.serviceClient.from('audit_log').insert({
        actor_id: event.actorId ?? null,
        action: event.action,
        target_type: event.targetType ?? null,
        target_id: event.targetId ?? null,
        ip_hash: event.ipHash ?? null,
        user_agent: event.userAgent ? event.userAgent.slice(0, 255) : null,
        metadata: event.metadata ?? null,
      });
    } catch {
      // Non-blocking audit logging
    }
  }
}
