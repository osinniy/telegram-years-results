import type { ChatSettings } from '../types/settings';
import type { WrappedStats } from '../types/stats';
import type { ChatMetadata, ParseProgress } from '../types/telegram';

export type WorkerRequest =
  | { type: 'load_file'; file: File; targetYear?: number }
  | { type: 'load_demo'; targetYear?: number }
  | { type: 'switch_year'; year: number }
  | { type: 'compute_stats'; settings: ChatSettings }
  | { type: 'cancel' };

export type WorkerResponse =
  | { type: 'progress'; progress: ParseProgress }
  | { type: 'loaded'; metadata: ChatMetadata; autoYearSwitchedFrom?: number }
  | { type: 'stats'; stats: WrappedStats }
  | { type: 'cancelled' }
  | { type: 'error'; message: string };
