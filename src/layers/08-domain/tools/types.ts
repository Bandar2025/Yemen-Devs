export type LabToolId =
  | 'json-formatter'
  | 'base64-codec'
  | 'url-codec'
  | 'hash-generator'
  | 'uuid-generator'
  | 'markdown-preview'
  | 'color-converter'
  | 'timestamp-converter'
  | 'regex-tester'
  | 'text-case-converter';

export type LabToolCategory = 'data' | 'security' | 'web' | 'text';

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
  | 'case-sensitive';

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
