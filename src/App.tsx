import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Menu, X } from 'lucide-react';
import {
  BannerConfig,
  ExplorerFilter,
  Language,
  Opening,
  TrainingRecord,
  UserPreferences,
  ViewMode,
} from '@/src/types/chess';
import { openingRepository } from '@/src/services/repository';
import { soundService } from '@/src/services/soundService';
import { TRANSLATIONS, getOpeningVariations } from '@/src/i18n/translations';
import { HeroSection } from '@/src/components/HeroSection';
import { OpeningExplorer } from '@/src/components/OpeningExplorer';
import { WorkspaceView } from '@/src/components/WorkspaceView';
import { AdminCMS } from '@/src/components/AdminCMS';

const LANGUAGES: { code: Language; label: string }[] = [
  { code: 'en', label: 'EN' },
  { code: 'ru', label: 'RU' },
  { code: 'ky', label: 'KY' },
];

export default function App() {
  const [openings, setOpenings] = useState<Opening[]>(() =>
    openingRepository.getOpenings(),
  );
  const [banner, setBanner] = useState<BannerConfig>(() =>
    openingRepository.getBanner(),
  );
  const [trainingRecords, setTrainingRecords] = useState<
    Record<string, TrainingRecord>
  >(() => openingRepository.getTrainingRecords());
  const [prefs, setPrefs] = useState<UserPreferences>(() => {
    const p = openingRepository.getPreferences();
    soundService.setEnabled(p.soundEnabled);
    return p;
  });

  const [view, setView] = useState<ViewMode>('home');
  const [selectedOpeningId, setSelectedOpeningId] = useState<string>(
    () => openingRepository.getOpenings()[0]?.id ?? 'italian-game',
  );
  const [explorerFilter, setExplorerFilter] = useState<ExplorerFilter>('all');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState<{ msg: string; tone: 'success' | 'error' } | null>(
    null,
  );

  const notify = useCallback((msg: string, tone: 'success' | 'error' = 'success') => {
    setToast({ msg, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(t);
  }, [toast]);

  const lang = prefs.language ?? 'en';
  const t = TRANSLATIONS[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = t.brand;
  }, [lang, t.brand]);

  const totalVariations = useMemo(
    () =>
      openings.reduce(
        (sum, op) => sum + getOpeningVariations(op).length,
        0,
      ),
    [openings],
  );

  const featuredOpening = useMemo(
    () => openings.find((o) => o.featured) ?? openings[0],
    [openings],
  );

  const activeOpening = useMemo(
    () => openings.find((o) => o.id === selectedOpeningId) ?? featuredOpening,
    [openings, selectedOpeningId, featuredOpening],
  );

  const updatePrefs = useCallback((patch: Partial<UserPreferences>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      openingRepository.savePreferences(next);
      return next;
    });
  }, []);

  const openStudy = useCallback((opening: Opening) => {
    setSelectedOpeningId(opening.id);
    setView('study');
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openTrainer = useCallback((opening: Opening) => {
    setSelectedOpeningId(opening.id);
    setView('trainer');
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const goHomeAndFilter = useCallback((filter: ExplorerFilter) => {
    setExplorerFilter(filter);
    setView('home');
    setMobileMenuOpen(false);
    window.setTimeout(() => {
      document
        .getElementById('explorer')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  }, []);

  const handleCompleteTraining = useCallback(
    (openingId: string, correctMoves: number, totalMoves: number) => {
      const updated = openingRepository.recordTrainingResult(
        openingId,
        correctMoves,
        totalMoves,
      );
      setTrainingRecords(openingRepository.getTrainingRecords());
      return updated;
    },
    [],
  );

  const handleSaveOpening = useCallback((opening: Opening) => {
    const next = openingRepository.upsertOpening(opening);
    setOpenings(next);
  }, []);

  const handleDeleteOpening = useCallback(
    (id: string) => {
      const next = openingRepository.deleteOpening(id);
      setOpenings(next);
      if (selectedOpeningId === id && next[0]) {
        setSelectedOpeningId(next[0].id);
      }
    },
    [selectedOpeningId],
  );

  const handleSetFeatured = useCallback(
    (id: string) => {
      const next = openingRepository.setFeaturedOpening(id);
      setOpenings(next);
      notify('Featured opening updated.', 'success');
    },
    [notify],
  );

  const handleSaveBanner = useCallback((nextBanner: BannerConfig) => {
    openingRepository.saveBanner(nextBanner);
    setBanner(nextBanner);
  }, []);

  const handleImportComplete = useCallback(() => {
    setOpenings(openingRepository.getOpenings());
    setBanner(openingRepository.getBanner());
    setTrainingRecords(openingRepository.getTrainingRecords());
  }, []);

  const handleResetDefaults = useCallback(() => {
    const { openings: defOpenings, banner: defBanner } =
      openingRepository.resetAllToDefaults();
    setOpenings(defOpenings);
    setBanner(defBanner);
    setSelectedOpeningId(defOpenings[0].id);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#0D0E10] text-[#F4EFE6]">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-40 h-14 sm:h-16 border-b border-white/[0.08] bg-[#0D0E10]/95">
        <div className="max-w-[1280px] h-full mx-auto px-4 sm:px-8 flex items-center justify-between gap-3 sm:gap-8">
          {/* Zone 1: Single-line brand wordmark */}
          <button
            type="button"
            onClick={() => {
              setView('home');
              setMobileMenuOpen(false);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="text-sm sm:text-lg font-display font-semibold tracking-[-0.015em] text-[#F4EFE6] truncate min-w-0 cursor-pointer text-left"
          >
            {t.brand}
          </button>

          {/* Zone 2: 4 clean single-line navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 lg:gap-7 text-sm font-medium text-[#B5AEA2]"
          >
            <button
              type="button"
              onClick={() => goHomeAndFilter('all')}
              className={`hover:text-[#F4EFE6] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'home' && explorerFilter !== 'Endgames'
                  ? 'text-[#F4EFE6]'
                  : ''
              }`}
            >
              {t.nav.explorer}
            </button>
            <button
              type="button"
              onClick={() => openTrainer(activeOpening)}
              className={`hover:text-[#F4EFE6] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'trainer' ? 'text-[#DFC490]' : ''
              }`}
            >
              {t.nav.trainer}
            </button>
            <button
              type="button"
              onClick={() => goHomeAndFilter('Endgames')}
              className={`hover:text-[#F4EFE6] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'home' && explorerFilter === 'Endgames'
                  ? 'text-[#DFC490]'
                  : ''
              }`}
            >
              {t.nav.endgames}
            </button>
            <button
              type="button"
              onClick={() => {
                setView('admin');
                setMobileMenuOpen(false);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`hover:text-[#F4EFE6] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'admin' ? 'text-[#DFC490]' : ''
              }`}
            >
              {t.nav.admin}
            </button>
          </nav>

          {/* Zone 3: Language switcher + 1 primary action */}
          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <div
              role="group"
              aria-label="Language"
              className="hidden sm:inline-flex items-center rounded-md border border-white/[0.1] bg-[#14161A] p-0.5 shrink-0"
            >
              {LANGUAGES.map((item) => (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => updatePrefs({ language: item.code })}
                  aria-pressed={lang === item.code}
                  className={`px-2 py-1 rounded text-[11px] font-mono font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    lang === item.code
                      ? 'bg-[#C9A96E] text-[#0D0E10]'
                      : 'text-[#A39B8F] hover:text-[#F4EFE6]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => openTrainer(featuredOpening)}
              className="hidden sm:inline-flex items-center px-4 py-2 text-xs font-semibold text-[#0D0E10] bg-[#C9A96E] rounded-md hover:bg-[#DFC490] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.nav.startTraining}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="md:hidden p-2 rounded-md border border-white/[0.12] text-[#F4EFE6] cursor-pointer"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" />
              ) : (
                <Menu className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile drawer menu */}
        {mobileMenuOpen && (
          <>
            <div
              aria-hidden="true"
              onClick={() => setMobileMenuOpen(false)}
              className="md:hidden fixed inset-x-0 top-14 sm:top-16 bottom-0 z-30 bg-black/60"
            />
            <div className="md:hidden relative z-40 max-h-[calc(100dvh-3.5rem)] overflow-y-auto border-b border-white/[0.08] bg-[#121418] px-4 py-4 flex flex-col gap-1.5 text-sm shadow-2xl">
              <div className="flex items-center gap-2 pb-3 mb-1 border-b border-white/[0.08]">
                {LANGUAGES.map((item) => (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => updatePrefs({ language: item.code })}
                    aria-pressed={lang === item.code}
                    className={`flex-1 py-2.5 rounded-md text-xs font-mono font-medium transition-colors cursor-pointer ${
                      lang === item.code
                        ? 'bg-[#C9A96E] text-[#0D0E10]'
                        : 'border border-white/[0.1] text-[#B5AEA2] hover:text-[#F4EFE6]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => goHomeAndFilter('all')}
                className={`text-left py-3 px-2.5 rounded-md transition-colors cursor-pointer ${
                  view === 'home' && explorerFilter !== 'Endgames'
                    ? 'bg-white/[0.06] text-[#DFC490] font-medium'
                    : 'text-[#F4EFE6]'
                }`}
              >
                {t.nav.explorer}
              </button>
              <button
                type="button"
                onClick={() => openTrainer(activeOpening)}
                className={`text-left py-3 px-2.5 rounded-md transition-colors cursor-pointer ${
                  view === 'trainer'
                    ? 'bg-white/[0.06] text-[#DFC490] font-medium'
                    : 'text-[#F4EFE6]'
                }`}
              >
                {t.nav.trainer}
              </button>
              <button
                type="button"
                onClick={() => goHomeAndFilter('Endgames')}
                className={`text-left py-3 px-2.5 rounded-md transition-colors cursor-pointer ${
                  view === 'home' && explorerFilter === 'Endgames'
                    ? 'bg-white/[0.06] text-[#DFC490] font-medium'
                    : 'text-[#F4EFE6]'
                }`}
              >
                {t.nav.endgames}
              </button>
              <button
                type="button"
                onClick={() => {
                  setView('admin');
                  setMobileMenuOpen(false);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`text-left py-3 px-2.5 rounded-md transition-colors cursor-pointer ${
                  view === 'admin'
                    ? 'bg-white/[0.06] text-[#DFC490] font-medium'
                    : 'text-[#F4EFE6]'
                }`}
              >
                {t.nav.admin}
              </button>
              <button
                type="button"
                onClick={() => openTrainer(featuredOpening)}
                className="mt-2 py-3 rounded-md bg-[#C9A96E] text-[#0D0E10] text-center font-semibold cursor-pointer"
              >
                {t.nav.startTraining}
              </button>
            </div>
          </>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {view === 'home' && featuredOpening && (
          <>
            <HeroSection
              lang={lang}
              featuredOpening={featuredOpening}
              openingsCount={openings.length}
              variationsCount={totalVariations}
              trainingRecords={trainingRecords}
              boardTheme={prefs.boardTheme}
              activeFilter={explorerFilter}
              onSelectFilter={setExplorerFilter}
              onStartTraining={openTrainer}
              onStudyOpening={openStudy}
            />
            <OpeningExplorer
              lang={lang}
              openings={openings}
              banner={banner}
              trainingRecords={trainingRecords}
              activeFilter={explorerFilter}
              onChangeFilter={setExplorerFilter}
              onStudy={openStudy}
              onTrain={openTrainer}
            />
          </>
        )}

        {(view === 'study' || view === 'trainer') && activeOpening && (
          <WorkspaceView
            lang={lang}
            opening={activeOpening}
            initialMode={view}
            allOpenings={openings}
            trainingRecord={trainingRecords[activeOpening.id]}
            prefs={prefs}
            onUpdatePrefs={updatePrefs}
            onCompleteTraining={handleCompleteTraining}
            onSwitchOpening={(op, m) => {
              setSelectedOpeningId(op.id);
              setView(m);
            }}
            onBackHome={() => {
              setView('home');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {view === 'admin' && (
          <AdminCMS
            lang={lang}
            openings={openings}
            banner={banner}
            onSaveOpening={handleSaveOpening}
            onDeleteOpening={handleDeleteOpening}
            onSetFeatured={handleSetFeatured}
            onSaveBanner={handleSaveBanner}
            onImportComplete={handleImportComplete}
            onResetDefaults={handleResetDefaults}
            onBackHome={() => {
              setView('home');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onNotify={notify}
          />
        )}
      </main>

      {/* Minimal Editorial Footer */}
      <footer className="border-t border-white/[0.07] py-7 pb-[max(1.75rem,env(safe-area-inset-bottom))] mt-auto">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#8E867A]">
          <p>{t.brand}</p>
          <div className="flex flex-wrap items-center justify-center gap-5 sm:gap-6">
            <button
              type="button"
              onClick={() => goHomeAndFilter('all')}
              className="py-1 hover:text-[#F4EFE6] transition-colors cursor-pointer"
            >
              {t.nav.repertoire}
            </button>
            <button
              type="button"
              onClick={() => openTrainer(featuredOpening)}
              className="py-1 hover:text-[#F4EFE6] transition-colors cursor-pointer"
            >
              {t.nav.trainer}
            </button>
            <button
              type="button"
              onClick={() => {
                setView('admin');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="py-1 hover:text-[#F4EFE6] transition-colors cursor-pointer"
            >
              {t.nav.manageContent}
            </button>
          </div>
        </div>
      </footer>

      {/* Subtle Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-4 right-4 sm:left-auto sm:right-5 sm:max-w-sm z-50 px-4 py-3 sm:py-2.5 rounded-md border text-xs font-medium text-center sm:text-left shadow-xl animate-fade-up ${
            toast.tone === 'error'
              ? 'bg-[#2A1515] border-[#CF5252]/45 text-[#F0B4B4]'
              : 'bg-[#15241D] border-[#2EA073]/45 text-[#9EE2C4]'
          }`}
        >
          {toast.msg}
        </div>
      )}
    </div>
  );
}
