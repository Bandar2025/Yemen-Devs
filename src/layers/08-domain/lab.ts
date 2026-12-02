export type InteractiveToolId =
  | 'json-formatter'
  | 'base64-codec'
  | 'url-codec'
  | 'regex-tester'
  | 'sql-formatter'
  | 'hash-generator'
  | 'uuid-generator'
  | 'markdown-preview'
  | 'color-converter'
  | 'qr-generator';

export type ToolCategory =
  | 'data-transform'
  | 'coding-debug'
  | 'security-crypto'
  | 'web-design'
  | 'devops-infra';

export interface InteractiveToolMeta {
  readonly id: InteractiveToolId;
  readonly nameAr: string;
  readonly nameEn: string;
  readonly summaryAr: string;
  readonly summaryEn: string;
  readonly category: ToolCategory;
  readonly categoryAr: string;
  readonly categoryEn: string;
  readonly isPopular?: boolean;
}

export type IdeaDifficulty = 'beginner' | 'intermediate' | 'advanced';
export type IdeaDomain = 'web' | 'mobile' | 'ai' | 'cloud-devops' | 'open-source';

export interface ProjectIdea {
  readonly id: string;
  readonly titleAr: string;
  readonly titleEn: string;
  readonly domain: IdeaDomain;
  readonly domainAr: string;
  readonly domainEn: string;
  readonly difficulty: IdeaDifficulty;
  readonly summaryAr: string;
  readonly summaryEn: string;
  readonly suggestedStack: readonly string[];
  readonly stagesAr: readonly string[];
  readonly stagesEn: readonly string[];
  readonly targetAudienceAr: string;
  readonly targetAudienceEn: string;
}

export interface WorkspaceConfig {
  readonly projectName: string;
  readonly description: string;
  readonly frontend: string;
  readonly backend: string;
  readonly database: string;
  readonly auth: string;
  readonly devops: string;
  readonly packageManager: 'npm' | 'pnpm' | 'yarn' | 'bun';
}

export interface WorkspaceExportPackage {
  readonly readmeMd: string;
  readonly dockerComposeYml: string;
  readonly envExample: string;
  readonly architectureNotes: string;
}

export interface AiMentorMessage {
  readonly id: string;
  readonly role: 'user' | 'assistant';
  readonly content: string;
  readonly timestampIso: string;
  readonly suggestedPrompts?: readonly string[];
}
