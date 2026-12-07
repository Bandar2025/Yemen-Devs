import React from 'react';
import { Sparkles } from 'lucide-react';
import { PageHeader } from '../../../03-design-system';
import { useCommunityState } from '../../../04-ui-state';
import { AiMentorView } from '../lab/AiMentorView';

export const AiMentorPage: React.FC = () => {
  const { isRtl } = useCommunityState();

  return (
    <div className="space-y-6">
      <PageHeader
        icon={<Sparkles className="w-5 h-5" aria-hidden="true" />}
        title={isRtl ? 'المرشد المعماري الذكي' : 'AI Technical Architecture Mentor'}
        description={
          isRtl
            ? 'مساعد هندسي متصل بنموذج Gemini عبر الخادم لمراجعة المعمارية وأمان PostgreSQL RLS وتطبيقات الويب المرنة.'
            : 'Server-backed Gemini mentor for software architecture reviews, PostgreSQL RLS, and offline-first engineering.'
        }
      />
      <AiMentorView />
    </div>
  );
};
