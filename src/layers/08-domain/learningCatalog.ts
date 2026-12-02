export interface LanguageGuide {
  readonly id: string;
  readonly name: string;
  readonly nameAr: string;
  readonly tagLineAr: string;
  readonly tagLineEn: string;
  readonly paradigm: readonly string[];
  readonly useCasesAr: readonly string[];
  readonly useCasesEn: readonly string[];
  readonly popularFrameworks: readonly string[];
  readonly communityDemandAr: string;
  readonly sampleCode: string;
}

export interface RoadmapMilestone {
  readonly titleAr: string;
  readonly titleEn: string;
  readonly skills: readonly string[];
  readonly projectAr: string;
  readonly projectEn: string;
}

export interface RoadmapTrack {
  readonly id: string;
  readonly titleAr: string;
  readonly titleEn: string;
  readonly targetRoleAr: string;
  readonly targetRoleEn: string;
  readonly estimatedWeeks: number;
  readonly milestones: readonly RoadmapMilestone[];
}

export interface DailyChallenge {
  readonly id: string;
  readonly titleAr: string;
  readonly titleEn: string;
  readonly categoryAr: string;
  readonly categoryEn: string;
  readonly difficulty: 'easy' | 'medium' | 'hard';
  readonly questionAr: string;
  readonly questionEn: string;
  readonly codeSnippet?: string;
  readonly optionsAr: readonly string[];
  readonly optionsEn: readonly string[];
  readonly correctIndex: number;
  readonly explanationAr: string;
  readonly explanationEn: string;
}

export interface CuratedSite {
  readonly id: string;
  readonly name: string;
  readonly descriptionAr: string;
  readonly descriptionEn: string;
  readonly url: string;
  readonly categoryAr: string;
  readonly categoryEn: string;
  readonly isFree: boolean;
}
