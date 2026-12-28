import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Bot,
  Eye,
  EyeOff,
  Merge,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import type { ChatSettings } from '../types/settings';
import type { ChatMetadata } from '../types/telegram';
import { Trans, useTranslation } from 'react-i18next';
import { resolveSupportedLocale, type SupportedLocale } from '../i18n/locale';
import type { WorkerErrorCode } from '../worker/protocol';
import { formatInt } from '../utils/format';
import { LanguageSwitcher } from './LanguageSwitcher';

interface SetupScreenProps {
  metadata: ChatMetadata;
  settings: ChatSettings;
  autoYearSwitchedFrom: number | null;
  isComputing: boolean;
  error: string | null;
  errorCode: WorkerErrorCode | null;
  onChangeSettings: (next: ChatSettings) => void;
  onSwitchYear: (year: number) => void;
  onBuildWrapped: () => void;
  onBackToUpload: () => void;
}

function resolveCanonical(rawId: string, mergeMap: Record<string, string>): string {
  let curr = rawId;
  const seen = new Set<string>();
  while (mergeMap[curr] && mergeMap[curr] !== curr && !seen.has(curr)) {
    seen.add(curr);
    curr = mergeMap[curr];
  }
  return curr;
}

export function SetupScreen({
  metadata,
  settings,
  autoYearSwitchedFrom,
  isComputing,
  error,
  errorCode,
  onChangeSettings,
  onSwitchYear,
  onBuildWrapped,
  onBackToUpload,
}: SetupScreenProps) {
  const { t, i18n } = useTranslation();
  const locale: SupportedLocale = resolveSupportedLocale(i18n.language);
  const hiddenSet = useMemo(() => new Set(settings.hiddenIds), [settings.hiddenIds]);

  const [mergingSourceId, setMergingSourceId] = useState<string | null>(null);
  // When the picker closes via Cancel/merge, restore focus to a row's toggle
  // button instead of dropping it to <body> (the focused select unmounts).
  const mergeFocusRestoreRef = useRef<string | null>(null);
  useEffect(() => {
    if (mergingSourceId !== null || !mergeFocusRestoreRef.current) return;
    const targetId = mergeFocusRestoreRef.current;
    mergeFocusRestoreRef.current = null;
    document
      .querySelector<HTMLButtonElement>(
        `[data-merge-toggle="${CSS.escape(targetId)}"]`
      )
      ?.focus();
  }, [mergingSourceId]);

  // Group raw participants by canonical target id
  const groups = useMemo(() => {
    const map = new Map<
      string,
      {
        canonicalId: string;
        primaryName: string;
        totalMessages: number;
        rawMembers: typeof metadata.participants;
        isHidden: boolean;
        hasBot: boolean;
      }
    >();

    for (const p of metadata.participants) {
      const canon = resolveCanonical(p.fromId, settings.mergeMap);
      let g = map.get(canon);
      if (!g) {
        g = {
          canonicalId: canon,
          primaryName: p.primaryName,
          totalMessages: 0,
          rawMembers: [],
          isHidden: true,
          hasBot: false,
        };
        map.set(canon, g);
      }
      g.rawMembers.push(p);
      if (!hiddenSet.has(p.fromId)) {
        g.totalMessages += p.messageCount;
        g.isHidden = false;
      }
      if (p.isLikelyBot) g.hasBot = true;
      if (p.fromId === canon) g.primaryName = p.primaryName;
    }

    return Array.from(map.values()).sort((a, b) => {
      if (a.isHidden !== b.isHidden) return a.isHidden ? 1 : -1;
      return b.totalMessages - a.totalMessages;
    });
  }, [metadata.participants, settings.mergeMap, hiddenSet]);

  // Detect duplicate names among visible unmerged raw participants
  const duplicateSuggestions = useMemo(() => {
    const byName = new Map<string, typeof metadata.participants>();
    for (const p of metadata.participants) {
      if (hiddenSet.has(p.fromId)) continue;
      const canon = resolveCanonical(p.fromId, settings.mergeMap);
      const key = p.primaryName.trim().toLowerCase();
      const list = byName.get(key) ?? [];
      if (!list.some((x) => resolveCanonical(x.fromId, settings.mergeMap) === canon)) {
        list.push(p);
      }
      byName.set(key, list);
    }
    return Array.from(byName.values()).filter((list) => list.length >= 2);
  }, [metadata.participants, settings.mergeMap, hiddenSet]);

  const activeGroups = useMemo(() => groups.filter((g) => !g.isHidden), [groups]);

  // The merge target picker is rendered for a single row at a time (see below):
  // rendering one <select> with every other participant inside every row is O(P^2)
  // DOM nodes (~1M options for a 1,000-participant chat) and crashes the tab.
  // Self-heal stale picker state: if the source row is currently hidden or
  // gone (merged away, year switched), treat the picker as closed.
  const activeMergingSourceId =
    mergingSourceId !== null &&
    activeGroups.some((g) => g.canonicalId === mergingSourceId)
      ? mergingSourceId
      : null;
  const mergeTargets = useMemo(
    () =>
      activeMergingSourceId === null
        ? []
        : activeGroups.filter((g) => g.canonicalId !== activeMergingSourceId),
    [activeGroups, activeMergingSourceId]
  );
  const botIds = useMemo(
    () => metadata.participants.filter((p) => p.isLikelyBot).map((p) => p.fromId),
    [metadata.participants]
  );
  const allBotsHidden = botIds.length > 0 && botIds.every((id) => hiddenSet.has(id));

  const toggleHideGroup = (rawIds: string[], hide: boolean) => {
    if (hide && mergingSourceId && rawIds.includes(mergingSourceId)) {
      setMergingSourceId(null);
    }
    const next = new Set(settings.hiddenIds);
    for (const id of rawIds) {
      if (hide) next.add(id);
      else next.delete(id);
    }
    onChangeSettings({ ...settings, hiddenIds: Array.from(next) });
  };

  const mergeInto = (sourceCanon: string, targetCanon: string) => {
    if (!targetCanon || sourceCanon === targetCanon) return;
    const nextMerge = { ...settings.mergeMap };
    // Point sourceCanon and everything already pointing to it toward targetCanon
    for (const [k, v] of Object.entries(nextMerge)) {
      if (resolveCanonical(v, settings.mergeMap) === sourceCanon) {
        nextMerge[k] = targetCanon;
      }
    }
    nextMerge[sourceCanon] = targetCanon;
    onChangeSettings({ ...settings, mergeMap: nextMerge });
  };

  const unmergeGroup = (canonicalId: string) => {
    const nextMerge = { ...settings.mergeMap };
    for (const [k, v] of Object.entries(nextMerge)) {
      if (k === canonicalId || resolveCanonical(v, settings.mergeMap) === canonicalId) {
        delete nextMerge[k];
      }
    }
    onChangeSettings({ ...settings, mergeMap: nextMerge });
  };

  const setNickname = (canonicalId: string, nick: string) => {
    const next = { ...settings.nicknames };
    if (nick.trim()) next[canonicalId] = nick;
    else delete next[canonicalId];
    onChangeSettings({ ...settings, nicknames: next });
  };

  const mergeAllSuggestions = () => {
    setMergingSourceId(null);
    const nextMerge = { ...settings.mergeMap };
    for (const dupGroup of duplicateSuggestions) {
      const sorted = [...dupGroup].sort((a, b) => b.messageCount - a.messageCount);
      const target = resolveCanonical(sorted[0].fromId, nextMerge);
      for (const item of sorted.slice(1)) {
        const src = resolveCanonical(item.fromId, nextMerge);
        if (src !== target) nextMerge[src] = target;
      }
    }
    onChangeSettings({ ...settings, mergeMap: nextMerge });
  };

  const yearCount = metadata.availableYears.find((y) => y.year === metadata.selectedYear)?.count ?? 0;

  return (
    <div className="setup-shell">
      <div className="setup-ambient" aria-hidden="true" />

      <motion.main
        className="setup-content"
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      >
        <div className="setup-header">
          <button type="button" className="btn-ghost" onClick={onBackToUpload}>
            <ArrowLeft size={17} /> {t('setup.otherFile')}
          </button>
          <span className="setup-badge">{t('setup.stepBadge')}</span>
          <LanguageSwitcher />
        </div>

        <h1 className="setup-title">{metadata.name || t('common.telegramChat')}</h1>
        <p className="setup-meta">
          {t('setup.metaMessages', { count: yearCount, formattedCount: formatInt(yearCount, locale), year: metadata.selectedYear })}
          {' · '}
          {t('setup.metaAccounts', { count: metadata.participants.length, formattedCount: formatInt(metadata.participants.length, locale) })}
          {metadata.totalServiceSkipped > 0
            ? t('setup.metaSkipped', { count: metadata.totalServiceSkipped, formattedCount: formatInt(metadata.totalServiceSkipped, locale) })
            : ''}
        </p>

        {autoYearSwitchedFrom !== null && (
          <div className="setup-note">
            <Trans i18nKey="setup.yearSwitchNote" parent={null} components={{ strong: <strong /> }} values={{ fromYear: autoYearSwitchedFrom, year: metadata.selectedYear }} />
          </div>
        )}

        {metadata.availableYears.length > 1 && (
          <div className="year-pills" role="group" aria-label={t('setup.yearGroupAria')}>
            {metadata.availableYears.slice(0, 6).map((y) => (
              <button
                key={y.year}
                type="button"
                className={`year-pill ${y.year === metadata.selectedYear ? 'active' : ''}`}
                onClick={() => {
                  mergeFocusRestoreRef.current = null;
                  setMergingSourceId(null);
                  onSwitchYear(y.year);
                }}
              >
                {y.year} <span>{formatInt(y.count, locale)}</span>
              </button>
            ))}
          </div>
        )}

        {/* Quick actions row */}
        <div className="setup-actions-bar">
          {duplicateSuggestions.length > 0 && (
            <button type="button" className="chip-action suggest" onClick={mergeAllSuggestions}>
              <Merge size={15} />
              {t('setup.mergeDuplicates', { formattedCount: formatInt(duplicateSuggestions.length, locale) })}
            </button>
          )}
          {botIds.length > 0 && (
            <button
              type="button"
              className={`chip-action ${allBotsHidden ? 'active' : ''}`}
              onClick={() => toggleHideGroup(botIds, !allBotsHidden)}
            >
              <Bot size={15} />
              {allBotsHidden ? t('setup.botsHidden') : t('setup.hideBots', { formattedCount: formatInt(botIds.length, locale) })}
            </button>
          )}
          <button
            type="button"
            className={`chip-action ${settings.blurNames ? 'active' : ''}`}
            onClick={() => onChangeSettings({ ...settings, blurNames: !settings.blurNames })}
          >
            {settings.blurNames ? <EyeOff size={15} /> : <Eye size={15} />}
            {settings.blurNames ? t('setup.blurOn') : t('setup.blurOff')}
          </button>
        </div>

        <div className="participants-list">
          {groups.map((group) => {
            const isMerged = group.rawMembers.length > 1;
            const total = group.rawMembers.reduce((sum, m) => sum + m.messageCount, 0);
            const isMergingThis = activeMergingSourceId === group.canonicalId;
            const rawIds = group.rawMembers.map((m) => m.fromId);
            return (
              <div
                key={group.canonicalId}
                className={`participant-row ${group.isHidden ? 'hidden-row' : ''}`}
              >
                <div className="participant-main">
                  <div className="participant-info">
                    <div className="participant-name-line">
                      <span className="participant-orig">{group.primaryName}</span>
                      {group.hasBot && <span className="tag-bot">{t('common.botTag')}</span>}
                      {isMerged && (
                        <span className="tag-merged">
                          <Merge size={11} /> {t('setup.mergedTag', { formattedCount: formatInt(group.rawMembers.length, locale) })}
                        </span>
                      )}
                    </div>
                    <div className="participant-sub">
                      {t('setup.messagesAbbr', { formattedCount: formatInt(total, locale) })} · <code>{group.canonicalId}</code>
                    </div>
                  </div>

                  <button
                    type="button"
                    className={`btn-eye-toggle ${group.isHidden ? 'is-off' : ''}`}
                    title={group.isHidden ? t('setup.showParticipant') : t('setup.hideParticipant')}
                    onClick={() => toggleHideGroup(rawIds, !group.isHidden)}
                  >
                    {group.isHidden ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>

                {!group.isHidden && (
                  <div className="participant-controls">
                    <input
                      type="text"
                      className="input-nick"
                      placeholder={t('setup.nicknamePlaceholder', { name: group.primaryName })}
                      value={settings.nicknames[group.canonicalId] ?? ''}
                      maxLength={28}
                      onChange={(e) => setNickname(group.canonicalId, e.target.value)}
                    />
                    {activeGroups.length > 1 && !isMergingThis && (
                      <button
                        type="button"
                        className="btn-merge-toggle"
                        data-merge-toggle={group.canonicalId}
                        aria-label={t('setup.mergeParticipantAria', { name: group.primaryName })}
                        onClick={() => setMergingSourceId(group.canonicalId)}
                      >
                        <Merge size={14} /> {t('setup.mergeWith')}
                      </button>
                    )}
                    {isMergingThis && (
                      <>
                        <select
                          className="select-merge"
                          defaultValue=""
                          autoFocus
                          aria-label={t('setup.mergeParticipantAria', { name: group.primaryName })}
                          onChange={(e) => {
                            const target = e.target.value;
                            if (target) mergeFocusRestoreRef.current = target;
                            setMergingSourceId(null);
                            if (target) mergeInto(group.canonicalId, target);
                          }}
                        >
                          <option value="">{t('setup.mergeWith')}</option>
                          {mergeTargets.map((t) => (
                            <option key={t.canonicalId} value={t.canonicalId}>
                              {settings.nicknames[t.canonicalId]?.trim() || t.primaryName} (
                              {t.canonicalId})
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          className="btn-unmerge"
                          onClick={() => {
                            mergeFocusRestoreRef.current = group.canonicalId;
                            setMergingSourceId(null);
                          }}
                        >
                          {t('setup.cancelMerge')}
                        </button>
                      </>
                    )}
                    {isMerged && (
                      <button
                        type="button"
                        className="btn-unmerge"
                        title={t('setup.unmergeTitle')}
                        onClick={() => unmergeGroup(group.canonicalId)}
                      >
                        <RotateCcw size={14} /> {t('setup.unmerge')}
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {(error || errorCode) && (
          <div className="upload-error" role="alert">
            <AlertCircle size={18} />
            <span>{errorCode && i18n.exists(`errors.${errorCode}`) ? t(`errors.${errorCode}`) : error ?? t('errors.processingFailed')}</span>
          </div>
        )}

        <div className="setup-sticky-cta">
          <button
            type="button"
            className="btn-primary-launch"
            disabled={activeGroups.length === 0 || isComputing}
            onClick={onBuildWrapped}
          >
            <Sparkles size={19} />
            <span>{isComputing ? t('setup.computing') : t('setup.buildCta')}</span>
            <ArrowRight size={19} />
          </button>
        </div>
      </motion.main>
    </div>
  );
}
