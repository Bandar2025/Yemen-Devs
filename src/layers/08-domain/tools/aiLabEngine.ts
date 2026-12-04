import type { ToolExecutionResult } from './types';

export type AiLabMode = 'explain' | 'review' | 'tests' | 'prompt';

export const SAMPLE_AI_STUDIO_CODE = `export async function fetchProjectTasks(projectId: string) {
  const res = await fetch('/api/projects/' + projectId + '/tasks');
  const data = await res.json();
  return data.items;
}`;

export function runLocalAiCodeAnalysis(
  input: string,
  mode: AiLabMode,
): ToolExecutionResult<{
  readonly summaryAr: string;
  readonly summaryEn: string;
  readonly bulletsAr: readonly string[];
  readonly bulletsEn: readonly string[];
  readonly serverPrompt: string;
}> {
  const trimmed = input.trim();
  if (!trimmed) {
    return {
      ok: false,
      errorAr: 'أدخل الشيفرة أو الفكرة الهندسية أولاً لتشغيل التحليل الفوري.',
      errorEn: 'Enter code or an architectural prompt first.',
    };
  }

  const lineCount = trimmed.split('\n').length;
  const hasAsync = /\basync\b|\bawait\b|\bfetch\b/.test(trimmed);
  const hasTryCatch = /\btry\s*\{|\bcatch\s*\(/.test(trimmed);
  const hasAny = /:\s*any\b/.test(trimmed);

  if (mode === 'explain') {
    return {
      ok: true,
      data: {
        summaryAr: `تحليل محلي فوري (${lineCount} أسطر): الشيفرة تنفّذ دالة ${hasAsync ? 'غير متزامنة تتعامل مع طلب شبكة' : 'معالجة منطقية مباشرة'}.`,
        summaryEn: `Instant local analysis (${lineCount} lines): ${hasAsync ? 'Asynchronous network handler' : 'Synchronous logic block'}.`,
        bulletsAr: [
          hasAsync ? 'تستخدم الدالة await بانتظار استجابة الشبكة قبل متابعة التنفيذ.' : 'التنفيذ متسلسل دون عمليات غير متزامنة ظاهرة.',
          hasTryCatch ? 'تحتوي على كتلة try/catch لمعالجة الأخطاء.' : 'يُنصح بإضافة التحقق من res.ok و try/catch لحماية المستخدم عند انقطاع الشبكة.',
          'لتقليل الأخطاء: حدّد نوع البيانات الراجعة بواجهة TypeScript واضحة.',
        ],
        bulletsEn: [
          hasAsync ? 'Uses async/await for asynchronous I/O.' : 'Runs synchronously with no async calls detected.',
          hasTryCatch ? 'Includes try/catch exception handling.' : 'Consider checking response.ok and wrapping network I/O in try/catch.',
          'Define explicit return types for predictable caller contracts.',
        ],
        serverPrompt: `اشرح هذا الكود باختصار ووضوح للمطور مع توضيح نقاط التحسين:\n\n${trimmed}`,
      },
    };
  }

  if (mode === 'review') {
    const warningsAr: string[] = [];
    const warningsEn: string[] = [];
    if (hasAsync && !hasTryCatch) {
      warningsAr.push('تنبيه موثوقية: لا يوجد التحقق من فشل الاتصال أو حالة HTTP غير 200.');
      warningsEn.push('Reliability warning: Missing HTTP status check & error handling.');
    }
    if (hasAny) {
      warningsAr.push('تنبيه جودة الأنواع: تجنب استخدام النوع العام any واستبدله بنوع صريح.');
      warningsEn.push('Type safety warning: Replace explicit `any` with strict interfaces.');
    }
    if (/innerHTML|dangerouslySetInnerHTML/.test(trimmed)) {
      warningsAr.push('تنبيه أمني: حقن HTML المباشر قد يعرض التطبيق لثغرات XSS.');
      warningsEn.push('Security warning: Raw HTML injection risks XSS exposure.');
    }
    if (warningsAr.length === 0) {
      warningsAr.push('بنية الكود مرتبة وخالية من الأنماط الخطرة الواضحة.');
      warningsEn.push('Code looks clean with no obvious structural anti-patterns detected.');
    }

    return {
      ok: true,
      data: {
        summaryAr: `نتائج المراجعة الهندسية الفورية (${warningsAr.length} ملاحظات)`,
        summaryEn: `Instant Engineering Review (${warningsEn.length} notes)`,
        bulletsAr: warningsAr,
        bulletsEn: warningsEn,
        serverPrompt: `قم بمراجعة هندسية وأمنية لهذا الكود مع اقتراح نسخة محسنة:\n\n${trimmed}`,
      },
    };
  }

  if (mode === 'tests') {
    const fnNameMatch = trimmed.match(/function\s+(\w+)/);
    const fnName = fnNameMatch?.[1] ?? 'targetFunction';
    return {
      ok: true,
      data: {
        summaryAr: `خطة اختبارات مقترحة للدالة ${fnName}`,
        summaryEn: `Suggested unit test cases for ${fnName}`,
        bulletsAr: [
          `1. اختبار الحالة الطبيعية: تمرير مدخل صحيح والتحقق من النتيجة المتوقعة لـ ${fnName}.`,
          `2. اختبار الحالات الحدية: تمرير قيمة فارغة أو معرف غير موجود والتأكد من عدم الانهيار.`,
          hasAsync
            ? '3. اختبار فشل الشبكة: محاكاة استجابة 500 أو مهلة منتهية والتحقق من رسالة الخطأ.'
            : '3. اختبار ثبات المخرجات مع مدخلات متنوعة.',
        ],
        bulletsEn: [
          `1. Happy path: pass valid input to ${fnName} and assert structured output.`,
          `2. Boundary check: pass empty or invalid IDs and verify graceful error handling.`,
          hasAsync
            ? '3. Network failure path: mock HTTP 500/timeout and verify error state.'
            : '3. Edge-case immutability check across varied inputs.',
        ],
        serverPrompt: `اكتب اختبارات وحدة دقيقة باستخدام Node test أو Vitest لهذا الكود:\n\n${trimmed}`,
      },
    };
  }

  return {
    ok: true,
    data: {
      summaryAr: 'تمت صياغة قالب أمر هندسي احترافي جاهز للاستخدام',
      summaryEn: 'Structured engineering prompt blueprint generated',
      bulletsAr: [
        `الدور: مهندس نظم أول متخصص في الموثوقية والأمان.`,
        `المهمة المطلوبة: ${trimmed}`,
        `الشروط: التزم بالكتابة الواضحة، معالجة الأخطاء، وعدم استخدام حلول مؤقتة.`,
      ],
      bulletsEn: [
        `Role: Senior Systems Architect focused on security and maintainability.`,
        `Task: ${trimmed}`,
        `Constraints: Provide production-ready steps, edge-case handling, and verification checks.`,
      ],
      serverPrompt: `الدور: أنت مهندس برمجيات خبير.\nالمطلوب: ${trimmed}\nقدّم خطة عملية واضحة مع أمثلة قابلة للتطبيق مباشرة.`,
    },
  };
}
