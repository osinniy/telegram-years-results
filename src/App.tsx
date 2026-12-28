import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SetupScreen } from './components/SetupScreen';
import { StoryViewer } from './components/StoryViewer';
import { UploadScreen } from './components/UploadScreen';
import { useChatWorker } from './hooks/useChatWorker';
import { resolveSupportedLocale } from './i18n/locale';
import { createDefaultSettings, type ChatSettings, DEFAULT_YEAR } from './types/settings';

type Screen = 'upload' | 'setup' | 'story';

export function App() {
  const { i18n } = useTranslation();
  const worker = useChatWorker();
  const [screen, setScreen] = useState<Screen>('upload');
  const [settings, setSettings] = useState<ChatSettings>(() => createDefaultSettings(DEFAULT_YEAR));
  const [pendingStoryOpen, setPendingStoryOpen] = useState(false);

  // Initialize default settings whenever new metadata arrives from the worker
  useEffect(() => {
    if (!worker.metadata) return;
    const autoBots = worker.metadata.participants
      .filter((p) => p.isLikelyBot)
      .map((p) => p.fromId);
    setSettings((prev) => ({
      ...createDefaultSettings(worker.metadata!.selectedYear, autoBots),
      blurNames: prev.blurNames,
    }));
    setScreen('setup');
  }, [worker.metadata]);

  // Open story once worker finishes computing stats requested by the user
  useEffect(() => {
    if (pendingStoryOpen && worker.stats) {
      setPendingStoryOpen(false);
      setScreen('story');
    }
  }, [pendingStoryOpen, worker.stats]);

  const handleBuildWrapped = () => {
    setPendingStoryOpen(true);
    worker.computeStats(settings);
  };

  const handleBackToUpload = () => {
    setPendingStoryOpen(false);
    worker.reset();
    setScreen('upload');
  };

  const handleToggleBlur = () => {
    setSettings((prev) => ({ ...prev, blurNames: !prev.blurNames }));
  };

  if (screen === 'story' && worker.stats) {
    return (
      <StoryViewer
        stats={worker.stats}
        blurNames={settings.blurNames}
        onToggleBlur={handleToggleBlur}
        onBackToSetup={() => setScreen('setup')}
      />
    );
  }

  if (screen === 'setup' && worker.metadata) {
    return (
      <SetupScreen
        metadata={worker.metadata}
        settings={settings}
        autoYearSwitchedFrom={worker.autoYearSwitchedFrom}
        isComputing={worker.status === 'computing'}
        error={worker.error}
        errorCode={worker.errorCode}
        onChangeSettings={setSettings}
        onSwitchYear={(y) => worker.switchYear(y)}
        onBuildWrapped={handleBuildWrapped}
        onBackToUpload={handleBackToUpload}
      />
    );
  }

  return (
    <UploadScreen
      isParsing={worker.status === 'parsing' || worker.status === 'computing'}
      progress={worker.progress}
      error={worker.error}
      errorCode={worker.errorCode}
      onFileSelected={(file) => worker.loadFile(file, DEFAULT_YEAR)}
      onDemoClick={() => worker.loadDemo(DEFAULT_YEAR, resolveSupportedLocale(i18n.language))}
      onCancel={worker.cancel}
    />
  );
}
