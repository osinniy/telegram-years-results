import { useCallback, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, ArrowUpFromLine, Lock, Sparkles, X } from 'lucide-react';
import { Trans, useTranslation } from 'react-i18next';
import type { ParseProgress } from '../types/telegram';
import { DEFAULT_YEAR } from '../types/settings';
import type { WorkerErrorCode } from '../worker/protocol';
import { formatFileSize, formatInt } from '../utils/format';
import { LanguageSwitcher } from './LanguageSwitcher';
import { resolveSupportedLocale, type SupportedLocale } from '../i18n/locale';

interface UploadScreenProps {
  isParsing: boolean;
  progress: ParseProgress | null;
  error: string | null;
  errorCode: WorkerErrorCode | null;
  onFileSelected: (file: File) => void;
  onDemoClick: () => void;
  onCancel: () => void;
}

export function UploadScreen({
  isParsing,
  progress,
  error,
  errorCode,
  onFileSelected,
  onDemoClick,
  onCancel,
}: UploadScreenProps) {
  const { t, i18n } = useTranslation();
  const locale: SupportedLocale = resolveSupportedLocale(i18n.language);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFiles = useCallback(
    (files: FileList | null) => {
      if (!files || files.length === 0) return;
      onFileSelected(files[0]);
    },
    [onFileSelected]
  );

  const pct =
    progress && progress.totalBytes > 0
      ? Math.min(100, Math.round((progress.bytesRead / progress.totalBytes) * 100))
      : 0;

  return (
    <div className="upload-shell">
      <div className="upload-ambient" aria-hidden="true" />

      <motion.main
        className="upload-content"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
      >
        <div className="upload-header-row">
          <div className="brand-badge">
            <span className="brand-dot" />
            <span>{t('common.wrappedYear', { year: DEFAULT_YEAR })}</span>
          </div>
          <LanguageSwitcher />
        </div>

        <h1 className="upload-title">
          {t('upload.titleLine1')}
          <br />
          <span className="upload-title-accent">{t('upload.titleAccent')}</span>
        </h1>

        <p className="upload-subtitle">
          <Trans i18nKey="upload.subtitle" parent={null} components={{ code: <code /> }} />
        </p>

        <div
          className={`dropzone ${isDragging ? 'dragging' : ''} ${isParsing ? 'parsing' : ''}`}
          role="button"
          tabIndex={0}
          aria-label={t('upload.dropzoneAria')}
          onClick={() => !isParsing && inputRef.current?.click()}
          onKeyDown={(e) => {
            if (!isParsing && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            if (!isParsing) setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            if (!isParsing) handleFiles(e.dataTransfer.files);
          }}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".json,application/json"
            hidden
            onChange={(e) => {
              handleFiles(e.target.files);
              e.target.value = '';
            }}
          />

          {isParsing ? (
            <div className="parse-progress-box" onClick={(e) => e.stopPropagation()}>
              <div className="parse-progress-head">
                <span className="parse-phase">
                  {progress?.phase === 'computing'
                    ? t('upload.computingPhase')
                    : t('upload.parsingPhase')}
                </span>
                <span className="parse-pct">{pct}%</span>
              </div>
              <div className="parse-track">
                <div className="parse-fill" style={{ width: `${pct}%` }} />
              </div>
              <div className="parse-meta">
                <span>
                  {progress && progress.totalBytes > 100
                    ? `${formatFileSize(progress.bytesRead, locale)} / ${formatFileSize(progress.totalBytes, locale)}`
                    : t('upload.preparingData')}
                </span>
                <span>
                  {progress ? t('upload.messagesKeptAbbr', { formattedCount: formatInt(progress.messagesKept, locale) }) : ''}
                </span>
              </div>
              <button type="button" className="btn-cancel-parse" onClick={onCancel}>
                <X size={15} /> {t('common.cancel')}
              </button>
            </div>
          ) : (
            <>
              <div className="dropzone-icon">
                <ArrowUpFromLine size={28} strokeWidth={2.2} />
              </div>
              <div className="dropzone-title">{t('upload.dropzoneTitle')}</div>
              <div className="dropzone-hint">{t('upload.dropzoneHint')}</div>
            </>
          )}
        </div>

        {(error || errorCode) && (
          <div className="upload-error" role="alert">
            <AlertCircle size={18} />
            <span>{errorCode && i18n.exists(`errors.${errorCode}`) ? t(`errors.${errorCode}`) : error ?? t('errors.processingFailed')}</span>
          </div>
        )}

        <button
          type="button"
          className="btn-demo"
          disabled={isParsing}
          onClick={onDemoClick}
        >
          <Sparkles size={18} />
          <span>{t('upload.demoButton')}</span>
        </button>

        <div className="privacy-banner">
          <Lock size={16} />
          <span>{t('upload.privacyNote')}</span>
        </div>

        <section className="export-guide" aria-label={t('upload.guideAria')}>
          <h2 className="guide-title">{t('upload.guideTitle')}</h2>
          <ol className="guide-steps">
            <li>
              <span className="step-num">1</span>
              <span><Trans i18nKey="upload.guideStep1" parent={null} components={{ strong: <strong /> }} /></span>
            </li>
            <li>
              <span className="step-num">2</span>
              <span><Trans i18nKey="upload.guideStep2" parent={null} components={{ strong: <strong /> }} /></span>
            </li>
            <li>
              <span className="step-num">3</span>
              <span><Trans i18nKey="upload.guideStep3" parent={null} components={{ strong: <strong />, code: <code /> }} /></span>
            </li>
          </ol>
          <p className="guide-macos-note">
            <Trans
              i18nKey="upload.guideMacosNote"
              parent={null}
              components={{
                strong: <strong />,
                a: <a href="https://desktop.telegram.org" target="_blank" rel="noreferrer">desktop.telegram.org</a>,
                code: <code />,
              }}
            />
          </p>
        </section>
      </motion.main>
    </div>
  );
}
