export interface AccessBoundaryState {
  readonly mode: 'phase-1-demo-preview';
  readonly isAuthenticated: false;
  readonly canPersistToServer: false;
  readonly previewProfileId: string;
  readonly noticeAr: string;
  readonly noticeEn: string;
}

export function getPhaseOneAccessBoundary(previewProfileId: string): AccessBoundaryState {
  return {
    mode: 'phase-1-demo-preview',
    isAuthenticated: false,
    canPersistToServer: false,
    previewProfileId,
    noticeAr:
      'المرحلة الأولى (معاينة واجهة تجريبية): لا توجد مصادقة أو اتصال بقاعدة بيانات بعد؛ أي تفاعل أو منشور يتم محليًا داخل جلستك فقط.',
    noticeEn:
      'Phase 1 (UI Demo Preview): Authentication and database persistence are not active yet; interactions stay local to your browser session.',
  };
}
