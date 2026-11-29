export interface ExternalIntegrationDescriptor {
  readonly id: string;
  readonly name: string;
  readonly phase: 'phase-1-active' | 'phase-2-planned' | 'phase-4-planned';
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
    name: 'Supabase Auth & PostgreSQL',
    phase: 'phase-2-planned',
    purposeAr: 'إدارة الجلسات الفعلية وقواعد البيانات العلائقية وسياسات RLS.',
    requiresServerProxy: false,
  },
  {
    id: 'github-project-sync',
    name: 'GitHub Repository Metadata',
    phase: 'phase-4-planned',
    purposeAr: 'جلب بيانات المستودعات المفتوحة عبر خادم Express BFF دون كشف مفاتيح.',
    requiresServerProxy: true,
  },
];
