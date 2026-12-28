import { resolveSupportedLocale } from '../i18n/locale';
import { generateDemoChatJson } from '../parser/demoGenerator';
import { CodedParseError, parseTelegramBlob, parseTelegramJsonString } from '../parser/streamParser';
import { computeWrappedStats } from '../stats/computeStats';
import { YearAccumulator } from '../stats/yearAccumulator';
import { DEFAULT_YEAR } from '../types/settings';
import type { ChatMetadata } from '../types/telegram';
import type { WorkerErrorCode, WorkerRequest, WorkerResponse } from './protocol';

let activeAbortController: AbortController | null = null;
let cachedFile: File | null = null;
let cachedDemoJson: string | null = null;
let cachedAccumulator: YearAccumulator | null = null;
let cachedMeta: ChatMetadata | null = null;

function post(msg: WorkerResponse): void {
  self.postMessage(msg);
}

async function runParseSource(targetYear: number, source: { file: File } | { json: string }) {
  activeAbortController?.abort();
  const controller = new AbortController();
  activeAbortController = controller;

  let chatName = '';
  let chatType = '';
  const yearCounts = new Map<number, number>();
  let totalAllYears = 0;
  let acc = new YearAccumulator(targetYear);

  const onMeta = (m: { name: string; type: string }) => {
    if (m.name) chatName = m.name;
    if (m.type) chatType = m.type;
  };

  const onMessage = (msg: Parameters<YearAccumulator['add']>[0]) => {
    totalAllYears++;
    yearCounts.set(msg.year, (yearCounts.get(msg.year) ?? 0) + 1);
    if (msg.year === targetYear) {
      acc.add(msg);
    }
  };

  const onProgress = (p: {
    bytesRead: number;
    totalBytes: number;
    messagesScanned: number;
    messagesKept: number;
  }) => {
    post({
      type: 'progress',
      progress: { ...p, phase: 'parsing' },
    });
  };

  const res =
    'file' in source
      ? await parseTelegramBlob(source.file, {
          signal: controller.signal,
          onMeta,
          onMessage,
          onProgress,
          progressIntervalMs: 50,
        })
      : parseTelegramJsonString(
          source.json,
          { onMeta, onMessage, onProgress },
          64 * 1024
        );

  const availableYears = Array.from(yearCounts.entries())
    .map(([year, count]) => ({ year, count }))
    .sort((a, b) => b.year - a.year);

  let selectedYear = targetYear;
  let autoYearSwitchedFrom: number | undefined;

  // If the requested year (e.g. 2026) has 0 messages but other years exist,
  // re-stream for the most recent available year so we never fabricate or show empty data.
  if (acc.events.length === 0 && availableYears.length > 0 && availableYears[0].year !== targetYear) {
    autoYearSwitchedFrom = targetYear;
    selectedYear = availableYears[0].year;
    acc = new YearAccumulator(selectedYear);
    const recollect = (msg: Parameters<YearAccumulator['add']>[0]) => {
      if (msg.year === selectedYear) acc.add(msg);
    };
    if ('file' in source) {
      await parseTelegramBlob(source.file, {
        signal: controller.signal,
        onMessage: recollect,
        onProgress,
        progressIntervalMs: 50,
      });
    } else {
      parseTelegramJsonString(source.json, { onMessage: recollect, onProgress }, 64 * 1024);
    }
  }

  const metadata: ChatMetadata = {
    name: chatName || res.name,
    type: chatType || res.type || 'group',
    totalRawObjects: res.messagesScanned,
    totalServiceSkipped: res.serviceSkipped,
    totalMessagesAllYears: totalAllYears,
    availableYears,
    selectedYear,
    participants: acc.getParticipantMetas(),
  };

  cachedAccumulator = acc;
  cachedMeta = metadata;

  post({
    type: 'loaded',
    metadata,
    autoYearSwitchedFrom,
  });
}

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const req = event.data;

  try {
    if (req.type === 'cancel') {
      activeAbortController?.abort();
      activeAbortController = null;
      post({ type: 'cancelled' });
      return;
    }

    if (req.type === 'load_file') {
      cachedFile = req.file;
      cachedDemoJson = null;
      await runParseSource(req.targetYear ?? DEFAULT_YEAR, { file: req.file });
      return;
    }

    if (req.type === 'load_demo') {
      cachedFile = null;
      cachedDemoJson = generateDemoChatJson(20260401, resolveSupportedLocale(req.locale));
      await runParseSource(req.targetYear ?? DEFAULT_YEAR, { json: cachedDemoJson });
      return;
    }

    if (req.type === 'switch_year') {
      if (cachedFile) {
        await runParseSource(req.year, { file: cachedFile });
      } else if (cachedDemoJson) {
        await runParseSource(req.year, { json: cachedDemoJson });
      } else {
        post({ type: 'error', code: 'exportNotLoaded' });
      }
      return;
    }

    if (req.type === 'compute_stats') {
      if (!cachedAccumulator || !cachedMeta) {
        post({ type: 'error', code: 'chatDataNotLoaded' });
        return;
      }
      post({
        type: 'progress',
        progress: {
          bytesRead: 1,
          totalBytes: 1,
          messagesScanned: cachedMeta.totalRawObjects,
          messagesKept: cachedAccumulator.events.length,
          phase: 'computing',
        },
      });
      const stats = computeWrappedStats(
        cachedAccumulator,
        {
          chatName: cachedMeta.name,
          chatType: cachedMeta.type,
          totalRawObjects: cachedMeta.totalRawObjects,
          totalServiceSkipped: cachedMeta.totalServiceSkipped,
          availableYears: cachedMeta.availableYears,
        },
        req.settings
      );
      post({ type: 'stats', stats });
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      post({ type: 'cancelled' });
      return;
    }
    const code: WorkerErrorCode =
      err instanceof CodedParseError ? err.code : 'processingFailed';
    const message =
      err instanceof Error && !(err instanceof CodedParseError) ? err.message : undefined;
    post({ type: 'error', code, message });
  }
};
