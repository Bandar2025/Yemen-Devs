import type { DataOrigin } from './navigation';

export interface DeveloperNote {
  readonly id: string;
  readonly title: string;
  readonly content: string;
  readonly tags: readonly string[];
  readonly updatedAtIso: string;
  readonly origin: DataOrigin;
}

export interface FocusTask {
  readonly id: string;
  readonly title: string;
  readonly completed: boolean;
  readonly createdAtIso: string;
}

export interface PomodoroSessionState {
  readonly mode: 'work' | 'short-break' | 'long-break';
  readonly secondsLeft: number;
  readonly isRunning: boolean;
  readonly completedCycles: number;
}
