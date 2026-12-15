// ==============================================================================
// Yemen Developers Community — Shared Supabase Server Error & Key Helpers
// Keeps 25006 read-only detection and key classification consistent across Layer 12 & BFF.
// ==============================================================================

export const READ_ONLY_DB_USER_MESSAGE =
  'الخدمة غير متاحة مؤقتاً بسبب امتلاء قاعدة البيانات. يرجى المحاولة لاحقاً أو التواصل مع الإدارة.';

export type ServiceRoleKeyType = 'missing' | 'publishable' | 'secret' | 'jwt' | 'same_as_anon';

export interface SupabaseLikeError {
  readonly code?: string | null;
  readonly message?: string | null;
  readonly details?: string | null;
  readonly hint?: string | null;
  readonly status?: number | null;
}

export function isReadOnlyDatabaseError(error: unknown): boolean {
  if (!error || typeof error !== 'object') {
    if (typeof error === 'string') {
      const lower = error.toLowerCase();
      return (
        lower.includes('25006') ||
        lower.includes('read-only') ||
        lower.includes('read_only') ||
        lower.includes('read_only_sql_transaction')
      );
    }
    return false;
  }

  const err = error as SupabaseLikeError;
  const code = typeof err.code === 'string' ? err.code.trim() : '';
  if (code === '25006') {
    return true;
  }

  const combined = `${err.message ?? ''} ${err.details ?? ''} ${err.hint ?? ''}`.toLowerCase();
  return (
    combined.includes('25006') ||
    combined.includes('read_only_sql_transaction') ||
    combined.includes('read-only transaction') ||
    combined.includes('read-only mode') ||
    combined.includes('in a read-only') ||
    combined.includes('read only') ||
    combined.includes('read-only')
  );
}

export function detectSupabaseKeyType(
  serviceRoleKey?: string,
  anonKey?: string,
): ServiceRoleKeyType {
  const trimmedKey = serviceRoleKey?.trim();
  if (!trimmedKey) {
    return 'missing';
  }

  const trimmedAnon = anonKey?.trim();
  if (trimmedAnon && trimmedKey === trimmedAnon) {
    return 'same_as_anon';
  }

  if (trimmedKey.startsWith('sb_publishable_')) {
    return 'publishable';
  }

  if (trimmedKey.startsWith('sb_secret_')) {
    return 'secret';
  }

  if (trimmedKey.startsWith('eyJ')) {
    return 'jwt';
  }

  return 'secret';
}
