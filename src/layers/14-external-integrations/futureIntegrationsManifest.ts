export interface ExternalIntegrationDescriptor {
  readonly id: string;
  readonly name: string;
  readonly phase: 'phase-1-active' | 'phase-2-active' | 'phase-4-planned';
  readonly purposeAr: string;
  readonly requiresServerProxy: boolean;
}

export const EXTERNAL_INTEGRATIONS_MANIFEST: readonly ExternalIntegrationDescriptor[] = [
  {
    id: 'google-fonts-typography',
    name: 'IBM Plex Sans Arabic & Inter Typography',
    phase: 'phase-1-active',
    purposeAr: 'تحميل خطوط الواجهة العربية والإنجليزية والخط الأحادي للأرقام الجدولية.',
    requiresServerProxy: false,
  },
  {
    id: 'supabase-auth-postgres',
    name: 'Supabase Auth & PostgreSQL (RLS)',
    phase: 'phase-2-active',
    purposeAr: 'إدارة المصادقة وجدولي profiles وaudit_log عبر Express BFF مع HttpOnly Cookies وسياسات RLS.',
    requiresServerProxy: true,
  },
  {
    id: 'google-oauth-provider',
    name: 'Google OAuth 2.0 via Supabase Auth',
    phase: 'phase-2-active',
    purposeAr: 'تسجيل الدخول عبر حساب Google من خلال بوابة Express الآمنة دون كشف الرموز للعميل.',
    requiresServerProxy: true,
  },
  {
    id: 'supabase-storage-avatars',
    name: 'Supabase Storage (Private Bucket: avatars)',
    phase: 'phase-2-active',
    purposeAr: 'تخزين الصور الرمزية في دلو خاص بعد إعادة الترميز إلى 512x512 WebP وتقديمها عبر Signed URLs.',
    requiresServerProxy: true,
  },
  {
    id: 'github-project-sync',
    name: 'GitHub Repository Metadata',
    phase: 'phase-4-planned',
    purposeAr: 'جلب بيانات المستودعات المفتوحة عبر خادم Express BFF دون كشف مفاتيح.',
    requiresServerProxy: true,
  },
];
