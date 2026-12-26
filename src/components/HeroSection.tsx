import React, { useEffect, useMemo, useState } from 'react';
import { Chess } from 'chess.js';
import { ArrowRight, Play, Pause } from 'lucide-react';
import {
  BoardTheme,
  ExplorerFilter,
  Language,
  Opening,
  TrainingRecord,
} from '@/src/types/chess';
import { HERO_SALON_IMAGE } from '@/src/data/seedOpenings';
import { Board2D } from '@/src/components/board/Board2D';
import {
  getOpeningTitle,
  TRANSLATIONS,
} from '@/src/i18n/translations';

interface HeroSectionProps {
  featuredOpening: Opening;
  openingsCount: number;
  variationsCount: number;
  trainingRecords: Record<string, TrainingRecord>;
  boardTheme: BoardTheme;
  activeFilter: ExplorerFilter;
  lang: Language;
  onSelectFilter: (filter: ExplorerFilter) => void;
  onStartTraining: (opening: Opening) => void;
  onStudyOpening: (opening: Opening) => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  featuredOpening,
  openingsCount,
  variationsCount,
  trainingRecords,
  boardTheme,
  activeFilter,
  lang,
  onSelectFilter,
  onStartTraining,
  onStudyOpening,
}) => {
  const t = TRANSLATIONS[lang];
  const [ply, setPly] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [imgFailed, setImgFailed] = useState(false);

  const filterOptions: Array<{ id: ExplorerFilter; label: string }> = useMemo(
    () => [
      { id: 'all', label: t.filters.allLines },
      { id: 'White', label: t.filters.white },
      { id: 'Black', label: t.filters.black },
      { id: 'Traps', label: t.filters.traps },
      { id: 'Beginner', label: t.filters.beginner },
    ],
    [t],
  );

  // Auto-play the featured opening smoothly in the hero showcase
  useEffect(() => {
    setPly(0);
  }, [featuredOpening.id]);

  useEffect(() => {
    if (!playing) return;
    const total = featuredOpening.moves.length;
    if (total === 0) return;
    const delay = ply >= total ? 2200 : 1250;
    const timer = window.setTimeout(() => {
      setPly((prev) => (prev >= total ? 0 : prev + 1));
    }, delay);
    return () => window.clearTimeout(timer);
  }, [playing, ply, featuredOpening.moves.length]);

  const { fen, lastMove, currentMoveNode } = useMemo(() => {
    const chess = new Chess();
    let lm: { from: string; to: string } | null = null;
    for (let i = 0; i < Math.min(ply, featuredOpening.moves.length); i++) {
      const m = chess.move(featuredOpening.moves[i].san);
      if (m) lm = { from: m.from, to: m.to };
    }
    return {
      fen: chess.fen(),
      lastMove: lm,
      currentMoveNode: ply > 0 ? featuredOpening.moves[ply - 1] : null,
    };
  }, [featuredOpening, ply]);

  // Compute honest stats strictly from real local data
  const stats = useMemo(() => {
    const records = Object.values(trainingRecords);
    const totalAttempts = records.reduce((s, r) => s + r.totalAttempts, 0);
    const totalCorrect = records.reduce((s, r) => s + r.correctAttempts, 0);
    const accuracy =
      totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : null;
    const masteredCount = records.filter((r) => r.bestAccuracy >= 90).length;
    return {
      accuracy,
      masteredCount,
    };
  }, [trainingRecords]);

  const featuredTitle = getOpeningTitle(featuredOpening, lang);

  return (
    <section className="relative overflow-hidden border-b border-white/[0.07]">
      {/* Full-bleed luxury chess club backdrop with measured dark scrim */}
      <div className="absolute inset-0">
        {!imgFailed ? (
          <img
            src={HERO_SALON_IMAGE}
            alt={t.brand}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover opacity-35"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-[#191612] via-[#0D0E10] to-[#12151B]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-[#0D0E10] via-[#0D0E10]/88 to-[#0D0E10]/72" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0D0E10] via-transparent to-[#0D0E10]/60" />
      </div>

      <div className="relative max-w-[1240px] mx-auto px-4 sm:px-8 pt-7 pb-8 lg:pt-16 lg:pb-14">
        {/* Balanced 2-column hero split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-12 items-stretch">
          {/* Left editorial column */}
          <div className="lg:col-span-7 flex flex-col justify-center min-w-0">
            <p className="text-[11px] sm:text-xs font-mono text-[#C9A96E] tracking-[0.14em] uppercase mb-3 sm:mb-4">
              {t.hero.eyebrow}
            </p>

            <h1 className="text-[clamp(1.85rem,4.4vw,3.8rem)] font-semibold leading-[1.08] tracking-[-0.025em] text-[#F4EFE6] max-w-xl mb-4 sm:mb-5">
              {t.hero.headline}
            </h1>

            <p className="text-sm sm:text-[17px] leading-[1.6] sm:leading-[1.65] text-[#C4BCB0] max-w-xl mb-6 sm:mb-7">
              {t.hero.subtext}
            </p>

            {/* Primary & secondary CTAs */}
            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 mb-6 sm:mb-8">
              <button
                type="button"
                onClick={() => onStartTraining(featuredOpening)}
                className="inline-flex items-center justify-center gap-2 px-5 sm:px-6 py-3 rounded-md bg-[#C9A96E] text-[#0D0E10] text-sm font-semibold hover:bg-[#DFC490] transition-colors text-center sm:whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.nav.startTraining}
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
              <button
                type="button"
                onClick={() => onStudyOpening(featuredOpening)}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-md border border-white/[0.15] bg-[#16181D]/70 text-[#F4EFE6] text-sm font-medium hover:border-[#C9A96E]/55 hover:text-[#DFC490] transition-colors text-center sm:whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.hero.explorePrefix} {featuredTitle}
              </button>
            </div>

            {/* Interactive quick filter buttons */}
            <div>
              <span className="block text-[12px] text-[#8E867A] mb-2">
                {t.hero.filterPrompt}
              </span>
              <div className="overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0">
                <div className="inline-flex items-center gap-1.5 p-1 rounded-lg bg-[#14161A]/90 border border-white/[0.08]">
                  {filterOptions.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        onSelectFilter(opt.id);
                        document
                          .getElementById('explorer')
                          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }}
                      className={`px-3.5 py-2 sm:py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        activeFilter === opt.id
                          ? 'bg-[#C9A96E] text-[#0D0E10]'
                          : 'text-[#CFC8BC] hover:text-[#F4EFE6] hover:bg-white/[0.06]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Right live animated opening preview column */}
          <div className="lg:col-span-5 flex flex-col justify-center">
            <div className="rounded-xl bg-[#14161A]/85 border border-white/[0.1] p-4 sm:p-5 shadow-[0_28px_80px_rgba(0,0,0,0.65)]">
              <div className="flex items-center justify-between gap-4 mb-3">
                <div className="min-w-0">
                  <h2 className="text-sm font-semibold text-[#F4EFE6] truncate">
                    {featuredTitle}
                  </h2>
                  <p className="text-xs font-mono text-[#A39B8F] tabular-nums">
                    {featuredOpening.eco} · {t.sides[featuredOpening.side]} ·{' '}
                    {t.difficulties[featuredOpening.difficulty]}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPlaying((v) => !v)}
                  aria-label={playing ? t.hero.pause : t.hero.play}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-white/[0.12] text-xs text-[#CFC8BC] hover:text-[#F4EFE6] hover:border-[#C9A96E]/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {playing ? (
                    <>
                      <Pause className="w-3.5 h-3.5" />
                      {t.hero.pause}
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" />
                      {t.hero.play}
                    </>
                  )}
                </button>
              </div>

              <Board2D
                fen={fen}
                orientation={featuredOpening.side === 'Black' ? 'black' : 'white'}
                theme={boardTheme}
                lastMove={lastMove}
                arrows={currentMoveNode?.arrows ?? []}
                showArrows
                showCoordinates={false}
                interactive={false}
                className="w-full"
              />

              <div className="mt-3 pt-3 border-t border-white/[0.07] flex items-start justify-between gap-3 min-h-[44px]">
                <div className="min-w-0">
                  <span className="font-mono text-xs text-[#C9A96E] tabular-nums mr-2">
                    {ply > 0
                      ? `${Math.ceil(ply / 2)}${ply % 2 === 1 ? '.' : '...'} ${currentMoveNode?.san}`
                      : t.hero.start}
                  </span>
                  <span className="text-xs text-[#B5AEA2] leading-snug">
                    {currentMoveNode?.ideaTag ?? t.hero.startingPosition}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onStudyOpening(featuredOpening)}
                  className="text-xs font-medium text-[#DFC490] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {t.hero.openLine}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Clean 4-column repertoire status strip below hero split */}
        <div className="mt-7 sm:mt-10 pt-5 sm:pt-6 border-t border-white/[0.08] grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6">
          <div>
            <p className="text-2xl font-mono font-semibold text-[#F4EFE6] tabular-nums">
              {openingsCount}
            </p>
            <p className="text-xs text-[#9E9689] mt-0.5">{t.hero.stats.openings}</p>
          </div>
          <div>
            <p className="text-2xl font-mono font-semibold text-[#F4EFE6] tabular-nums">
              {variationsCount}
            </p>
            <p className="text-xs text-[#9E9689] mt-0.5">{t.hero.stats.variations}</p>
          </div>
          <div>
            <p className="text-2xl font-mono font-semibold text-[#F4EFE6] tabular-nums">
              {stats.accuracy !== null ? `${stats.accuracy}%` : '—'}
            </p>
            <p className="text-xs text-[#9E9689] mt-0.5">{t.hero.stats.accuracy}</p>
          </div>
          <div>
            <p className="text-2xl font-mono font-semibold text-[#F4EFE6] tabular-nums">
              {stats.masteredCount}
            </p>
            <p className="text-xs text-[#9E9689] mt-0.5">{t.hero.stats.mastered}</p>
          </div>
        </div>
      </div>
    </section>
  );
};
