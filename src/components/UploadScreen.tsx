import { useCallback, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, ArrowUpFromLine, Lock, Sparkles, X } from 'lucide-react';
import type { ParseProgress } from '../types/telegram';
import { formatFileSize, formatInt } from '../utils/format';

interface UploadScreenProps {
  isParsing: boolean;
  progress: ParseProgress | null;
  error: string | null;
  onFileSelected: (file: File) => void;
  onDemoClick: () => void;
  onCancel: () => void;
}

export function UploadScreen({
  isParsing,
  progress,
  error,
  onFileSelected,
  onDemoClick,
  onCancel,
}: UploadScreenProps) {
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
        <div className="brand-badge">
          <span className="brand-dot" />
          <span>WRAPPED 2026</span>
        </div>

        <h1 className="upload-title">
          Итоги года
          <br />
          <span className="upload-title-accent">вашего чата</span>
        </h1>

        <p className="upload-subtitle">
          Превратите <code>result.json</code> из Telegram в историю со слайдами,
          которую захочется переслать обратно в чат.
        </p>

        <div
          className={`dropzone ${isDragging ? 'dragging' : ''} ${isParsing ? 'parsing' : ''}`}
          role="button"
          tabIndex={0}
          aria-label="Загрузить result.json"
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
                    ? 'Собираем статистику…'
                    : 'Потоковый разбор файла…'}
                </span>
                <span className="parse-pct">{pct}%</span>
              </div>
              <div className="parse-track">
                <div className="parse-fill" style={{ width: `${pct}%` }} />
              </div>
              <div className="parse-meta">
                <span>
                  {progress && progress.totalBytes > 100
                    ? `${formatFileSize(progress.bytesRead)} / ${formatFileSize(progress.totalBytes)}`
                    : 'Подготовка данных'}
                </span>
                <span>
                  {progress ? `${formatInt(progress.messagesKept)} сообщ.` : ''}
                </span>
              </div>
              <button type="button" className="btn-cancel-parse" onClick={onCancel}>
                <X size={15} /> Отменить
              </button>
            </div>
          ) : (
            <>
              <div className="dropzone-icon">
                <ArrowUpFromLine size={28} strokeWidth={2.2} />
              </div>
              <div className="dropzone-title">Перетащите result.json сюда</div>
              <div className="dropzone-hint">
                или нажмите, чтобы выбрать файл · 200+ МБ без зависаний
              </div>
            </>
          )}
        </div>

        {error && (
          <div className="upload-error" role="alert">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        <button
          type="button"
          className="btn-demo"
          disabled={isParsing}
          onClick={onDemoClick}
        >
          <Sparkles size={18} />
          <span>Посмотреть на демо-данных</span>
        </button>

        <div className="privacy-banner">
          <Lock size={16} />
          <span>
            100% локально в браузере. Переписка никуда не отправляется —
            без бэкенда и аналитики.
          </span>
        </div>

        <section className="export-guide" aria-label="Как экспортировать чат">
          <h2 className="guide-title">Как выгрузить result.json из Telegram Desktop</h2>
          <ol className="guide-steps">
            <li>
              <span className="step-num">1</span>
              <span>Откройте нужный чат → меню <strong>⋮</strong> → <strong>Экспорт истории чата</strong>.</span>
            </li>
            <li>
              <span className="step-num">2</span>
              <span>Снимите галочки с фото/видео (чтобы файл был лёгким), формат выберите <strong>JSON</strong>.</span>
            </li>
            <li>
              <span className="step-num">3</span>
              <span>Нажмите <strong>Экспортировать</strong> и загрузите полученный <code>result.json</code> выше.</span>
            </li>
          </ol>
          <p className="guide-macos-note">
            <strong>macOS:</strong> нужен именно <strong>Telegram Desktop</strong> с{' '}
            <a
              href="https://desktop.telegram.org"
              target="_blank"
              rel="noreferrer"
            >
              desktop.telegram.org
            </a>
            , а не версия из Mac App Store — в ней часто нет выбора JSON и выгружается{' '}
            <code>messages.html</code>.
          </p>
        </section>
      </motion.main>
    </div>
  );
}
