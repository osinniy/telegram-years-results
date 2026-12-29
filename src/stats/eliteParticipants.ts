import type { ParticipantSummary } from '../types/stats';

/**
 * Share of the most active participants (by message count) eligible for
 * honours on the Rhythm (24h) and Awards slides. Tunable experimentally:
 * this is the single place to change it.
 */
export const ELITE_ACTIVITY_SHARE = 0.05;

/** Floor so tiny chats (where the share rounds to 1 person) still have a usable pool. */
export const ELITE_MIN_POOL_SIZE = 3;

/**
 * Ids of the top `ELITE_ACTIVITY_SHARE` participants by message count,
 * never smaller than ELITE_MIN_POOL_SIZE (capped at chat size).
 * The pool is hard-capped at that size: participants tied at the cutoff
 * count do NOT expand it (in long-tail chats thousands can share the
 * cutoff count, which would defeat the gate). Ties are broken by input
 * order via the stable sort — callers pass participants sorted by
 * message count desc, as computeStats does.
 */
export function getEliteParticipantIds(
  participants: ReadonlyArray<Pick<ParticipantSummary, 'id' | 'messageCount'>>,
): Set<string> {
  if (participants.length === 0) return new Set();
  const sorted = [...participants].sort((a, b) => b.messageCount - a.messageCount);
  const poolSize = Math.min(
    sorted.length,
    Math.max(Math.ceil(ELITE_ACTIVITY_SHARE * sorted.length), ELITE_MIN_POOL_SIZE),
  );
  return new Set(sorted.slice(0, poolSize).map((p) => p.id));
}
