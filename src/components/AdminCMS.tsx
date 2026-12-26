import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Download,
  Edit3,
  Lock,
  Plus,
  RotateCcw,
  Star,
  Trash2,
  Unlock,
  Upload,
} from 'lucide-react';
import {
  BannerConfig,
  DifficultyLevel,
  Language,
  MoveNode,
  Opening,
  OpeningCategory,
  OpeningSide,
} from '@/src/types/chess';
import {
  formatMoveListString,
  openingRepository,
} from '@/src/services/repository';
import {
  TRANSLATIONS,
  getOpeningTitle,
  getOpeningVariations,
} from '@/src/i18n/translations';

interface AdminCMSProps {
  lang: Language;
  openings: Opening[];
  banner: BannerConfig;
  onSaveOpening: (opening: Opening) => void;
  onDeleteOpening: (id: string) => void;
  onSetFeatured: (id: string) => void;
  onSaveBanner: (banner: BannerConfig) => void;
  onImportComplete: () => void;
  onResetDefaults: () => void;
  onBackHome: () => void;
  onNotify: (msg: string, tone?: 'success' | 'error') => void;
}

const EMPTY_OPENING = (): Opening => ({
  id: `custom-${Date.now()}`,
  title: 'New Custom Opening',
  eco: 'A00',
  side: 'White',
  category: 'White Repertoire',
  difficulty: 'Beginner',
  featured: false,
  description: '',
  keyPlans: ['Control the center.', 'Develop minor pieces actively.'],
  pawnStructure: '',
  moves: [
    {
      san: 'e4',
      ideaTag: 'Center',
      evalTag: '+0.2',
      explanation: 'Claims central space immediately.',
    },
    {
      san: 'e5',
      ideaTag: 'Reply',
      evalTag: '+0.2',
      explanation: 'Mirrors the central claim.',
    },
  ],
  updatedAt: new Date().toISOString().slice(0, 10),
});

export const AdminCMS: React.FC<AdminCMSProps> = ({
  lang,
  openings,
  banner,
  onSaveOpening,
  onDeleteOpening,
  onSetFeatured,
  onSaveBanner,
  onImportComplete,
  onResetDefaults,
  onBackHome,
  onNotify,
}) => {
  const t = TRANSLATIONS[lang].admin;
  const tSides = TRANSLATIONS[lang].sides;
  const tDiff = TRANSLATIONS[lang].difficulties;
  const tCat = TRANSLATIONS[lang].categories;
  const [unlocked, setUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [activeTab, setActiveTab] = useState<'openings' | 'banner' | 'backup'>(
    'openings',
  );

  // Opening editor state
  const [editing, setEditing] = useState<Opening | null>(null);
  const [plansText, setPlansText] = useState('');
  const [pgnInput, setPgnInput] = useState('');
  const [pgnStatus, setPgnStatus] = useState<{ ok: boolean; msg: string } | null>(
    null,
  );
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  // Banner editor state
  const [bannerDraft, setBannerDraft] = useState<BannerConfig>(banner);

  // Backup import state
  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const expectedPin = useMemo(() => openingRepository.getAdminPin(), []);

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() === expectedPin) {
      setUnlocked(true);
      setPinError('');
    } else {
      setPinError(t.pinError);
    }
  };

  const openEditor = (op: Opening) => {
    const clone: Opening = {
      ...op,
      keyPlans: [...op.keyPlans],
      moves: op.moves.map((m) => ({ ...m })),
    };
    setEditing(clone);
    setPlansText(clone.keyPlans.join('\n'));
    setPgnInput(formatMoveListString(clone.moves));
    setPgnStatus(null);
  };

  const handleParsePgn = () => {
    const res = openingRepository.parsePgnToMoves(pgnInput);
    if (!res.ok || !res.moves) {
      setPgnStatus({ ok: false, msg: res.error ?? 'Could not parse PGN.' });
      return;
    }
    // Preserve existing coaching notes for matching ply positions
    setEditing((prev) => {
      if (!prev) return prev;
      const mergedMoves: MoveNode[] = res.moves!.map((m, idx) => {
        const existing = prev.moves[idx];
        if (existing && existing.san === m.san) {
          return existing;
        }
        return m;
      });
      return { ...prev, moves: mergedMoves };
    });
    setPgnStatus({
      ok: true,
      msg: `Validated ${res.moves.length} legal plies with chess.js.`,
    });
  };

  const handleSaveEditor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    if (!editing.title.trim()) {
      onNotify('Please enter an opening title.', 'error');
      return;
    }
    if (editing.moves.length === 0) {
      onNotify('Add at least one legal move before saving.', 'error');
      return;
    }
    const cleanOpening: Opening = {
      ...editing,
      title: editing.title.trim(),
      eco: editing.eco.trim().toUpperCase() || 'A00',
      description: editing.description.trim(),
      pawnStructure: editing.pawnStructure.trim(),
      keyPlans: plansText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
    };
    onSaveOpening(cleanOpening);
    setEditing(null);
    onNotify(`Saved "${cleanOpening.title}".`, 'success');
  };

  const handleDownloadJson = () => {
    const data = openingRepository.exportBackup();
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chess-openings-academy-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Backup JSON downloaded.', 'success');
  };

  const handleDownloadPgn = (opening: Opening) => {
    try {
      const pgn = openingRepository.exportOpeningPgn(opening);
      const blob = new Blob([pgn], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${opening.id}.pgn`;
      a.click();
      URL.revokeObjectURL(url);
      onNotify(`Exported ${opening.title} as PGN.`, 'success');
    } catch {
      onNotify('Could not export PGN for this opening.', 'error');
    }
  };

  const handleImportJson = () => {
    setImportError('');
    const res = openingRepository.importBackup(importText);
    if (!res.ok) {
      setImportError(res.error ?? 'Invalid JSON backup.');
      return;
    }
    setImportText('');
    onImportComplete();
    onNotify('Backup imported and validated successfully.', 'success');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? '');
      if (file.name.toLowerCase().endsWith('.pgn')) {
        const parsed = openingRepository.parsePgnToMoves(text);
        if (!parsed.ok || !parsed.moves) {
          setImportError(parsed.error ?? 'Invalid PGN file.');
          return;
        }
        const newOp = EMPTY_OPENING();
        newOp.title = file.name.replace(/\.pgn$/i, '');
        newOp.moves = parsed.moves;
        onSaveOpening(newOp);
        onNotify(`Imported "${newOp.title}" from PGN.`, 'success');
      } else {
        setImportText(text);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const updateMoveField = (
    idx: number,
    field: keyof MoveNode,
    value: string,
  ) => {
    setEditing((prev) => {
      if (!prev) return prev;
      const nextMoves = prev.moves.map((m, i) =>
        i === idx ? { ...m, [field]: value } : m,
      );
      return { ...prev, moves: nextMoves };
    });
  };

  if (!unlocked) {
    return (
      <div className="max-w-md mx-auto px-4 sm:px-5 py-12 sm:py-20">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 text-xs text-[#A39B8F] hover:text-[#DFC490] mb-8 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          {t.backToAcademy}
        </button>

        <div className="rounded-xl bg-[#14161A] border border-white/[0.1] p-7">
          <div className="w-10 h-10 rounded-lg bg-[#C9A96E]/15 flex items-center justify-center text-[#C9A96E] mb-4">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="text-xl font-semibold text-[#F4EFE6] mb-1.5">
            {t.unlockTitle}
          </h1>
          <p className="text-sm text-[#A39B8F] leading-relaxed mb-6">
            {t.unlockDesc}
          </p>

          <form onSubmit={handleUnlock} className="space-y-4">
            <div>
              <label
                htmlFor="admin-pin"
                className="block text-xs text-[#CFC8BC] mb-1.5"
              >
                {t.pinLabel} (<span className="font-mono text-[#C9A96E]">{t.demoDefault}</span>)
              </label>
              <input
                id="admin-pin"
                type="password"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder={t.pinPlaceholder}
                className="w-full px-3.5 py-2.5 rounded-md bg-[#0D0E10] border border-white/[0.12] text-base sm:text-sm font-mono text-[#F4EFE6] focus:outline-none focus:border-[#C9A96E]"
              />
              {pinError && (
                <p className="text-xs text-[#E07676] mt-1.5">{pinError}</p>
              )}
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="submit"
                className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 rounded-md bg-[#C9A96E] text-[#0D0E10] text-sm font-semibold hover:bg-[#DFC490] transition-colors cursor-pointer"
              >
                <Unlock className="w-4 h-4" />
                {t.unlockBtn}
              </button>
              <button
                type="button"
                onClick={() => {
                  setUnlocked(true);
                  setPinError('');
                }}
                className="px-4 py-2.5 rounded-md border border-white/[0.12] text-xs font-medium text-[#CFC8BC] hover:text-[#F4EFE6] cursor-pointer"
              >
                {t.quickDemo}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-8 py-6 sm:py-8 lg:py-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 sm:pb-6 mb-6 sm:mb-8 border-b border-white/[0.08]">
        <div>
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 text-xs text-[#A39B8F] hover:text-[#DFC490] mb-2 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {t.backToAcademy}
          </button>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#F4EFE6]">
            {t.title}
          </h1>
          <p className="text-sm text-[#A39B8F] mt-1">
            {t.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setUnlocked(false)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-white/[0.12] text-xs text-[#CFC8BC] hover:text-[#F4EFE6] self-start sm:self-center cursor-pointer"
        >
          <Lock className="w-3.5 h-3.5" />
          {t.lock}
        </button>
      </div>

      {/* CMS Tabs */}
      <div className="overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 mb-6 sm:mb-8">
        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#14161A] border border-white/[0.08]">
          {(
            [
              { id: 'openings', label: t.tabOpenings },
              { id: 'banner', label: t.tabBanner },
              { id: 'backup', label: t.tabBackup },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                setEditing(null);
              }}
              className={`px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-[#C9A96E] text-[#0D0E10]'
                  : 'text-[#B8B1A5] hover:text-[#F4EFE6]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: OPENINGS MANAGER */}
      {activeTab === 'openings' && !editing && (
        <div>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <p className="text-sm text-[#A39B8F] tabular-nums">
              {openings.length} {t.storedCount}
            </p>
            <button
              type="button"
              onClick={() => openEditor(EMPTY_OPENING())}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 sm:py-2 rounded-md bg-[#C9A96E] text-[#0D0E10] text-xs font-semibold hover:bg-[#DFC490] transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {t.newOpening}
            </button>
          </div>

          <div className="rounded-lg border border-white/[0.08] bg-[#14161A] overflow-x-auto no-scrollbar">
            <table className="w-full min-w-[600px] text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] text-xs text-[#9E9689]">
                  <th className="py-3 px-4 font-medium">{t.colOpening}</th>
                  <th className="py-3 px-4 font-medium">{t.colEco}</th>
                  <th className="py-3 px-4 font-medium">{t.colSide}</th>
                  <th className="py-3 px-4 font-medium">{t.colLevel}</th>
                  <th className="py-3 px-4 font-medium">{t.colMoves}</th>
                  <th className="py-3 px-4 font-medium text-right">{t.colActions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-sm">
                {openings.map((op) => {
                  const displayTitle = getOpeningTitle(op, lang);
                  const varCount = getOpeningVariations(op).length;
                  return (
                  <tr key={op.id} className="hover:bg-white/[0.02]">
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-[#F4EFE6]">{displayTitle}</p>
                      <p className="text-xs text-[#8E867A]">
                        {tCat[op.category]} · {varCount} {TRANSLATIONS[lang].explorer.lines}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-[#C9A96E]">
                      {op.eco}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#CFC8BC]">
                      {tSides[op.side]}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#CFC8BC]">
                      {tDiff[op.difficulty]}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-[#A39B8F] tabular-nums">
                      {op.moves.length}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => onSetFeatured(op.id)}
                          title="Set as featured opening"
                          className={`p-1.5 rounded border transition-colors cursor-pointer ${
                            op.featured
                              ? 'border-[#C9A96E]/60 text-[#C9A96E] bg-[#C9A96E]/10'
                              : 'border-white/[0.08] text-[#8E867A] hover:text-[#F4EFE6]'
                          }`}
                        >
                          <Star className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownloadPgn(op)}
                          title="Export PGN"
                          className="p-1.5 rounded border border-white/[0.08] text-[#A39B8F] hover:text-[#F4EFE6] cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditor(op)}
                          title="Edit opening"
                          className="p-1.5 rounded border border-white/[0.08] text-[#CFC8BC] hover:text-[#DFC490] hover:border-[#C9A96E]/50 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        {confirmDeleteId === op.id ? (
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteOpening(op.id);
                              setConfirmDeleteId(null);
                              onNotify(`Deleted "${displayTitle}".`, 'success');
                            }}
                            className="px-2 py-1 rounded bg-[#CF5252] text-white text-xs font-medium cursor-pointer"
                          >
                            {t.confirm}
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={openings.length <= 1}
                            onClick={() => setConfirmDeleteId(op.id)}
                            title="Delete opening"
                            className="p-1.5 rounded border border-white/[0.08] text-[#A39B8F] hover:text-[#E07676] disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* OPENING EDITOR FORM */}
      {activeTab === 'openings' && editing && (
        <form onSubmit={handleSaveEditor} className="space-y-6 max-w-4xl">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-xl font-semibold text-[#F4EFE6]">
              Editing: {editing.title || 'Untitled'}
            </h2>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="text-xs text-[#A39B8F] hover:text-[#F4EFE6] cursor-pointer"
            >
              {t.cancel}
            </button>
          </div>

          <div className="rounded-lg bg-[#14161A] border border-white/[0.08] p-6 grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="sm:col-span-2">
              <label className="block text-xs text-[#A39B8F] mb-1.5">
                Opening Title
              </label>
              <input
                type="text"
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-md bg-[#0D0E10] border border-white/[0.12] text-sm text-[#F4EFE6] focus:outline-none focus:border-[#C9A96E]"
                required
              />
            </div>

            <div>
              <label className="block text-xs text-[#A39B8F] mb-1.5">
                ECO Code
              </label>
              <input
                type="text"
                value={editing.eco}
                onChange={(e) => setEditing({ ...editing, eco: e.target.value })}
                placeholder="C50"
                className="w-full px-3.5 py-2.5 rounded-md bg-[#0D0E10] border border-white/[0.12] text-sm font-mono text-[#F4EFE6] focus:outline-none focus:border-[#C9A96E]"
              />
            </div>

            <div>
              <label className="block text-xs text-[#A39B8F] mb-1.5">
                Side
              </label>
              <select
                value={editing.side}
                onChange={(e) =>
                  setEditing({ ...editing, side: e.target.value as OpeningSide })
                }
                className="w-full px-3.5 py-2.5 rounded-md bg-[#0D0E10] border border-white/[0.12] text-sm text-[#F4EFE6] focus:outline-none focus:border-[#C9A96E]"
              >
                <option value="White">White</option>
                <option value="Black">Black</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-[#A39B8F] mb-1.5">
                Category
              </label>
              <select
                value={editing.category}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    category: e.target.value as OpeningCategory,
                  })
                }
                className="w-full px-3.5 py-2.5 rounded-md bg-[#0D0E10] border border-white/[0.12] text-sm text-[#F4EFE6] focus:outline-none focus:border-[#C9A96E]"
              >
                <option value="White Repertoire">White Repertoire</option>
                <option value="Black Defenses">Black Defenses</option>
                <option value="Tactical Traps">Tactical Traps</option>
                <option value="Endgames from Openings">Endgames from Openings</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-[#A39B8F] mb-1.5">
                Difficulty
              </label>
              <select
                value={editing.difficulty}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    difficulty: e.target.value as DifficultyLevel,
                  })
                }
                className="w-full px-3.5 py-2.5 rounded-md bg-[#0D0E10] border border-white/[0.12] text-sm text-[#F4EFE6] focus:outline-none focus:border-[#C9A96E]"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs text-[#A39B8F] mb-1.5">
                Description
              </label>
              <textarea
                rows={2}
                value={editing.description}
                onChange={(e) =>
                  setEditing({ ...editing, description: e.target.value })
                }
                className="w-full px-3.5 py-2.5 rounded-md bg-[#0D0E10] border border-white/[0.12] text-sm text-[#F4EFE6] focus:outline-none focus:border-[#C9A96E]"
              />
            </div>

            <div>
              <label className="block text-xs text-[#A39B8F] mb-1.5">
                Key Plans (one per line)
              </label>
              <textarea
                rows={3}
                value={plansText}
                onChange={(e) => setPlansText(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-md bg-[#0D0E10] border border-white/[0.12] text-sm text-[#F4EFE6] focus:outline-none focus:border-[#C9A96E]"
              />
            </div>

            <div>
              <label className="block text-xs text-[#A39B8F] mb-1.5">
                Pawn Structure Notes
              </label>
              <textarea
                rows={3}
                value={editing.pawnStructure}
                onChange={(e) =>
                  setEditing({ ...editing, pawnStructure: e.target.value })
                }
                className="w-full px-3.5 py-2.5 rounded-md bg-[#0D0E10] border border-white/[0.12] text-sm text-[#F4EFE6] focus:outline-none focus:border-[#C9A96E]"
              />
            </div>
          </div>

          {/* PGN Move List Parser */}
          <div className="rounded-lg bg-[#14161A] border border-white/[0.08] p-6">
            <h3 className="text-sm font-semibold text-[#F4EFE6] mb-1">
              PGN / Move Sequence
            </h3>
            <p className="text-xs text-[#A39B8F] mb-3">
              Paste a move sequence (e.g. <span className="font-mono">1. e4 e5 2. Nf3 Nc6 3. Bc4</span>) and parse to validate legality.
            </p>
            <textarea
              rows={2}
              value={pgnInput}
              onChange={(e) => setPgnInput(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-md bg-[#0D0E10] border border-white/[0.12] text-sm font-mono text-[#F4EFE6] focus:outline-none focus:border-[#C9A96E]"
            />
            <div className="flex flex-wrap items-center gap-3 mt-3">
              <button
                type="button"
                onClick={handleParsePgn}
                className="px-4 py-2 rounded-md border border-[#C9A96E]/50 text-xs font-medium text-[#DFC490] hover:bg-[#C9A96E]/10 transition-colors cursor-pointer"
              >
                Parse & Load Moves
              </button>
              {pgnStatus && (
                <span
                  className={`text-xs ${
                    pgnStatus.ok ? 'text-[#5FD0A2]' : 'text-[#E07676]'
                  }`}
                >
                  {pgnStatus.msg}
                </span>
              )}
            </div>
          </div>

          {/* Per-Move Coaching Notes & Trap Warnings */}
          <div className="rounded-lg bg-[#14161A] border border-white/[0.08] p-6">
            <h3 className="text-sm font-semibold text-[#F4EFE6] mb-4">
              Per-Move Coaching Notes ({editing.moves.length} plies)
            </h3>
            <div className="space-y-4 max-h-[420px] overflow-y-auto pr-1">
              {editing.moves.map((m, idx) => (
                <div
                  key={`${m.san}-${idx}`}
                  className="p-4 rounded-md bg-[#0D0E10] border border-white/[0.07] space-y-3"
                >
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-mono text-sm font-semibold text-[#C9A96E] w-20">
                      {Math.floor(idx / 2) + 1}
                      {idx % 2 === 0 ? '.' : '...'} {m.san}
                    </span>
                    <input
                      type="text"
                      value={m.ideaTag ?? ''}
                      onChange={(e) =>
                        updateMoveField(idx, 'ideaTag', e.target.value)
                      }
                      placeholder="Idea tag (e.g. Center Claim)"
                      className="flex-1 min-w-[140px] px-2.5 py-1.5 rounded bg-[#14161A] border border-white/[0.1] text-xs text-[#F4EFE6] focus:outline-none focus:border-[#C9A96E]"
                    />
                    <input
                      type="text"
                      value={m.evalTag ?? ''}
                      onChange={(e) =>
                        updateMoveField(idx, 'evalTag', e.target.value)
                      }
                      placeholder="Eval (+0.3)"
                      className="w-24 px-2.5 py-1.5 rounded bg-[#14161A] border border-white/[0.1] text-xs font-mono text-[#F4EFE6] focus:outline-none focus:border-[#C9A96E]"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={m.explanation}
                    onChange={(e) =>
                      updateMoveField(idx, 'explanation', e.target.value)
                    }
                    placeholder="Strategic explanation for this move..."
                    className="w-full px-2.5 py-1.5 rounded bg-[#14161A] border border-white/[0.1] text-xs text-[#CFC8BC] focus:outline-none focus:border-[#C9A96E]"
                  />
                  <input
                    type="text"
                    value={m.trapWarning ?? ''}
                    onChange={(e) =>
                      updateMoveField(idx, 'trapWarning', e.target.value)
                    }
                    placeholder="Optional trap warning..."
                    className="w-full px-2.5 py-1.5 rounded bg-[#14161A] border border-[#CF5252]/25 text-xs text-[#E8C4C4] placeholder:text-[#7E6969] focus:outline-none focus:border-[#CF5252]/60"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-6 py-3 sm:py-2.5 rounded-md bg-[#C9A96E] text-[#0D0E10] text-sm font-semibold hover:bg-[#DFC490] transition-colors cursor-pointer"
            >
              <Check className="w-4 h-4" />
              {t.saveOpening}
            </button>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="flex-1 sm:flex-initial px-5 py-3 sm:py-2.5 rounded-md border border-white/[0.12] text-sm text-[#CFC8BC] hover:text-[#F4EFE6] cursor-pointer"
            >
              {t.cancel}
            </button>
          </div>
        </form>
      )}

      {/* TAB 2: SEASONAL BANNER */}
      {activeTab === 'banner' && (
        <div className="max-w-2xl rounded-lg bg-[#14161A] border border-white/[0.08] p-6 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-[#F4EFE6]">
                Seasonal Study Banner
              </h2>
              <p className="text-xs text-[#A39B8F]">
                Displayed beneath the Opening Explorer grid.
              </p>
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-[#CFC8BC] cursor-pointer">
              <input
                type="checkbox"
                checked={bannerDraft.enabled}
                onChange={(e) =>
                  setBannerDraft({ ...bannerDraft, enabled: e.target.checked })
                }
                className="accent-[#C9A96E]"
              />
              {t.visible}
            </label>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs text-[#A39B8F] mb-1.5">
                Season Label
              </label>
              <input
                type="text"
                value={bannerDraft.label}
                onChange={(e) =>
                  setBannerDraft({ ...bannerDraft, label: e.target.value })
                }
                className="w-full px-3.5 py-2.5 rounded-md bg-[#0D0E10] border border-white/[0.12] text-sm text-[#F4EFE6]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#A39B8F] mb-1.5">
                Headline
              </label>
              <input
                type="text"
                value={bannerDraft.headline}
                onChange={(e) =>
                  setBannerDraft({ ...bannerDraft, headline: e.target.value })
                }
                className="w-full px-3.5 py-2.5 rounded-md bg-[#0D0E10] border border-white/[0.12] text-sm text-[#F4EFE6]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#A39B8F] mb-1.5">
                Subtext
              </label>
              <textarea
                rows={3}
                value={bannerDraft.subtext}
                onChange={(e) =>
                  setBannerDraft({ ...bannerDraft, subtext: e.target.value })
                }
                className="w-full px-3.5 py-2.5 rounded-md bg-[#0D0E10] border border-white/[0.12] text-sm text-[#F4EFE6]"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-[#A39B8F] mb-1.5">
                  CTA Button Text
                </label>
                <input
                  type="text"
                  value={bannerDraft.ctaText}
                  onChange={(e) =>
                    setBannerDraft({ ...bannerDraft, ctaText: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-md bg-[#0D0E10] border border-white/[0.12] text-sm text-[#F4EFE6]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#A39B8F] mb-1.5">
                  Linked Opening
                </label>
                <select
                  value={bannerDraft.targetOpeningId}
                  onChange={(e) =>
                    setBannerDraft({
                      ...bannerDraft,
                      targetOpeningId: e.target.value,
                    })
                  }
                  className="w-full px-3.5 py-2.5 rounded-md bg-[#0D0E10] border border-white/[0.12] text-sm text-[#F4EFE6]"
                >
                  {openings.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.title} ({o.eco})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              onSaveBanner(bannerDraft);
              onNotify('Seasonal banner updated.', 'success');
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#C9A96E] text-[#0D0E10] text-sm font-semibold hover:bg-[#DFC490] transition-colors cursor-pointer"
          >
            <Check className="w-4 h-4" />
            {t.saveBanner}
          </button>
        </div>
      )}

      {/* TAB 3: IMPORT / EXPORT BACKUP */}
      {activeTab === 'backup' && (
        <div className="max-w-3xl space-y-6">
          <div className="rounded-lg bg-[#14161A] border border-white/[0.08] p-6">
            <h2 className="text-lg font-semibold text-[#F4EFE6] mb-1">
              {t.exportTitle}
            </h2>
            <p className="text-sm text-[#A39B8F] mb-5">
              {t.exportDesc}
            </p>
            <button
              type="button"
              onClick={handleDownloadJson}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#C9A96E] text-[#0D0E10] text-sm font-semibold hover:bg-[#DFC490] transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              {t.downloadJson}
            </button>
          </div>

          <div className="rounded-lg bg-[#14161A] border border-white/[0.08] p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <div>
                <h2 className="text-lg font-semibold text-[#F4EFE6]">
                  {t.importTitle}
                </h2>
                <p className="text-xs text-[#A39B8F]">
                  {t.importDesc}
                </p>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,.pgn"
                onChange={handleFileUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-white/[0.15] text-xs font-medium text-[#F4EFE6] hover:border-[#C9A96E]/55 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                {t.chooseFile}
              </button>
            </div>

            <textarea
              rows={5}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder="Paste backup JSON here..."
              className="w-full px-3.5 py-2.5 rounded-md bg-[#0D0E10] border border-white/[0.12] text-xs font-mono text-[#F4EFE6] focus:outline-none focus:border-[#C9A96E]"
            />
            {importError && (
              <p className="text-xs text-[#E07676] mt-2">{importError}</p>
            )}
            <button
              type="button"
              disabled={!importText.trim()}
              onClick={handleImportJson}
              className="mt-3 px-4 py-2 rounded-md border border-[#C9A96E]/50 text-xs font-medium text-[#DFC490] hover:bg-[#C9A96E]/10 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              {t.validateImport}
            </button>
          </div>

          <div className="rounded-lg bg-[#14161A] border border-white/[0.08] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-[#F4EFE6]">
                {t.restoreTitle}
              </h2>
              <p className="text-xs text-[#A39B8F] mt-0.5">
                {t.restoreDesc}
              </p>
            </div>
            {confirmReset ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onResetDefaults();
                    setConfirmReset(false);
                    onNotify('Defaults restored.', 'success');
                  }}
                  className="px-4 py-2 rounded-md bg-[#CF5252] text-white text-xs font-medium cursor-pointer"
                >
                  {t.confirm}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-3 py-2 text-xs text-[#A39B8F] hover:text-[#F4EFE6] cursor-pointer"
                >
                  {t.cancel}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md border border-white/[0.15] text-xs text-[#CFC8BC] hover:text-[#E07676] hover:border-[#CF5252]/50 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {t.resetDefaults}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
