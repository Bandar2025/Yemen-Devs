export const SAMPLE_MARKDOWN_INPUT = `# دليل بناء واجهات واضحة للمطورين

أهلاً بك في **مختبر المطور**! يتيح لك هذا المحرر تجربة تنسيق النصوص بشكل فوري وآمن.

## أهم المزايا المتوفرة
- دعم كامل للنصوص **العربية** و**الإنجليزية**
- إبراز الكلمات المهمة مثل \`Yemen Devs\` أو *التجربة التفاعلية*
- تحويل الروابط الموثوقة مثل [بوابة المطورين](https://yemendevs.org)

> نصيحة: اكتب أفكارك وملاحظاتك التقنية بوضوح لتسهيل مشاركتها مع فريقك.

\`\`\`ts
const welcome = "Hello Yemen Devs";
console.log(welcome);
\`\`\``;

export type MarkdownInlineSpan =
  | { readonly type: 'text'; readonly content: string }
  | { readonly type: 'bold'; readonly content: string }
  | { readonly type: 'italic'; readonly content: string }
  | { readonly type: 'code'; readonly content: string }
  | { readonly type: 'link'; readonly label: string; readonly href: string };

export type MarkdownBlock =
  | { readonly type: 'heading'; readonly level: 1 | 2 | 3; readonly spans: readonly MarkdownInlineSpan[] }
  | { readonly type: 'paragraph'; readonly spans: readonly MarkdownInlineSpan[] }
  | { readonly type: 'blockquote'; readonly spans: readonly MarkdownInlineSpan[] }
  | { readonly type: 'list-item'; readonly ordered: boolean; readonly index: number; readonly spans: readonly MarkdownInlineSpan[] }
  | { readonly type: 'code-block'; readonly language: string; readonly code: string }
  | { readonly type: 'divider' };

function isSafeLinkHref(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  return trimmed.startsWith('https://') || trimmed.startsWith('http://');
}

export function parseMarkdownInline(text: string): readonly MarkdownInlineSpan[] {
  const spans: MarkdownInlineSpan[] = [];
  const tokenRegex = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  let lastIndex = 0;

  for (const match of text.matchAll(tokenRegex)) {
    const matchIndex = match.index ?? 0;
    if (matchIndex > lastIndex) {
      spans.push({ type: 'text', content: text.slice(lastIndex, matchIndex) });
    }

    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**') && token.length > 4) {
      spans.push({ type: 'bold', content: token.slice(2, -2) });
    } else if (token.startsWith('*') && token.endsWith('*') && token.length > 2) {
      spans.push({ type: 'italic', content: token.slice(1, -1) });
    } else if (token.startsWith('`') && token.endsWith('`') && token.length > 2) {
      spans.push({ type: 'code', content: token.slice(1, -1) });
    } else if (token.startsWith('[')) {
      const splitIdx = token.indexOf('](');
      if (splitIdx > 1) {
        const label = token.slice(1, splitIdx);
        const href = token.slice(splitIdx + 2, -1);
        if (isSafeLinkHref(href)) {
          spans.push({ type: 'link', label, href });
        } else {
          spans.push({ type: 'text', content: label });
        }
      } else {
        spans.push({ type: 'text', content: token });
      }
    } else {
      spans.push({ type: 'text', content: token });
    }

    lastIndex = matchIndex + token.length;
  }

  if (lastIndex < text.length) {
    spans.push({ type: 'text', content: text.slice(lastIndex) });
  }

  return spans;
}

export function parseMarkdownBlocks(raw: string): readonly MarkdownBlock[] {
  const lines = raw.replace(/\r\n/g, '\n').split('\n');
  const blocks: MarkdownBlock[] = [];
  let inCodeFence = false;
  let codeLanguage = '';
  let codeLines: string[] = [];
  let orderedCounter = 0;

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();

    if (trimmed.startsWith('```')) {
      if (!inCodeFence) {
        inCodeFence = true;
        codeLanguage = trimmed.slice(3).trim();
        codeLines = [];
      } else {
        blocks.push({
          type: 'code-block',
          language: codeLanguage,
          code: codeLines.join('\n'),
        });
        inCodeFence = false;
        codeLanguage = '';
        codeLines = [];
      }
      orderedCounter = 0;
      continue;
    }

    if (inCodeFence) {
      codeLines.push(rawLine);
      continue;
    }

    if (!trimmed) {
      orderedCounter = 0;
      continue;
    }

    if (trimmed === '---' || trimmed === '***') {
      orderedCounter = 0;
      blocks.push({ type: 'divider' });
      continue;
    }

    if (trimmed.startsWith('### ')) {
      orderedCounter = 0;
      blocks.push({ type: 'heading', level: 3, spans: parseMarkdownInline(trimmed.slice(4)) });
      continue;
    }

    if (trimmed.startsWith('## ')) {
      orderedCounter = 0;
      blocks.push({ type: 'heading', level: 2, spans: parseMarkdownInline(trimmed.slice(3)) });
      continue;
    }

    if (trimmed.startsWith('# ')) {
      orderedCounter = 0;
      blocks.push({ type: 'heading', level: 1, spans: parseMarkdownInline(trimmed.slice(2)) });
      continue;
    }

    if (trimmed.startsWith('> ')) {
      orderedCounter = 0;
      blocks.push({ type: 'blockquote', spans: parseMarkdownInline(trimmed.slice(2)) });
      continue;
    }

    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      orderedCounter = 0;
      blocks.push({
        type: 'list-item',
        ordered: false,
        index: 0,
        spans: parseMarkdownInline(trimmed.slice(2)),
      });
      continue;
    }

    const orderedMatch = trimmed.match(/^(\d+)\.\s+(.+)$/);
    if (orderedMatch) {
      orderedCounter += 1;
      blocks.push({
        type: 'list-item',
        ordered: true,
        index: orderedCounter,
        spans: parseMarkdownInline(orderedMatch[2]),
      });
      continue;
    }

    orderedCounter = 0;
    blocks.push({ type: 'paragraph', spans: parseMarkdownInline(rawLine) });
  }

  if (inCodeFence && codeLines.length > 0) {
    blocks.push({
      type: 'code-block',
      language: codeLanguage,
      code: codeLines.join('\n'),
    });
  }

  return blocks;
}

/**
 * Removes fenced code blocks, HTML code/pre tags, inline backtick formatting,
 * and inline #hashtag tokens so display cards show clean, human-readable prose.
 */
export function stripCodeFromMarkdown(raw: string): string {
  if (!raw) return '';
  const normalized = raw.replace(/\r\n/g, '\n');
  const withoutBacktickFences = normalized.replace(/```[\s\S]*?(?:```|$)/g, '\n');
  const withoutTildeFences = withoutBacktickFences.replace(/~~~[\s\S]*?(?:~~~|$)/g, '\n');
  const withoutHtmlCode = withoutTildeFences
    .replace(/<pre\b[^>]*>[\s\S]*?<\/pre>/gi, '\n')
    .replace(/<code\b[^>]*>([\s\S]*?)<\/code>/gi, '$1');
  const withoutInlineCode = withoutHtmlCode.replace(/`([^`\n]+)`/g, '$1');
  const withoutHashTags = withoutInlineCode.replace(
    /(^|[\s(])#[A-Za-z0-9_\-\u0600-\u06FF]+(?=$|[\s.,،؛:!?)\]}])/g,
    '$1',
  );
  return withoutHashTags
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function extractCleanSummary(raw: string, maxLength = 220): string {
  const cleaned = stripCodeFromMarkdown(raw).replace(/\s+/g, ' ').trim();
  if (!cleaned || cleaned.length <= maxLength) return cleaned;
  return `${cleaned.slice(0, maxLength).trimEnd()}…`;
}

