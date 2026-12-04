export type LabToolId =
  // 1. Data & Formats (18 tools = 5 C1 + 13 C2)
  | 'json-formatter'
  | 'base64-codec'
  | 'markdown-preview'
  | 'text-case-converter'
  | 'regex-tester'
  | 'json-schema-tree'
  | 'json-yaml-xml'
  | 'json-to-ts'
  | 'csv-to-json'
  | 'json-to-csv'
  | 'xml-formatter'
  | 'data-generators'
  | 'sql-formatter'
  | 'sql-playground'
  | 'text-diff'
  | 'word-counter'
  | 'duplicate-lines'
  | 'academic-citations'
  // 2. Security & Auth (6 tools = 2 C1 + 4 C2)
  | 'hash-generator'
  | 'uuid-generator'
  | 'jwt-decoder'
  | 'password-generator'
  | 'aes-crypto-vault'
  | 'security-policy-sri'
  // 3. Web & Design (18 tools = 2 C1 + 16 C2)
  | 'url-codec'
  | 'color-converter'
  | 'html-entities'
  | 'html-formatter'
  | 'css-formatter'
  | 'js-formatter'
  | 'web-playground'
  | 'css-gradient'
  | 'css-shadow'
  | 'css-units'
  | 'css-ui-effects'
  | 'css-layout-studio'
  | 'svg-viewer'
  | 'image-compressor'
  | 'qr-generator'
  | 'image-base64-palette'
  | 'seo-meta-studio'
  | 'pixel-art-studio'
  // 4. Network & Time (8 tools = 1 C1 + 7 C2)
  | 'timestamp-converter'
  | 'http-tester'
  | 'dns-lookup'
  | 'url-parser'
  | 'curl-openapi-studio'
  | 'network-subnet-calc'
  | 'ssl-security-headers'
  | 'cron-helper'
  // 5. DevOps & System (7 tools = 0 C1 + 7 C2)
  | 'git-helper'
  | 'devops-generators'
  | 'repo-docs-builder'
  | 'code-metrics-ast'
  | 'algorithm-visualizer'
  | 'android-apk-studio'
  | 'diagram-qa-studio'
  // 6. AI Lab (1 comprehensive 4-mode studio = 1 C2)
  | 'ai-code-studio';

export type LabToolCategory =
  | 'data'
  | 'security'
  | 'web'
  | 'network'
  | 'devops'
  | 'ai';

export type LabToolIconName =
  | 'braces'
  | 'binary'
  | 'link'
  | 'shield-check'
  | 'fingerprint'
  | 'file-text'
  | 'palette'
  | 'clock'
  | 'search-code'
  | 'case-sensitive'
  | 'git-fork'
  | 'file-code'
  | 'file-spreadsheet'
  | 'table-2'
  | 'database'
  | 'diff'
  | 'align-left'
  | 'list-filter'
  | 'graduation-cap'
  | 'key-round'
  | 'lock'
  | 'shield'
  | 'code-2'
  | 'paintbrush'
  | 'terminal-square'
  | 'play'
  | 'blend'
  | 'layers'
  | 'ruler'
  | 'sparkles'
  | 'layout-grid'
  | 'image'
  | 'qr-code'
  | 'search'
  | 'globe'
  | 'network'
  | 'wifi'
  | 'file-badge'
  | 'calendar-clock'
  | 'git-branch'
  | 'container'
  | 'book-open'
  | 'gauge'
  | 'cpu'
  | 'smartphone'
  | 'workflow'
  | 'grid-3x3'
  | 'bot';

export interface LabToolDefinition {
  readonly id: LabToolId;
  readonly category: LabToolCategory;
  readonly categoryAr: string;
  readonly categoryEn: string;
  readonly icon: LabToolIconName;
  readonly nameAr: string;
  readonly nameEn: string;
  readonly descriptionAr: string;
  readonly descriptionEn: string;
  readonly usageGuideAr: string;
  readonly usageGuideEn: string;
  readonly tooltipAr: string;
  readonly tooltipEn: string;
}

export type ToolExecutionResult<T> =
  | {
      readonly ok: true;
      readonly data: T;
      readonly errorAr?: undefined;
      readonly errorEn?: undefined;
    }
  | {
      readonly ok: false;
      readonly data?: undefined;
      readonly errorAr: string;
      readonly errorEn: string;
    };
