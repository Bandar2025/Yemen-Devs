import type { AccessBoundaryState } from '../08-domain';
import type { IAccessBoundaryContract } from '../11-repository-contracts';

export class SupabaseAccessBoundaryAdapter implements IAccessBoundaryContract {
  private readonly authenticated: boolean;

  constructor(authenticated = false) {
    this.authenticated = authenticated;
  }

  getAccessBoundary(previewProfileId: string): AccessBoundaryState {
    return {
      mode: 'phase-2-supabase-auth',
      isAuthenticated: this.authenticated,
      canPersistToServer: this.authenticated,
      previewProfileId,
      noticeAr: this.authenticated
        ? 'المرحلة الثانية (حساب موثق): الجلسة محمية عبر Express HttpOnly Cookie وقاعدة بيانات Supabase RLS.'
        : 'المرحلة الثانية (وضع الضيف): يمكنك تسجيل الدخول أو إنشاء حساب موثق لحفظ ملفك الشخصي في Supabase.',
      noticeEn: this.authenticated
        ? 'Phase 2 (Authenticated): Session is protected via Express HttpOnly Cookie and Supabase RLS.'
        : 'Phase 2 (Guest): Sign in or register an account to persist your profile in Supabase.',
    };
  }
}
