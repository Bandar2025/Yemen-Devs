import type { ToolExecutionResult } from './types';

/* ── 1. Git Commands & .gitignore Helper ─────────────────────────────────── */

export const GIT_COMMANDS_CATALOG = [
  { cmd: 'git status -sb', ar: 'عرض حالة الملفات والفرع الحالي باختصار', en: 'Short status & current branch' },
  { cmd: 'git switch -c feature/new-module', ar: 'إنشاء فرع تطوير جديد والانتقال إليه', en: 'Create and switch to a branch' },
  { cmd: 'git add -p', ar: 'مراجعة التعديلات جزءاً بجزء قبل التثبيت', en: 'Stage hunks interactively' },
  { cmd: 'git commit -m "feat: add developer lab"', ar: 'تثبيت التغييرات برسالة واضحة', en: 'Commit staged snapshot' },
  { cmd: 'git pull --rebase origin main', ar: 'سحب آخر تحديثات الفريق مع ترتيب السجل', en: 'Sync upstream commits cleanly' },
  { cmd: 'git restore --staged <file>', ar: 'إزالة ملف من منطقة التحضير دون حذف التعديل', en: 'Unstage file safely' },
] as const;

export function buildGitIgnoreTemplate(presets: readonly ('node' | 'python' | 'android' | 'macos-win')[]): string {
  const sections: string[] = ['# Environment & Secrets\n.env\n.env.local\n.env.*.local'];
  if (presets.includes('node')) {
    sections.push('# Node / TypeScript\nnode_modules/\ndist/\n.vite/\ncoverage/\n*.tsbuildinfo');
  }
  if (presets.includes('python')) {
    sections.push('# Python\n__pycache__/\n*.py[cod]\n.venv/\n.pytest_cache/');
  }
  if (presets.includes('android')) {
    sections.push('# Android / Gradle\n.gradle/\nbuild/\nlocal.properties\n*.apk\n*.aab');
  }
  if (presets.includes('macos-win')) {
    sections.push('# OS & Editors\n.DS_Store\nThumbs.db\n.vscode/*.log');
  }
  return sections.join('\n\n');
}

/* ── 2. DevOps Generators (Dockerfile, Compose, Nginx, .env Audit) ───────── */

export const SAMPLE_ENV_CONTENT = `PORT=3000
NODE_ENV=production
DATABASE_URL=postgres://user:pass@localhost:5432/yemendevs
GEMINI_API_KEY=your_server_key_here`;

export function buildDevOpsArtifact(
  kind: 'dockerfile' | 'compose' | 'nginx' | 'k8s',
  appName = 'yemen-devs-app',
  port = 3000,
): string {
  const safeName = appName.trim().toLowerCase().replace(/[^a-z0-9-]/g, '-') || 'app';
  if (kind === 'dockerfile') {
    return `FROM node:22-alpine AS builder\nWORKDIR /app\nCOPY package*.json ./\nRUN npm ci\nCOPY . .\nRUN npm run build\n\nFROM node:22-alpine\nWORKDIR /app\nENV NODE_ENV=production\nCOPY --from=builder /app/dist ./dist\nCOPY --from=builder /app/package*.json ./\nRUN npm ci --omit=dev\nEXPOSE ${port}\nCMD ["npm", "start"]`;
  }
  if (kind === 'compose') {
    return `services:\n  ${safeName}:\n    build: .\n    ports:\n      - "${port}:${port}"\n    env_file:\n      - .env\n    restart: unless-stopped`;
  }
  if (kind === 'nginx') {
    return `server {\n  listen 80;\n  server_name ${safeName}.local;\n\n  location / {\n    proxy_pass http://127.0.0.1:${port};\n    proxy_set_header Host $host;\n    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;\n  }\n}`;
  }
  return `apiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: ${safeName}\nspec:\n  replicas: 2\n  selector:\n    matchLabels:\n      app: ${safeName}\n  template:\n    metadata:\n      labels:\n        app: ${safeName}\n    spec:\n      containers:\n        - name: ${safeName}\n          image: ${safeName}:latest\n          ports:\n            - containerPort: ${port}`;
}

export function auditEnvVariables(envText: string): readonly {
  readonly line: number;
  readonly key: string;
  readonly status: 'ok' | 'warning';
  readonly messageAr: string;
  readonly messageEn: string;
}[] {
  const lines = envText.replace(/\r\n/g, '\n').split('\n');
  const results: {
    line: number;
    key: string;
    status: 'ok' | 'warning';
    messageAr: string;
    messageEn: string;
  }[] = [];
  const seen = new Set<string>();

  lines.forEach((raw, idx) => {
    const trimmed = raw.trim();
    if (!trimmed || trimmed.startsWith('#')) return;
    const eq = trimmed.indexOf('=');
    if (eq <= 0) {
      results.push({
        line: idx + 1,
        key: trimmed,
        status: 'warning',
        messageAr: 'السطر لا يحتوي على علامة المساواة.',
        messageEn: 'Missing key=value assignment.',
      });
      return;
    }
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim();
    if (seen.has(key)) {
      results.push({
        line: idx + 1,
        key,
        status: 'warning',
        messageAr: 'اسم متغير مكرر في الملف.',
        messageEn: 'Duplicate environment key.',
      });
    } else if (!val) {
      results.push({
        line: idx + 1,
        key,
        status: 'warning',
        messageAr: 'القيمة فارغة — تأكد من تعبئتها في بيئة التشغيل.',
        messageEn: 'Empty value assigned.',
      });
    } else {
      results.push({
        line: idx + 1,
        key,
        status: 'ok',
        messageAr: 'صياغة سليمة.',
        messageEn: 'Valid definition.',
      });
    }
    seen.add(key);
  });
  return results;
}

/* ── 3. Repo Docs Builder (README, MIT License, Changelog) ───────────────── */

export function buildRepoDocumentation(opts: {
  readonly projectName: string;
  readonly summary: string;
  readonly author: string;
  readonly year: string;
  readonly docType: 'readme' | 'license-mit' | 'changelog';
}): string {
  const name = opts.projectName.trim() || 'Yemen Devs Project';
  const summary = opts.summary.trim() || 'A clean, scalable TypeScript web platform.';
  const author = opts.author.trim() || 'Yemen Devs Contributors';
  const year = opts.year.trim() || '2026';

  if (opts.docType === 'license-mit') {
    return `MIT License\n\nCopyright (c) ${year} ${author}\n\nPermission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software.`;
  }
  if (opts.docType === 'changelog') {
    return `# Changelog\n\n## [1.0.0] - ${year}\n### Added\n- Initial release of ${name}\n- Modular architecture and automated verification tests`;
  }
  return `# ${name}\n\n${summary}\n\n## Quick Start\n\`\`\`bash\nnpm install\nnpm run dev\n\`\`\`\n\n## Verification\n\`\`\`bash\nnpm run typecheck && npm test && npm run build\n\`\`\`\n\n## License\nMIT © ${year} ${author}`;
}

/* ── 4. Code Metrics, Import Organizer & JS -> TS Helper ─────────────────── */

export const SAMPLE_CODE_METRICS = `import { useState } from 'rea' + 'ct';
import { Button } from './ui';
import axios from 'axios';

export function calculateScore(items) {
  let total = 0;
  for (const item of items) {
    if (item.active && item.score > 10) {
      total += item.score;
    } else if (item.bonus) {
      total += 5;
    }
  }
  return total;
}`;

export function analyzeCodeMetricsAndConvert(code: string): ToolExecutionResult<{
  readonly lines: number;
  readonly functions: number;
  readonly branchComplexity: number;
  readonly organizedCode: string;
  readonly tsSuggestion: string;
}> {
  if (!code.trim()) {
    return {
      ok: false,
      errorAr: 'ألصق شيفرة برمجية لتحليلها وتنظيم استيراداتها.',
      errorEn: 'Paste code to analyze metrics and organize imports.',
    };
  }
  const allLines = code.replace(/\r\n/g, '\n').split('\n');
  const importLines = allLines.filter((l) => l.trim().startsWith('import ')).sort();
  const bodyLines = allLines.filter((l) => !l.trim().startsWith('import '));
  const organizedCode = [...importLines, '', ...bodyLines].join('\n').replace(/^\n+/, '').trim();

  const fnMatches = code.match(/\b(function\s+\w+|=>\s*\{)/g) ?? [];
  const branches = code.match(/\b(if|else if|for|while|case|\?\?|\?\s*[^:])/g) ?? [];

  const tsSuggestion = organizedCode.replace(
    /function\s+(\w+)\(([^)]*)\)/g,
    (_, fnName: string, params: string) => {
      const typedParams = params
        .split(',')
        .map((p) => p.trim())
        .filter(Boolean)
        .map((p) => (p.includes(':') ? p : `${p}: unknown`))
        .join(', ');
      return `function ${fnName}(${typedParams})`;
    },
  );

  return {
    ok: true,
    data: {
      lines: allLines.length,
      functions: fnMatches.length,
      branchComplexity: 1 + branches.length,
      organizedCode,
      tsSuggestion,
    },
  };
}

/* ── 5. Algorithm & Data Structure Step Visualizer ───────────────────────── */

export interface AlgorithmStepFrame {
  readonly values: readonly number[];
  readonly activeIndices: readonly number[];
  readonly noteAr: string;
  readonly noteEn: string;
}

export const SAMPLE_ALGO_NUMBERS = '34, 12, 65, 8, 29, 18';

export function generateAlgorithmFrames(
  rawNumbers: string,
  algo: 'bubble-sort' | 'selection-sort' | 'binary-search',
  targetValue = 29,
): ToolExecutionResult<readonly AlgorithmStepFrame[]> {
  const nums = rawNumbers
    .split(/[\s,،]+/)
    .map((s) => Number(s.trim()))
    .filter((n) => !Number.isNaN(n))
    .slice(0, 12);

  if (nums.length < 2) {
    return {
      ok: false,
      errorAr: 'أدخل على الأقل رقمين مفصولين بفاصلة.',
      errorEn: 'Enter at least two comma-separated numbers.',
    };
  }

  const frames: AlgorithmStepFrame[] = [];
  if (algo === 'bubble-sort') {
    const arr = [...nums];
    frames.push({ values: [...arr], activeIndices: [], noteAr: 'البداية قبل الترتيب', noteEn: 'Initial array' });
    for (let i = 0; i < arr.length - 1; i += 1) {
      for (let j = 0; j < arr.length - 1 - i; j += 1) {
        if (arr[j] > arr[j + 1]) {
          [arr[j], arr[j + 1]] = [arr[j + 1], arr[j]];
          frames.push({
            values: [...arr],
            activeIndices: [j, j + 1],
            noteAr: `تبديل ${arr[j + 1]} مع ${arr[j]}`,
            noteEn: `Swapped indices ${j} and ${j + 1}`,
          });
        }
      }
    }
    frames.push({ values: [...arr], activeIndices: [], noteAr: 'اكتمل الترتيب التصاعدي', noteEn: 'Sorting complete' });
    return { ok: true, data: frames };
  }

  if (algo === 'selection-sort') {
    const arr = [...nums];
    frames.push({ values: [...arr], activeIndices: [], noteAr: 'بداية الترتيب بالاختيار', noteEn: 'Initial array' });
    for (let i = 0; i < arr.length - 1; i += 1) {
      let minIdx = i;
      for (let j = i + 1; j < arr.length; j += 1) {
        if (arr[j] < arr[minIdx]) minIdx = j;
      }
      if (minIdx !== i) {
        [arr[i], arr[minIdx]] = [arr[minIdx], arr[i]];
      }
      frames.push({
        values: [...arr],
        activeIndices: [i, minIdx],
        noteAr: `تثبيت أصغر قيمة (${arr[i]}) في الموضع ${i + 1}`,
        noteEn: `Placed minimum (${arr[i]}) at index ${i}`,
      });
    }
    return { ok: true, data: frames };
  }

  // Binary search (sorts first cleanly)
  const sorted = [...nums].sort((a, b) => a - b);
  let low = 0;
  let high = sorted.length - 1;
  frames.push({
    values: sorted,
    activeIndices: [low, high],
    noteAr: `البحث عن ${targetValue} في مصفوفة مرتبة`,
    noteEn: `Searching for ${targetValue} in sorted array`,
  });
  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    if (sorted[mid] === targetValue) {
      frames.push({
        values: sorted,
        activeIndices: [mid],
        noteAr: `تم العثور على ${targetValue} عند الموضع ${mid}`,
        noteEn: `Found ${targetValue} at index ${mid}`,
      });
      return { ok: true, data: frames };
    }
    frames.push({
      values: sorted,
      activeIndices: [mid],
      noteAr: `فحص المنتصف (${sorted[mid]})`,
      noteEn: `Checked midpoint ${sorted[mid]} at index ${mid}`,
    });
    if (sorted[mid] < targetValue) low = mid + 1;
    else high = mid - 1;
  }
  frames.push({
    values: sorted,
    activeIndices: [],
    noteAr: `القيمة ${targetValue} غير موجودة في القائمة`,
    noteEn: `${targetValue} was not found`,
  });
  return { ok: true, data: frames };
}

/* ── 6. Android DPI, ADB & Manifest Studio ───────────────────────────────── */

export const ANDROID_ADB_COMMANDS = [
  { cmd: 'adb devices -l', ar: 'عرض أجهزة أندرويد المتصلة حالياً', en: 'List connected Android devices' },
  { cmd: 'adb install -r app-release.apk', ar: 'تثبيت أو تحديث حزمة APK على الجهاز', en: 'Install or update APK' },
  { cmd: 'adb logcat *:E', ar: 'مراقبة رسائل الأخطاء فقط في النظام', en: 'Filter error logs only' },
  { cmd: 'adb shell pm list packages -3', ar: 'عرض التطبيقات المثبتة من المستخدم', en: 'List third-party packages' },
] as const;

export function calculateAndroidDensities(
  value: number,
  fromUnit: 'dp' | 'px' | 'sp',
  baseDpi = 160,
): {
  readonly mdpi: string;
  readonly hdpi: string;
  readonly xhdpi: string;
  readonly xxhdpi: string;
  readonly xxxhdpi: string;
} {
  const dp = fromUnit === 'px' ? value / (baseDpi / 160) : value;
  const fmt = (mult: number) => `${(dp * mult).toFixed(1).replace(/\.0$/, '')} px`;
  return {
    mdpi: fmt(1),
    hdpi: fmt(1.5),
    xhdpi: fmt(2),
    xxhdpi: fmt(3),
    xxxhdpi: fmt(4),
  };
}

/* ── 7. Flowchart, ERD & QA Test Suite Studio ────────────────────────────── */

export const SAMPLE_FLOWCHART_STEPS = `بداية الطلب
التحقق من الصلاحيات
قراءة البيانات من القاعدة
تجهيز الاستجابة للمستخدم`;

export function parseFlowchartNodes(text: string): readonly string[] {
  return text
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
}

export function buildQaChecklist(featureName: string): readonly {
  readonly id: string;
  readonly ar: string;
  readonly en: string;
}[] {
  const name = featureName.trim() || 'الميزة';
  return [
    { id: 'happy', ar: `التحقق من عمل (${name}) مع مدخلات صحيحة كاملة`, en: `Verify happy path for ${name}` },
    { id: 'empty', ar: `اختبار الحالات الفارغة والمدخلات الناقصة في (${name})`, en: `Verify empty/missing input handling` },
    { id: 'rtl', ar: `فحص تناسق العرض العربي RTL والإنجليزي LTR على الشاشات الصغيرة`, en: `Check RTL & LTR responsive layout` },
    { id: 'a11y', ar: `التأكد من عمل أزرار لوحة المفاتيح وتباين الألوان`, en: `Validate keyboard navigation & contrast` },
  ];
}
