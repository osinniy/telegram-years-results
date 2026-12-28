import { useCallback, useEffect, useRef, useState } from 'react';
import type { ChatSettings } from '../types/settings';
import type { WrappedStats } from '../types/stats';
import type { ChatMetadata, ParseProgress } from '../types/telegram';
import type { WorkerErrorCode, WorkerRequest, WorkerResponse } from '../worker/protocol';
import type { SupportedLocale } from '../i18n/locale';

export type WorkerStatus = 'idle' | 'parsing' | 'computing' | 'ready' | 'error';

export function useChatWorker() {
  const workerRef = useRef<Worker | null>(null);
  const [status, setStatus] = useState<WorkerStatus>('idle');
  const [progress, setProgress] = useState<ParseProgress | null>(null);
  const [metadata, setMetadata] = useState<ChatMetadata | null>(null);
  const [stats, setStats] = useState<WrappedStats | null>(null);
  const [autoYearSwitchedFrom, setAutoYearSwitchedFrom] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<WorkerErrorCode | null>(null);

  useEffect(() => {
    const worker = new Worker(new URL('../worker/analytics.worker.ts', import.meta.url), {
      type: 'module',
    });
    workerRef.current = worker;

    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      const msg = event.data;
      if (msg.type === 'progress') {
        setProgress(msg.progress);
        setStatus(msg.progress.phase === 'computing' ? 'computing' : 'parsing');
      } else if (msg.type === 'loaded') {
        setMetadata(msg.metadata);
        setAutoYearSwitchedFrom(msg.autoYearSwitchedFrom ?? null);
        setStats(null);
        setProgress(null);
        setError(null);
        setErrorCode(null);
        setStatus('ready');
      } else if (msg.type === 'stats') {
        setStats(msg.stats);
        setProgress(null);
        setError(null);
        setErrorCode(null);
        setStatus('ready');
      } else if (msg.type === 'cancelled') {
        setProgress(null);
        setError(null);
        setErrorCode(null);
        setStatus('idle');
      } else if (msg.type === 'error') {
        setErrorCode(msg.code);
        setError(msg.message ?? null);
        setProgress(null);
        setStatus('error');
      }
    };

    worker.onerror = (ev) => {
      setErrorCode('workerFailed');
      setError(ev.message || 'workerFailed');
      setProgress(null);
      setStatus('error');
    };

    return () => {
      worker.terminate();
      workerRef.current = null;
    };
  }, []);

  const send = useCallback((req: WorkerRequest) => {
    workerRef.current?.postMessage(req);
  }, []);

  const loadFile = useCallback(
    (file: File, targetYear = 2026) => {
      setError(null);
      setErrorCode(null);
      setAutoYearSwitchedFrom(null);
      setStats(null);
      setMetadata(null);
      setStatus('parsing');
      setProgress({
        bytesRead: 0,
        totalBytes: file.size,
        messagesScanned: 0,
        messagesKept: 0,
        phase: 'parsing',
      });
      send({ type: 'load_file', file, targetYear });
    },
    [send]
  );

  const loadDemo = useCallback(
    (targetYear = 2026, locale: SupportedLocale = 'ru') => {
      setError(null);
      setErrorCode(null);
      setAutoYearSwitchedFrom(null);
      setStats(null);
      setMetadata(null);
      setStatus('parsing');
      setProgress({
        bytesRead: 0,
        totalBytes: 1,
        messagesScanned: 0,
        messagesKept: 0,
        phase: 'parsing',
      });
      send({ type: 'load_demo', targetYear, locale });
    },
    [send]
  );

  const switchYear = useCallback(
    (year: number) => {
      setError(null);
      setErrorCode(null);
      setAutoYearSwitchedFrom(null);
      setStatus('parsing');
      setProgress({
        bytesRead: 0,
        totalBytes: 1,
        messagesScanned: 0,
        messagesKept: 0,
        phase: 'parsing',
      });
      send({ type: 'switch_year', year });
    },
    [send]
  );

  const computeStats = useCallback(
    (settings: ChatSettings) => {
      setError(null);
      setErrorCode(null);
      setStatus('computing');
      send({ type: 'compute_stats', settings });
    },
    [send]
  );

  const cancel = useCallback(() => {
    send({ type: 'cancel' });
  }, [send]);

  const reset = useCallback(() => {
    send({ type: 'cancel' });
    setMetadata(null);
    setStats(null);
    setProgress(null);
    setError(null);
    setErrorCode(null);
    setAutoYearSwitchedFrom(null);
    setStatus('idle');
  }, [send]);

  return {
    status,
    progress,
    metadata,
    stats,
    autoYearSwitchedFrom,
    error,
    errorCode,
    loadFile,
    loadDemo,
    switchYear,
    computeStats,
    cancel,
    reset,
  };
}
