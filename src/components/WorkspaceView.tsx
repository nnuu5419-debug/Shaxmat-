import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess, Square } from 'chess.js';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowLeftRight,
  BookOpen,
  Box,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Compass,
  Grid,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
  Target,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  AlternativeMove,
  BoardTheme,
  CameraPreset,
  Language,
  Opening,
  TrainingRecord,
  UserPreferences,
} from '@/src/types/chess';
import { Board2D } from '@/src/components/board/Board2D';
import { Board3D } from '@/src/components/board/Board3D';
import { soundService } from '@/src/services/soundService';
import {
  getOpeningDescription,
  getOpeningTitle,
  getOpeningVariations,
  getVariationDescription,
  getVariationName,
  TRANSLATIONS,
} from '@/src/i18n/translations';

interface WorkspaceViewProps {
  opening: Opening;
  initialMode: 'study' | 'trainer';
  allOpenings: Opening[];
  trainingRecord?: TrainingRecord;
  prefs: UserPreferences;
  lang: Language;
  onUpdatePrefs: (patch: Partial<UserPreferences>) => void;
  onCompleteTraining: (
    openingId: string,
    correctMoves: number,
    totalMoves: number,
  ) => TrainingRecord;
  onSwitchOpening: (opening: Opening, mode: 'study' | 'trainer') => void;
  onBackHome: () => void;
}

export const WorkspaceView: React.FC<WorkspaceViewProps> = ({
  opening,
  initialMode,
  allOpenings,
  trainingRecord,
  prefs,
  lang,
  onUpdatePrefs,
  onCompleteTraining,
  onSwitchOpening,
  onBackHome,
}) => {
  const t = TRANSLATIONS[lang];
  const tw = t.workspace;

  const variations = useMemo(() => getOpeningVariations(opening), [opening]);
  const [selectedVarId, setSelectedVarId] = useState<string>(
    () => getOpeningVariations(opening)[0]?.id ?? `${opening.id}-main`,
  );

  const activeVariation = useMemo(
    () => variations.find((v) => v.id === selectedVarId) ?? variations[0],
    [variations, selectedVarId],
  );
  const activeMoves = activeVariation?.moves ?? opening.moves;

  const [mode, setMode] = useState<'study' | 'trainer'>(initialMode);
  const [flipped, setFlipped] = useState(opening.side === 'Black');
  const [rightTab, setRightTab] = useState<'moves' | 'plans'>('moves');

  // Study mode state
  const [ply, setPly] = useState(0);
  const [autoPlaying, setAutoPlaying] = useState(false);
  const [previewAlt, setPreviewAlt] = useState<AlternativeMove | null>(null);

  // Trainer mode state
  const [trainerPly, setTrainerPly] = useState(0);
  const [trainerStatus, setTrainerStatus] = useState<
    'user_turn' | 'opponent_turn' | 'wrong' | 'complete'
  >('user_turn');
  const [trainerFeedback, setTrainerFeedback] = useState<string>('');
  const [showHint, setShowHint] = useState(false);
  const [mistakesOnCurrent, setMistakesOnCurrent] = useState(0);
  const [sessionTotalUserMoves, setSessionTotalUserMoves] = useState(0);
  const [sessionFirstTryCorrect, setSessionFirstTryCorrect] = useState(0);
  const [streak, setStreak] = useState(0);
  const [shakeTrigger, setShakeTrigger] = useState(0);
  const [wrongFlashTrigger, setWrongFlashTrigger] = useState(0);
  const [lastRecordUpdate, setLastRecordUpdate] = useState<TrainingRecord | null>(
    null,
  );
  const oppTimerRef = useRef<number | null>(null);

  const userColor: 'w' | 'b' = opening.side === 'Black' ? 'b' : 'w';

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    const firstVar = getOpeningVariations(opening)[0];
    setSelectedVarId(firstVar?.id ?? `${opening.id}-main`);
    setFlipped(opening.side === 'Black');
    setPly(0);
    setAutoPlaying(false);
    setPreviewAlt(null);
  }, [opening]);

  const resetTrainer = useCallback(() => {
    if (oppTimerRef.current) {
      window.clearTimeout(oppTimerRef.current);
      oppTimerRef.current = null;
    }
    setTrainerPly(0);
    setShowHint(false);
    setMistakesOnCurrent(0);
    setSessionTotalUserMoves(0);
    setSessionFirstTryCorrect(0);
    setStreak(0);
    setLastRecordUpdate(null);
    setTrainerFeedback(userColor === 'w' ? tw.playWhiteStart : tw.waitBlackStart);
    setTrainerStatus(userColor === 'w' ? 'user_turn' : 'opponent_turn');
  }, [userColor, tw.playWhiteStart, tw.waitBlackStart]);

  useEffect(() => {
    setPly(0);
    setAutoPlaying(false);
    setPreviewAlt(null);
    if (mode === 'trainer') {
      resetTrainer();
    }
  }, [selectedVarId, mode, resetTrainer]);

  useEffect(() => {
    return () => {
      if (oppTimerRef.current) window.clearTimeout(oppTimerRef.current);
    };
  }, []);

  const activePly = mode === 'study' ? ply : trainerPly;

  const { fen, lastMove, currentMoveNode, chessAtPly, expectedMoveObj } = useMemo(() => {
    const chess = new Chess();
    let lm: { from: string; to: string } | null = null;
    const limit = Math.min(activePly, activeMoves.length);
    for (let i = 0; i < limit; i++) {
      const m = chess.move(activeMoves[i].san);
      if (m) lm = { from: m.from, to: m.to };
    }

    if (mode === 'study' && previewAlt && activePly > 0) {
      const altChess = new Chess();
      for (let i = 0; i < activePly - 1; i++) {
        altChess.move(activeMoves[i].san);
      }
      const altM = altChess.move(previewAlt.san);
      if (altM) {
        return {
          fen: altChess.fen(),
          lastMove: { from: altM.from, to: altM.to },
          currentMoveNode: activeMoves[activePly - 1] ?? null,
          chessAtPly: altChess,
          expectedMoveObj: null,
        };
      }
    }

    let expected: { from: string; to: string; san: string } | null = null;
    if (activePly < activeMoves.length) {
      const clone = new Chess(chess.fen());
      const res = clone.move(activeMoves[activePly].san);
      if (res) {
        expected = { from: res.from, to: res.to, san: res.san };
      }
    }

    return {
      fen: chess.fen(),
      lastMove: lm,
      currentMoveNode: activePly > 0 ? activeMoves[activePly - 1] : null,
      chessAtPly: chess,
      expectedMoveObj: expected,
    };
  }, [activeMoves, activePly, mode, previewAlt]);

  const playMoveSound = useCallback((san: string, isCapture: boolean) => {
    if (san.includes('+') || san.includes('#')) {
      soundService.playCheck();
    } else if (san.startsWith('O-O')) {
      soundService.playCastle();
    } else if (isCapture) {
      soundService.playCapture();
    } else {
      soundService.playMove();
    }
  }, []);

  const stepTo = useCallback(
    (nextPly: number, silent = false) => {
      const clamped = Math.max(0, Math.min(activeMoves.length, nextPly));
      setPreviewAlt(null);
      if (!silent && clamped > ply && clamped > 0) {
        const tmp = new Chess();
        for (let i = 0; i < clamped - 1; i++) tmp.move(activeMoves[i].san);
        const res = tmp.move(activeMoves[clamped - 1].san);
        if (res) playMoveSound(res.san, Boolean(res.captured));
      } else if (!silent && clamped !== ply) {
        soundService.playClick();
      }
      setPly(clamped);
    },
    [activeMoves, ply, playMoveSound],
  );

  useEffect(() => {
    if (mode !== 'study' || !autoPlaying) return;
    if (ply >= activeMoves.length) {
      setAutoPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      stepTo(ply + 1);
    }, 1150);
    return () => window.clearTimeout(timer);
  }, [mode, autoPlaying, ply, activeMoves.length, stepTo]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.key === 'f' || e.key === 'F') {
        setFlipped((v) => !v);
      } else if (mode === 'study' && e.key === 'ArrowRight') {
        e.preventDefault();
        stepTo(ply + 1);
      } else if (mode === 'study' && e.key === 'ArrowLeft') {
        e.preventDefault();
        stepTo(ply - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode, ply, stepTo]);

  useEffect(() => {
    if (mode !== 'trainer') return;
    if (trainerPly >= activeMoves.length) {
      if (trainerStatus !== 'complete') {
        setTrainerStatus('complete');
        soundService.playSuccess();
        const total = Math.max(1, sessionTotalUserMoves);
        const rec = onCompleteTraining(opening.id, sessionFirstTryCorrect, total);
        setLastRecordUpdate(rec);
      }
      return;
    }

    const turnAtPly: 'w' | 'b' = trainerPly % 2 === 0 ? 'w' : 'b';
    if (turnAtPly !== userColor) {
      setTrainerStatus('opponent_turn');
      oppTimerRef.current = window.setTimeout(() => {
        const expected = activeMoves[trainerPly];
        const tmp = new Chess();
        for (let i = 0; i < trainerPly; i++) tmp.move(activeMoves[i].san);
        const m = tmp.move(expected.san);
        if (m) playMoveSound(m.san, Boolean(m.captured));

        const nextPly = trainerPly + 1;
        setTrainerPly(nextPly);
        setMistakesOnCurrent(0);
        setShowHint(false);
        if (nextPly < activeMoves.length) {
          setTrainerStatus('user_turn');
          setTrainerFeedback(
            `${tw.opponentPlayed} ${expected.san}. ${tw.findContinuation} ${t.sides[opening.side]}.`,
          );
        }
      }, 480);
    }
    return () => {
      if (oppTimerRef.current) {
        window.clearTimeout(oppTimerRef.current);
        oppTimerRef.current = null;
      }
    };
  }, [
    mode,
    trainerPly,
    activeMoves,
    opening.id,
    opening.side,
    userColor,
    trainerStatus,
    sessionTotalUserMoves,
    sessionFirstTryCorrect,
    onCompleteTraining,
    playMoveSound,
    tw,
    t.sides,
  ]);

  const handleBoardMove = useCallback(
    (from: string, to: string, promotion?: string): boolean => {
      if (mode === 'study') {
        const test = new Chess(chessAtPly.fen());
        const attempted = test.move({
          from: from as Square,
          to: to as Square,
          promotion: (promotion as 'q' | 'r' | 'b' | 'n') ?? 'q',
        });
        if (!attempted) return false;
        if (
          activePly < activeMoves.length &&
          attempted.san === activeMoves[activePly].san
        ) {
          stepTo(activePly + 1);
          return true;
        }
        const alt = activeMoves[activePly]?.alternatives?.find(
          (a) => a.san === attempted.san,
        );
        if (alt) {
          setPly(activePly + 1);
          setPreviewAlt(alt);
          playMoveSound(attempted.san, Boolean(attempted.captured));
          return true;
        }
        soundService.playError();
        setShakeTrigger((n) => n + 1);
        return false;
      }

      if (trainerStatus !== 'user_turn' && trainerStatus !== 'wrong') return false;
      if (trainerPly >= activeMoves.length) return false;

      const test = new Chess(chessAtPly.fen());
      const attempted = test.move({
        from: from as Square,
        to: to as Square,
        promotion: (promotion as 'q' | 'r' | 'b' | 'n') ?? 'q',
      });
      if (!attempted) return false;

      const expectedNode = activeMoves[trainerPly];
      if (attempted.san === expectedNode.san) {
        playMoveSound(attempted.san, Boolean(attempted.captured));
        setSessionTotalUserMoves((n) => n + 1);
        if (mistakesOnCurrent === 0) {
          setSessionFirstTryCorrect((n) => n + 1);
          setStreak((s) => s + 1);
        }
        setTrainerFeedback(
          `${tw.correctMove} — ${expectedNode.san}. ${expectedNode.explanation}`,
        );
        setMistakesOnCurrent(0);
        setShowHint(false);
        setTrainerPly((p) => p + 1);
        setTrainerStatus('opponent_turn');
        return true;
      }

      soundService.playError();
      setShakeTrigger((n) => n + 1);
      setWrongFlashTrigger((n) => n + 1);
      setStreak(0);
      setMistakesOnCurrent((n) => n + 1);
      setTrainerStatus('wrong');
      setTrainerFeedback(`${attempted.san} ${tw.wrongMove} ${tw.tryAgainHint}`);
      return false;
    },
    [
      mode,
      chessAtPly,
      activePly,
      activeMoves,
      stepTo,
      playMoveSound,
      trainerStatus,
      trainerPly,
      mistakesOnCurrent,
      tw,
    ],
  );

  const moveRows = useMemo(() => {
    const rows: Array<{
      num: number;
      white?: { san: string; plyIndex: number };
      black?: { san: string; plyIndex: number };
    }> = [];
    for (let i = 0; i < activeMoves.length; i += 2) {
      rows.push({
        num: Math.floor(i / 2) + 1,
        white: { san: activeMoves[i].san, plyIndex: i + 1 },
        black: activeMoves[i + 1]
          ? { san: activeMoves[i + 1].san, plyIndex: i + 2 }
          : undefined,
      });
    }
    return rows;
  }, [activeMoves]);

  const activeArrows = useMemo(() => {
    if (mode === 'study') {
      if (previewAlt) return [];
      return currentMoveNode?.arrows ?? [];
    }
    if (showHint && expectedMoveObj) {
      return [
        { from: expectedMoveObj.from, to: expectedMoveObj.to, intent: 'main' as const },
      ];
    }
    return [];
  }, [mode, previewAlt, currentMoveNode, showHint, expectedMoveObj]);

  const hintSquare = useMemo(() => {
    if (mode === 'trainer' && showHint && expectedMoveObj) {
      return { from: expectedMoveObj.from, to: expectedMoveObj.to };
    }
    return null;
  }, [mode, showHint, expectedMoveObj]);

  const nextOpening = useMemo(() => {
    const idx = allOpenings.findIndex((o) => o.id === opening.id);
    return allOpenings[(idx + 1) % allOpenings.length];
  }, [allOpenings, opening.id]);

  const sessionAccuracy =
    sessionTotalUserMoves > 0
      ? Math.round((sessionFirstTryCorrect / sessionTotalUserMoves) * 100)
      : 100;

  return (
    <div className="max-w-[1280px] mx-auto px-3 sm:px-8 py-4 sm:py-6 lg:py-8">
      {/* Top Workspace Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 mb-4 sm:mb-5 pb-4 sm:pb-5 border-b border-white/[0.08]">
        <div className="min-w-0">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 text-xs text-[#A39B8F] hover:text-[#DFC490] transition-colors mb-1.5 sm:mb-2 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {tw.backToExplorer}
          </button>
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h1 className="text-xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#F4EFE6]">
              {getOpeningTitle(opening, lang)}
            </h1>
            <span className="text-xs font-mono text-[#A39B8F]">
              {activeVariation?.eco ?? opening.eco} · {t.sides[opening.side]} ·{' '}
              {t.difficulties[opening.difficulty]}
            </span>
          </div>
        </div>

        {/* Mode Switch */}
        <div className="grid grid-cols-2 w-full sm:w-auto sm:inline-flex items-center gap-1 p-1 rounded-lg bg-[#14161A] border border-white/[0.08]">
          <button
            type="button"
            onClick={() => setMode('study')}
            className={`inline-flex items-center justify-center gap-1.5 px-4 py-2.5 sm:py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'study'
                ? 'bg-[#C9A96E] text-[#0D0E10]'
                : 'text-[#B8B1A5] hover:text-[#F4EFE6]'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            {tw.studyMode}
          </button>
          <button
            type="button"
            onClick={() => setMode('trainer')}
            className={`inline-flex items-center justify-center gap-1.5 px-4 py-2.5 sm:py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'trainer'
                ? 'bg-[#C9A96E] text-[#0D0E10]'
                : 'text-[#B8B1A5] hover:text-[#F4EFE6]'
            }`}
          >
            <Target className="w-3.5 h-3.5 shrink-0" />
            {tw.trainerMode}
          </button>
        </div>
      </div>

      {/* Starting Variations Picker Strip */}
      {variations.length > 1 && (
        <div className="mb-4 sm:mb-6">
          <div className="flex items-center justify-between gap-2 mb-1.5 sm:mb-2">
            <p className="text-xs text-[#9E9689] font-medium">
              {tw.variationsTitle} ({variations.length})
            </p>
          </div>
          <div className="overflow-x-auto no-scrollbar pb-1 -mx-3 px-3 sm:mx-0 sm:px-0">
            <div className="inline-flex items-center gap-1.5 p-1 rounded-lg bg-[#14161A] border border-white/[0.08]">
              {variations.map((v) => {
                const isActive = v.id === activeVariation.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => {
                      setSelectedVarId(v.id);
                      soundService.playClick();
                    }}
                    className={`px-3 py-2 sm:py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-[#C9A96E] text-[#0D0E10]'
                        : 'text-[#C4BCB0] hover:text-[#F4EFE6] hover:bg-white/[0.05]'
                    }`}
                  >
                    {v.eco && (
                      <span
                        className={`font-mono mr-1.5 ${
                          isActive ? 'text-[#0D0E10]/70' : 'text-[#8E867A]'
                        }`}
                      >
                        {v.eco}
                      </span>
                    )}
                    {getVariationName(v, lang)}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Main Two-Zone Interactive Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-7 items-start">
        {/* Left/Primary Board Column */}
        <div className="lg:col-span-7 flex flex-col gap-2.5 sm:gap-3">
          {/* Board Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 sm:px-3 py-2 rounded-lg bg-[#14161A] border border-white/[0.08]">
            <div className="inline-flex items-center gap-1 p-0.5 rounded-md bg-[#0D0E10] border border-white/[0.06]">
              <button
                type="button"
                onClick={() => onUpdatePrefs({ boardMode: '2d' })}
                className={`inline-flex items-center gap-1 px-2.5 py-2 sm:py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  prefs.boardMode === '2d'
                    ? 'bg-[#232730] text-[#F4EFE6]'
                    : 'text-[#9E9689] hover:text-[#F4EFE6]'
                }`}
              >
                <Grid className="w-3.5 h-3.5" />
                2D
              </button>
              <button
                type="button"
                onClick={() => onUpdatePrefs({ boardMode: '3d' })}
                className={`inline-flex items-center gap-1 px-2.5 py-2 sm:py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  prefs.boardMode === '3d'
                    ? 'bg-[#232730] text-[#DFC490]'
                    : 'text-[#9E9689] hover:text-[#F4EFE6]'
                }`}
              >
                <Box className="w-3.5 h-3.5" />
                3D
              </button>
            </div>

            <div className="flex items-center gap-1.5 max-w-full overflow-x-auto no-scrollbar">
              <select
                value={prefs.boardTheme}
                onChange={(e) =>
                  onUpdatePrefs({ boardTheme: e.target.value as BoardTheme })
                }
                aria-label="Board theme"
                className="min-w-0 px-2 sm:px-2.5 py-2 sm:py-1.5 text-xs rounded-md bg-[#0D0E10] border border-white/[0.08] text-[#CFC8BC] focus:outline-none focus:border-[#C9A96E]/60 cursor-pointer"
              >
                <option value="walnut">{tw.walnut}</option>
                <option value="marble">{tw.marble}</option>
                <option value="obsidian">{tw.obsidian}</option>
              </select>

              <button
                type="button"
                onClick={() => onUpdatePrefs({ showArrows: !prefs.showArrows })}
                aria-label={tw.arrows}
                className={`inline-flex items-center gap-1 px-2.5 py-2 sm:py-1.5 text-xs rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  prefs.showArrows
                    ? 'border-[#2EA073]/50 bg-[#2EA073]/12 text-[#64D6A8]'
                    : 'border-white/[0.08] text-[#9E9689] hover:text-[#F4EFE6]'
                }`}
              >
                <Compass className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{tw.arrows}</span>
              </button>

              <button
                type="button"
                onClick={() => setFlipped((v) => !v)}
                aria-label={tw.flip}
                className="inline-flex items-center gap-1 px-2.5 py-2 sm:py-1.5 text-xs rounded-md border border-white/[0.08] text-[#CFC8BC] hover:text-[#F4EFE6] hover:border-white/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{tw.flip}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const next = !prefs.soundEnabled;
                  soundService.setEnabled(next);
                  onUpdatePrefs({ soundEnabled: next });
                }}
                aria-label="Toggle sound effects"
                className="p-2 sm:p-1.5 rounded-md border border-white/[0.08] text-[#CFC8BC] hover:text-[#F4EFE6] hover:border-white/20 transition-colors shrink-0 cursor-pointer"
              >
                {prefs.soundEnabled ? (
                  <Volume2 className="w-4 h-4" />
                ) : (
                  <VolumeX className="w-4 h-4 text-[#8E867A]" />
                )}
              </button>
            </div>
          </div>

          {prefs.boardMode === '3d' ? (
            <Board3D
              fen={fen}
              orientation={flipped ? 'black' : 'white'}
              theme={prefs.boardTheme}
              cameraPreset={prefs.cameraPreset}
              onCameraPresetChange={(preset: CameraPreset) =>
                onUpdatePrefs({ cameraPreset: preset })
              }
              lastMove={lastMove}
              arrows={activeArrows}
              showArrows={prefs.showArrows}
              interactive
              lang={lang}
              onMove={handleBoardMove}
              onFallbackTo2D={() => onUpdatePrefs({ boardMode: '2d' })}
              className="w-full max-w-[660px] mx-auto"
            />
          ) : (
            <Board2D
              fen={fen}
              orientation={flipped ? 'black' : 'white'}
              theme={prefs.boardTheme}
              lastMove={lastMove}
              arrows={activeArrows}
              showArrows={prefs.showArrows}
              showCoordinates={prefs.showCoordinates}
              interactive
              shakeTrigger={shakeTrigger}
              wrongFlashTrigger={wrongFlashTrigger}
              hintSquare={hintSquare}
              onMove={handleBoardMove}
              className="w-full max-w-[660px] mx-auto"
            />
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] sm:text-xs text-[#9E9689]">
            <div className="flex flex-wrap items-center gap-3 sm:gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-1 rounded-sm bg-[#2EA073]" />
                {tw.legendMain}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-1 rounded-sm bg-[#D49435]" />
                {tw.legendAlt}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-1 rounded-sm bg-[#CF5252]" />
                {tw.legendTrap}
              </span>
            </div>
            {prefs.boardMode === '2d' && (
              <span className="hidden sm:inline">{tw.rightDragHint}</span>
            )}
          </div>
        </div>

        {/* Right Coaching / Moves / Trainer Column */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          {mode === 'study' ? (
            <>
              {/* Playback controls */}
              <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[#14161A] border border-white/[0.08]">
                <div className="flex items-center justify-between sm:justify-start flex-1 gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setAutoPlaying(false);
                      stepTo(0);
                    }}
                    disabled={ply === 0}
                    aria-label="First move"
                    className="min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-0 flex items-center justify-center p-2 rounded-md text-[#CFC8BC] hover:bg-white/[0.06] disabled:opacity-35 transition-colors cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ChevronsLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAutoPlaying(false);
                      stepTo(ply - 1);
                    }}
                    disabled={ply === 0}
                    aria-label="Previous move"
                    className="min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-0 flex items-center justify-center p-2 rounded-md text-[#CFC8BC] hover:bg-white/[0.06] disabled:opacity-35 transition-colors cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (ply >= activeMoves.length) setPly(0);
                      setAutoPlaying((v) => !v);
                    }}
                    className="min-h-[40px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 sm:px-3 py-2 sm:py-1.5 rounded-md bg-[#C9A96E]/15 text-[#DFC490] text-xs font-medium hover:bg-[#C9A96E]/25 transition-colors cursor-pointer"
                  >
                    {autoPlaying ? (
                      <>
                        <Pause className="w-3.5 h-3.5" />
                        {tw.pause}
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5" />
                        {tw.auto}
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAutoPlaying(false);
                      stepTo(ply + 1);
                    }}
                    disabled={ply >= activeMoves.length}
                    aria-label="Next move"
                    className="min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-0 flex items-center justify-center p-2 rounded-md text-[#CFC8BC] hover:bg-white/[0.06] disabled:opacity-35 transition-colors cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAutoPlaying(false);
                      stepTo(activeMoves.length);
                    }}
                    disabled={ply >= activeMoves.length}
                    aria-label="Last move"
                    className="min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-0 flex items-center justify-center p-2 rounded-md text-[#CFC8BC] hover:bg-white/[0.06] disabled:opacity-35 transition-colors cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ChevronsRight className="w-4 h-4" />
                  </button>
                </div>

                <span className="font-mono text-xs text-[#9E9689] pr-1.5 sm:pr-2 tabular-nums shrink-0">
                  {ply}/{activeMoves.length}
                </span>
              </div>

              {/* Explanation card */}
              <div className="rounded-lg bg-[#14161A] border border-white/[0.08] p-5">
                <div className="flex items-center justify-between gap-3 mb-3">
                  <div className="flex items-baseline gap-2.5 min-w-0">
                    <h2 className="text-base font-semibold text-[#F4EFE6]">
                      {previewAlt
                        ? `${tw.alternativeLabel}: ${previewAlt.san}`
                        : currentMoveNode
                          ? `${tw.whyMove} ${Math.ceil(ply / 2)}${ply % 2 === 1 ? '.' : '...'} ${currentMoveNode.san}?`
                          : getVariationName(activeVariation, lang)}
                    </h2>
                    {!previewAlt && currentMoveNode?.ideaTag && (
                      <span className="text-xs text-[#C9A96E] truncate">
                        {currentMoveNode.ideaTag}
                      </span>
                    )}
                  </div>
                  {(previewAlt?.evalTag || currentMoveNode?.evalTag) && (
                    <span className="font-mono text-xs text-[#CFC8BC] tabular-nums shrink-0">
                      {previewAlt?.evalTag ?? currentMoveNode?.evalTag}
                    </span>
                  )}
                </div>

                <p className="text-sm leading-relaxed text-[#C9C1B4]">
                  {previewAlt
                    ? previewAlt.explanation
                    : currentMoveNode
                      ? currentMoveNode.explanation
                      : getVariationDescription(activeVariation, lang) ||
                        getOpeningDescription(opening, lang)}
                </p>

                {previewAlt && (
                  <button
                    type="button"
                    onClick={() => setPreviewAlt(null)}
                    className="mt-3 text-xs font-medium text-[#C9A96E] hover:underline cursor-pointer"
                  >
                    {tw.returnMainLine} ({currentMoveNode?.san})
                  </button>
                )}

                {!previewAlt && currentMoveNode?.trapWarning && (
                  <div className="mt-4 p-3.5 rounded-md bg-[#CF5252]/10 border border-[#CF5252]/30 flex items-start gap-2.5">
                    <AlertTriangle className="w-4 h-4 text-[#E07676] shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-semibold text-[#E89898] mb-0.5">
                        {tw.trapWarning}
                      </p>
                      <p className="text-xs leading-relaxed text-[#E3C6C6]">
                        {currentMoveNode.trapWarning}
                      </p>
                    </div>
                  </div>
                )}

                {!previewAlt &&
                  currentMoveNode?.alternatives &&
                  currentMoveNode.alternatives.length > 0 && (
                    <div className="mt-4 pt-3.5 border-t border-white/[0.07]">
                      <p className="text-xs text-[#9E9689] mb-2">
                        {tw.exploreAlternative}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {currentMoveNode.alternatives.map((alt) => (
                          <button
                            key={alt.san}
                            type="button"
                            onClick={() => {
                              setPreviewAlt(alt);
                              soundService.playClick();
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#D49435]/35 bg-[#D49435]/10 text-xs font-mono text-[#E7B668] hover:bg-[#D49435]/20 transition-colors cursor-pointer"
                          >
                            {alt.san}
                            {alt.evalTag && (
                              <span className="text-[#B89D72]">{alt.evalTag}</span>
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
              </div>

              {/* Tabbed Move Tree / Plans */}
              <div className="rounded-lg bg-[#14161A] border border-white/[0.08] overflow-hidden">
                <div className="grid grid-cols-2 border-b border-white/[0.08]">
                  <button
                    type="button"
                    onClick={() => setRightTab('moves')}
                    className={`py-3 text-xs font-medium transition-colors cursor-pointer ${
                      rightTab === 'moves'
                        ? 'text-[#DFC490] bg-white/[0.03] border-b border-[#C9A96E]'
                        : 'text-[#9E9689] hover:text-[#F4EFE6]'
                    }`}
                  >
                    {tw.moveTree}
                  </button>
                  <button
                    type="button"
                    onClick={() => setRightTab('plans')}
                    className={`py-3 text-xs font-medium transition-colors cursor-pointer ${
                      rightTab === 'plans'
                        ? 'text-[#DFC490] bg-white/[0.03] border-b border-[#C9A96E]'
                        : 'text-[#9E9689] hover:text-[#F4EFE6]'
                    }`}
                  >
                    {tw.plansStructure}
                  </button>
                </div>

                {rightTab === 'moves' ? (
                  <div className="max-h-[300px] overflow-y-auto p-3">
                    <div className="space-y-1">
                      {moveRows.map((row) => (
                        <div
                          key={row.num}
                          className="grid grid-cols-12 items-center gap-1 text-sm font-mono tabular-nums"
                        >
                          <span className="col-span-2 text-xs text-[#7E766B] pl-2">
                            {row.num}.
                          </span>
                          {row.white && (
                            <button
                              type="button"
                              onClick={() => {
                                setAutoPlaying(false);
                                stepTo(row.white!.plyIndex);
                              }}
                              className={`col-span-5 text-left px-2.5 py-2.5 sm:py-1.5 rounded transition-colors cursor-pointer ${
                                ply === row.white.plyIndex && !previewAlt
                                  ? 'bg-[#C9A96E] text-[#0D0E10] font-semibold'
                                  : 'text-[#E8E2D8] hover:bg-white/[0.06]'
                              }`}
                            >
                              {row.white.san}
                            </button>
                          )}
                          {row.black && (
                            <button
                              type="button"
                              onClick={() => {
                                setAutoPlaying(false);
                                stepTo(row.black!.plyIndex);
                              }}
                              className={`col-span-5 text-left px-2.5 py-2.5 sm:py-1.5 rounded transition-colors cursor-pointer ${
                                ply === row.black.plyIndex && !previewAlt
                                  ? 'bg-[#C9A96E] text-[#0D0E10] font-semibold'
                                  : 'text-[#CFC8BC] hover:bg-white/[0.06]'
                              }`}
                            >
                              {row.black.san}
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="p-5 space-y-5">
                    <div>
                      <h3 className="text-xs font-semibold text-[#C9A96E] mb-2.5">
                        {tw.keyPlans}
                      </h3>
                      <ul className="space-y-2 text-sm text-[#C9C1B4] leading-relaxed">
                        {opening.keyPlans.map((plan, idx) => (
                          <li key={idx} className="flex gap-2.5">
                            <span className="font-mono text-xs text-[#8E867A] mt-0.5 tabular-nums">
                              0{idx + 1}.
                            </span>
                            <span>{plan}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="pt-4 border-t border-white/[0.07]">
                      <h3 className="text-xs font-semibold text-[#C9A96E] mb-1.5">
                        {tw.pawnStructure}
                      </h3>
                      <p className="text-sm text-[#C9C1B4] leading-relaxed">
                        {opening.pawnStructure}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setMode('trainer')}
                className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-md bg-[#C9A96E] text-[#0D0E10] text-sm font-semibold hover:bg-[#DFC490] transition-colors cursor-pointer"
              >
                <Target className="w-4 h-4" />
                {tw.practiceInTrainer}
              </button>
            </>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3 p-4 rounded-lg bg-[#14161A] border border-white/[0.08]">
                <div>
                  <p className="text-xl font-mono font-semibold text-[#F4EFE6] tabular-nums">
                    {streak}
                  </p>
                  <p className="text-[11px] text-[#9E9689]">{tw.streak}</p>
                </div>
                <div>
                  <p className="text-xl font-mono font-semibold text-[#F4EFE6] tabular-nums">
                    {sessionAccuracy}%
                  </p>
                  <p className="text-[11px] text-[#9E9689]">{tw.accuracy}</p>
                </div>
                <div>
                  <p className="text-xl font-mono font-semibold text-[#F4EFE6] tabular-nums">
                    {trainerPly}/{activeMoves.length}
                  </p>
                  <p className="text-[11px] text-[#9E9689]">{tw.progress}</p>
                </div>
              </div>

              {trainerStatus === 'complete' ? (
                <div className="rounded-lg bg-[#14161A] border border-[#2EA073]/40 p-6 animate-fade-up">
                  <div className="flex items-center gap-2.5 text-[#5FD0A2] mb-2">
                    <CheckCircle2 className="w-5 h-5" />
                    <h2 className="text-lg font-semibold text-[#F4EFE6]">
                      {tw.lineCompleted}
                    </h2>
                  </div>
                  <p className="text-sm text-[#C9C1B4] leading-relaxed mb-5">
                    {tw.completedSummary}{' '}
                    <span className="font-mono text-[#F4EFE6] tabular-nums">
                      {sessionAccuracy}%
                    </span>
                    .{' '}
                    {lastRecordUpdate &&
                      (lastRecordUpdate.intervalDays === 0
                        ? tw.nextReviewToday
                        : `${tw.nextReviewDays} ${lastRecordUpdate.intervalDays}d.`)}
                  </p>

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={resetTrainer}
                      className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-md border border-white/[0.15] text-xs font-medium text-[#F4EFE6] hover:border-[#C9A96E]/55 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      {tw.practiceAgain}
                    </button>
                    <button
                      type="button"
                      onClick={() => onSwitchOpening(nextOpening, 'trainer')}
                      className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-md bg-[#C9A96E] text-[#0D0E10] text-xs font-semibold hover:bg-[#DFC490] transition-colors cursor-pointer"
                    >
                      {tw.nextOpening}
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  className={`rounded-lg p-5 border transition-colors ${
                    trainerStatus === 'wrong'
                      ? 'bg-[#CF5252]/10 border-[#CF5252]/40'
                      : 'bg-[#14161A] border-white/[0.08]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3 mb-2">
                    <p className="text-xs font-mono text-[#C9A96E]">
                      {tw.playingAs} {t.sides[opening.side]} ·{' '}
                      {trainerStatus === 'opponent_turn'
                        ? tw.opponentMoving
                        : trainerStatus === 'wrong'
                          ? tw.retryMove
                          : tw.yourTurn}
                    </p>
                    {trainingRecord && (
                      <span className="text-[11px] font-mono text-[#8E867A] tabular-nums">
                        {tw.best}: {trainingRecord.bestAccuracy}%
                      </span>
                    )}
                  </div>

                  <p className="text-sm text-[#E2DBD0] leading-relaxed mb-4">
                    {trainerFeedback}
                  </p>

                  {showHint && expectedMoveObj && (
                    <div className="mb-4 p-3 rounded-md bg-[#2EA073]/12 border border-[#2EA073]/30 text-xs text-[#A5E2C8]">
                      {tw.hintLabel}{' '}
                      <span className="font-mono font-semibold text-[#F4EFE6]">
                        {expectedMoveObj.from}
                      </span>{' '}
                      →{' '}
                      <span className="font-mono font-semibold text-[#F4EFE6]">
                        {expectedMoveObj.to}
                      </span>{' '}
                      (<span className="font-mono">{expectedMoveObj.san}</span>).
                    </div>
                  )}

                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setShowHint(true)}
                      disabled={trainerStatus === 'opponent_turn' || showHint}
                      className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 sm:py-2 rounded-md border border-white/[0.12] text-xs font-medium text-[#F4EFE6] hover:border-[#C9A96E]/55 disabled:opacity-40 transition-colors cursor-pointer disabled:cursor-not-allowed"
                    >
                      <Lightbulb className="w-3.5 h-3.5 text-[#C9A96E] shrink-0" />
                      {tw.showHint}
                    </button>
                    <button
                      type="button"
                      onClick={resetTrainer}
                      className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 sm:py-2 rounded-md border border-white/[0.12] text-xs font-medium text-[#CFC8BC] hover:text-[#F4EFE6] transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                      {tw.restart}
                    </button>
                  </div>
                </div>
              )}

              <div className="rounded-lg bg-[#14161A] border border-white/[0.08] p-4">
                <h3 className="text-xs font-semibold text-[#A39B8F] mb-2.5">
                  {tw.movesPlayed}
                </h3>
                {trainerPly === 0 ? (
                  <p className="text-xs text-[#7E766B]">{tw.firstMovePrompt}</p>
                ) : (
                  <div className="flex flex-wrap gap-x-3 gap-y-1.5 font-mono text-xs tabular-nums">
                    {activeMoves.slice(0, trainerPly).map((m, i) => (
                      <span key={i} className="text-[#E8E2D8]">
                        {i % 2 === 0 && (
                          <span className="text-[#7E766B] mr-1">
                            {Math.floor(i / 2) + 1}.
                          </span>
                        )}
                        {m.san}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
