import React, { useMemo, useState } from 'react';
import { ArrowRight, BookOpen, Search, Target } from 'lucide-react';
import {
  BannerConfig,
  DifficultyLevel,
  EcoFamily,
  ExplorerFilter,
  Language,
  Opening,
  TrainingRecord,
} from '@/src/types/chess';
import { MiniBoardPreview } from '@/src/components/board/MiniBoardPreview';
import { formatMoveListString } from '@/src/services/repository';
import {
  getOpeningDescription,
  getOpeningTitle,
  getOpeningVariations,
  getVariationName,
  TRANSLATIONS,
} from '@/src/i18n/translations';

interface OpeningExplorerProps {
  openings: Opening[];
  banner: BannerConfig;
  trainingRecords: Record<string, TrainingRecord>;
  activeFilter: ExplorerFilter;
  lang: Language;
  onChangeFilter: (f: ExplorerFilter) => void;
  onStudy: (opening: Opening) => void;
  onTrain: (opening: Opening) => void;
}

export const OpeningExplorer: React.FC<OpeningExplorerProps> = ({
  openings,
  banner,
  trainingRecords,
  activeFilter,
  lang,
  onChangeFilter,
  onStudy,
  onTrain,
}) => {
  const t = TRANSLATIONS[lang];
  const [search, setSearch] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyLevel | 'All'>('All');
  const [ecoFilter, setEcoFilter] = useState<EcoFamily | 'All'>('All');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const categoryTabs: Array<{ id: ExplorerFilter; label: string }> = useMemo(
    () => [
      { id: 'all', label: t.filters.allRepertoire },
      { id: 'White', label: t.filters.whiteRepertoire },
      { id: 'Black', label: t.filters.blackDefenses },
      { id: 'Traps', label: t.filters.traps },
      { id: 'Endgames', label: t.filters.endgames },
      { id: 'Beginner', label: t.filters.beginner },
    ],
    [t],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return openings.filter((op) => {
      if (activeFilter === 'White' && op.side !== 'White') return false;
      if (activeFilter === 'Black' && op.side !== 'Black') return false;
      if (activeFilter === 'Traps' && op.category !== 'Tactical Traps') return false;
      if (
        activeFilter === 'Endgames' &&
        op.category !== 'Endgames from Openings'
      ) {
        return false;
      }
      if (activeFilter === 'Beginner' && op.difficulty !== 'Beginner') return false;
      if (difficultyFilter !== 'All' && op.difficulty !== difficultyFilter) return false;
      if (ecoFilter !== 'All' && op.ecoFamily !== ecoFilter && !op.eco.startsWith(ecoFilter)) {
        return false;
      }
      if (q) {
        const varNames = getOpeningVariations(op)
          .map((v) => `${v.name} ${v.nameRu ?? ''} ${v.nameKy ?? ''} ${v.eco ?? ''}`)
          .join(' ');
        const hay = `${op.title} ${op.titleRu ?? ''} ${op.titleKy ?? ''} ${op.eco} ${op.description} ${op.descriptionRu ?? ''} ${op.descriptionKy ?? ''} ${op.category} ${varNames}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [openings, activeFilter, difficultyFilter, ecoFilter, search]);

  const bannerTarget = useMemo(
    () => openings.find((o) => o.id === banner.targetOpeningId) ?? openings[0],
    [openings, banner.targetOpeningId],
  );

  const bannerText = useMemo(() => {
    if (lang === 'en') return banner;
    // Provide clean localized copy for the default seeded banner
    if (banner.headline === 'Master the First Twelve Moves') {
      return {
        ...banner,
        ...t.bannerFallback,
      };
    }
    return banner;
  }, [banner, lang, t]);

  return (
    <section
      id="explorer"
      className="max-w-[1240px] mx-auto px-4 sm:px-8 py-10 sm:py-14 lg:py-20"
    >
      {/* Section Header + Search + Difficulty & ECO Volume Filters */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 sm:gap-6 mb-6 sm:mb-8">
        <div>
          <h2 className="text-2xl sm:text-4xl font-semibold tracking-[-0.02em] text-[#F4EFE6]">
            {t.explorer.title}
          </h2>
          <p className="text-sm sm:text-base text-[#A39B8F] mt-1.5 sm:mt-2 max-w-2xl">
            {t.explorer.subtitle}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 w-full lg:w-auto">
          <div className="relative col-span-2 sm:w-64">
            <Search className="w-4 h-4 text-[#8E867A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.explorer.searchPlaceholder}
              className="w-full min-h-[42px] sm:min-h-0 pl-9 pr-3 py-2 text-base sm:text-sm rounded-md bg-[#14161A] border border-white/[0.1] text-[#F4EFE6] placeholder:text-[#7E766B] focus:outline-none focus:border-[#C9A96E]/60 transition-colors"
            />
          </div>
          <select
            value={ecoFilter}
            onChange={(e) => setEcoFilter(e.target.value as EcoFamily | 'All')}
            aria-label="Filter by ECO volume"
            className="w-full sm:w-auto min-w-0 min-h-[42px] sm:min-h-0 px-2.5 sm:px-3 py-2 text-base sm:text-sm rounded-md bg-[#14161A] border border-white/[0.1] text-[#F4EFE6] focus:outline-none focus:border-[#C9A96E]/60 cursor-pointer"
          >
            <option value="All">{t.filters.allEco}</option>
            {(['C', 'B', 'D', 'E', 'A'] as EcoFamily[]).map((vol) => (
              <option key={vol} value={vol}>
                {t.ecoVolumes[vol]}
              </option>
            ))}
          </select>
          <select
            value={difficultyFilter}
            onChange={(e) =>
              setDifficultyFilter(e.target.value as DifficultyLevel | 'All')
            }
            aria-label="Filter by difficulty"
            className="w-full sm:w-auto min-w-0 min-h-[42px] sm:min-h-0 px-2.5 sm:px-3 py-2 text-base sm:text-sm rounded-md bg-[#14161A] border border-white/[0.1] text-[#F4EFE6] focus:outline-none focus:border-[#C9A96E]/60 cursor-pointer"
          >
            <option value="All">{t.filters.allLevels}</option>
            <option value="Beginner">{t.difficulties.Beginner}</option>
            <option value="Intermediate">{t.difficulties.Intermediate}</option>
            <option value="Advanced">{t.difficulties.Advanced}</option>
          </select>
        </div>
      </div>

      {/* Category Filter Segmented Control + result count */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 mb-6 sm:mb-8">
        <div className="overflow-x-auto no-scrollbar pb-1 -mx-4 px-4 sm:mx-0 sm:px-0">
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#14161A] border border-white/[0.07]">
            {categoryTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangeFilter(tab.id)}
                className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeFilter === tab.id
                    ? 'bg-[#C9A96E] text-[#0D0E10]'
                    : 'text-[#B8B1A5] hover:text-[#F4EFE6] hover:bg-white/[0.05]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
        <span className="text-xs font-mono text-[#9E9689] tabular-nums">
          {t.explorer.showingCount} {filtered.length}/{openings.length}
        </span>
      </div>

      {/* Openings Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-lg border border-white/[0.08] bg-[#14161A] p-12 text-center">
          <p className="text-base text-[#F4EFE6] font-medium mb-1">
            {t.explorer.emptyTitle}
          </p>
          <p className="text-sm text-[#A39B8F] mb-5">
            {t.explorer.emptyDesc}
          </p>
          <button
            type="button"
            onClick={() => {
              onChangeFilter('all');
              setDifficultyFilter('All');
              setEcoFilter('All');
              setSearch('');
            }}
            className="px-4 py-2 text-xs font-medium rounded-md border border-white/[0.15] text-[#F4EFE6] hover:border-[#C9A96E]/55 transition-colors cursor-pointer"
          >
            {t.explorer.resetFilters}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {filtered.map((opening) => {
            const record = trainingRecords[opening.id];
            const showPhoto = Boolean(opening.image && !failedImages[opening.id]);
            const isDue = !record || record.nextReviewAt <= Date.now();
            const movePreview = formatMoveListString(opening.moves, 6);
            const vars = getOpeningVariations(opening);
            const previewVarNames = vars
              .slice(0, 3)
              .map((v) => getVariationName(v, lang))
              .join(' · ');

            return (
              <article
                key={opening.id}
                className="group flex flex-col rounded-lg bg-[#14161A] border border-white/[0.08] overflow-hidden hover:border-[#C9A96E]/40 transition-colors"
              >
                {/* Visual media slot (generated photo or live board preview) */}
                <button
                  type="button"
                  onClick={() => onStudy(opening)}
                  className="relative aspect-[4/3] w-full overflow-hidden bg-[#101216] text-left cursor-pointer"
                  aria-label={getOpeningTitle(opening, lang)}
                >
                  {showPhoto ? (
                    <img
                      src={opening.image}
                      alt={getOpeningTitle(opening, lang)}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [opening.id]: true }))
                      }
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <MiniBoardPreview
                      opening={opening}
                      className="h-full transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#14161A] via-transparent to-transparent opacity-70 pointer-events-none" />
                </button>

                {/* Card content — clean unboxed metadata */}
                <div className="flex flex-col flex-1 p-5">
                  <div className="flex items-center justify-between gap-2 text-xs font-mono text-[#A39B8F] mb-2">
                    <span className="truncate">
                      {opening.eco} · {t.sides[opening.side]} ·{' '}
                      {t.difficulties[opening.difficulty]}
                    </span>
                    {opening.featured && (
                      <span className="text-[#C9A96E] shrink-0">
                        {t.explorer.featured}
                      </span>
                    )}
                  </div>

                  <h3 className="text-xl font-semibold text-[#F4EFE6] tracking-[-0.01em] mb-1.5">
                    {getOpeningTitle(opening, lang)}
                  </h3>

                  <p className="text-xs font-mono text-[#8E867A] mb-2 truncate tabular-nums">
                    {movePreview}
                  </p>

                  <p className="text-sm text-[#B8B1A5] leading-relaxed line-clamp-2 mb-3">
                    {getOpeningDescription(opening, lang)}
                  </p>

                  {/* Starting variations list preview (quiet unboxed text) */}
                  <p className="text-[11px] text-[#9E9689] leading-snug mb-4 line-clamp-1">
                    {previewVarNames}
                    {vars.length > 3 ? ` +${vars.length - 3}` : ''}
                  </p>

                  {/* Unboxed progress / review line */}
                  <div className="mt-auto pt-3.5 border-t border-white/[0.07] flex items-center justify-between gap-3 text-xs text-[#9E9689] mb-4">
                    <span className="tabular-nums">
                      {vars.length} {t.explorer.lines} · {opening.moves.length}{' '}
                      {t.explorer.plies}
                    </span>
                    <span className="font-mono tabular-nums text-[#C9A96E]">
                      {record
                        ? `${record.bestAccuracy}% ${t.explorer.bestLabel}${
                            isDue ? ` · ${t.explorer.dueLabel}` : ''
                          }`
                        : t.explorer.newLabel}
                    </span>
                  </div>

                  {/* Direct actions */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => onStudy(opening)}
                      className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3 py-2.5 rounded-md border border-white/[0.12] text-xs font-medium text-[#F4EFE6] hover:border-[#C9A96E]/55 hover:text-[#DFC490] transition-colors cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{t.explorer.study}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onTrain(opening)}
                      className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3 py-2.5 rounded-md bg-[#C9A96E] text-[#0D0E10] text-xs font-semibold hover:bg-[#DFC490] transition-colors cursor-pointer"
                    >
                      <Target className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{t.explorer.train}</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Editable Seasonal / Promotional Banner */}
      {banner.enabled && bannerTarget && (
        <div className="mt-10 sm:mt-16 relative rounded-xl overflow-hidden border border-[#C9A96E]/25 bg-[#14161A]">
          <div className="absolute inset-0">
            <img
              src={banner.image}
              alt={bannerText.headline}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover opacity-38"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0D0E10] via-[#0D0E10]/85 to-[#0D0E10]/45" />
          </div>
          <div className="relative p-5 sm:p-10 lg:p-12 max-w-2xl">
            <p className="text-xs font-mono text-[#C9A96E] tracking-[0.12em] uppercase mb-2.5">
              {bannerText.label}
            </p>
            <h3 className="text-xl sm:text-3xl font-semibold text-[#F4EFE6] tracking-[-0.02em] mb-3">
              {bannerText.headline}
            </h3>
            <p className="text-sm sm:text-base text-[#C4BCB0] leading-relaxed mb-5 sm:mb-6">
              {bannerText.subtext}
            </p>
            <button
              type="button"
              onClick={() => onStudy(bannerTarget)}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 sm:py-2.5 rounded-md bg-[#C9A96E] text-[#0D0E10] text-sm font-semibold hover:bg-[#DFC490] transition-colors cursor-pointer"
            >
              {bannerText.ctaText}
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
