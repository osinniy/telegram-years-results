export interface ChatSettings {
  /** Selected year for analysis (defaults to 2026 if present). */
  year: number;
  /** Map from secondary fromId -> canonical target fromId. */
  mergeMap: Record<string, string>;
  /** Raw fromIds excluded from analytics (e.g. bots). */
  hiddenIds: string[];
  /** Map from canonical fromId -> custom nickname (кличка). */
  nicknames: Record<string, string>;
  /** Whether to blur participant names on screen and PNG export. */
  blurNames: boolean;
}

export const DEFAULT_YEAR = 2026;

export function createDefaultSettings(year: number, autoHiddenBotIds: string[] = []): ChatSettings {
  return {
    year,
    mergeMap: {},
    hiddenIds: [...autoHiddenBotIds],
    nicknames: {},
    blurNames: false,
  };
}
