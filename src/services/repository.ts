import { Chess } from 'chess.js';
import { SEED_BANNER, SEED_OPENINGS } from '@/src/data/seedOpenings';
import {
  AcademyBackup,
  BannerConfig,
  MoveNode,
  Opening,
  TrainingRecord,
  UserPreferences,
} from '@/src/types/chess';

const STORAGE_KEYS = {
  openings: 'coa_openings_v2',
  banner: 'coa_banner_v1',
  training: 'coa_training_v1',
  prefs: 'coa_prefs_v1',
  adminPin: 'coa_admin_pin_v1',
};

export const DEFAULT_PREFS: UserPreferences = {
  boardTheme: 'walnut',
  boardMode: '2d',
  soundEnabled: true,
  showArrows: true,
  showCoordinates: true,
  cameraPreset: 'broadcast',
  language: 'en',
};

/**
 * Clean repository interface designed so LocalStorage can be swapped
 * seamlessly for Supabase without refactoring UI components.
 */
export interface OpeningRepository {
  getOpenings(): Opening[];
  saveOpenings(openings: Opening[]): void;
  upsertOpening(opening: Opening): Opening[];
  deleteOpening(id: string): Opening[];
  setFeaturedOpening(id: string): Opening[];
  getBanner(): BannerConfig;
  saveBanner(banner: BannerConfig): void;
  getTrainingRecords(): Record<string, TrainingRecord>;
  recordTrainingResult(
    openingId: string,
    correctMoves: number,
    totalMoves: number,
  ): TrainingRecord;
  getPreferences(): UserPreferences;
  savePreferences(prefs: UserPreferences): void;
  exportBackup(): AcademyBackup;
  importBackup(rawJson: string): { ok: boolean; error?: string };
  exportOpeningPgn(opening: Opening): string;
  parsePgnToMoves(pgn: string): { ok: boolean; moves?: MoveNode[]; error?: string };
  getAdminPin(): string;
  setAdminPin(pin: string): void;
  resetAllToDefaults(): { openings: Opening[]; banner: BannerConfig };
}

class LocalOpeningRepository implements OpeningRepository {
  private safeRead<T>(key: string, fallback: T): T {
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  }

  private safeWrite<T>(key: string, value: T): void {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Gracefully ignore storage quota errors
    }
  }

  public getOpenings(): Opening[] {
    const stored = this.safeRead<Opening[] | null>(STORAGE_KEYS.openings, null);
    if (!stored || !Array.isArray(stored) || stored.length === 0) {
      return SEED_OPENINGS;
    }
    return stored;
  }

  public saveOpenings(openings: Opening[]): void {
    this.safeWrite(STORAGE_KEYS.openings, openings);
  }

  public upsertOpening(opening: Opening): Opening[] {
    const list = this.getOpenings();
    const idx = list.findIndex((item) => item.id === opening.id);
    const stamped = { ...opening, updatedAt: new Date().toISOString().slice(0, 10) };
    const next =
      idx >= 0
        ? list.map((item, i) => (i === idx ? stamped : item))
        : [stamped, ...list];
    this.saveOpenings(next);
    return next;
  }

  public deleteOpening(id: string): Opening[] {
    const next = this.getOpenings().filter((item) => item.id !== id);
    this.saveOpenings(next);
    return next;
  }

  public setFeaturedOpening(id: string): Opening[] {
    const next = this.getOpenings().map((item) => ({
      ...item,
      featured: item.id === id,
    }));
    this.saveOpenings(next);
    return next;
  }

  public getBanner(): BannerConfig {
    return this.safeRead<BannerConfig>(STORAGE_KEYS.banner, SEED_BANNER);
  }

  public saveBanner(banner: BannerConfig): void {
    this.safeWrite(STORAGE_KEYS.banner, banner);
  }

  public getTrainingRecords(): Record<string, TrainingRecord> {
    return this.safeRead<Record<string, TrainingRecord>>(STORAGE_KEYS.training, {});
  }

  /**
   * SM-2 inspired spaced repetition scheduling.
   */
  public recordTrainingResult(
    openingId: string,
    correctMoves: number,
    totalMoves: number,
  ): TrainingRecord {
    const records = this.getTrainingRecords();
    const existing: TrainingRecord = records[openingId] ?? {
      openingId,
      easeFactor: 2.5,
      intervalDays: 0,
      repetitions: 0,
      nextReviewAt: Date.now(),
      lastPracticedAt: Date.now(),
      bestAccuracy: 0,
      totalAttempts: 0,
      correctAttempts: 0,
      currentStreak: 0,
      bestStreak: 0,
    };

    const accuracy =
      totalMoves > 0 ? Math.round((correctMoves / totalMoves) * 100) : 0;
    const passed = accuracy >= 75;

    let easeFactor = existing.easeFactor;
    let repetitions = existing.repetitions;
    let intervalDays = existing.intervalDays;
    let currentStreak = existing.currentStreak;

    if (passed) {
      repetitions += 1;
      currentStreak += 1;
      const quality = accuracy === 100 ? 5 : accuracy >= 88 ? 4 : 3;
      easeFactor = Math.max(
        1.3,
        Number(
          (
            easeFactor +
            (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))
          ).toFixed(2),
        ),
      );
      if (repetitions === 1) intervalDays = 1;
      else if (repetitions === 2) intervalDays = 3;
      else intervalDays = Math.round(existing.intervalDays * easeFactor);
    } else {
      repetitions = 0;
      intervalDays = 0;
      currentStreak = 0;
      easeFactor = Math.max(1.3, Number((easeFactor - 0.2).toFixed(2)));
    }

    const updated: TrainingRecord = {
      openingId,
      easeFactor,
      intervalDays,
      repetitions,
      nextReviewAt:
        Date.now() + Math.max(intervalDays, 0) * 24 * 60 * 60 * 1000,
      lastPracticedAt: Date.now(),
      bestAccuracy: Math.max(existing.bestAccuracy, accuracy),
      totalAttempts: existing.totalAttempts + totalMoves,
      correctAttempts: existing.correctAttempts + correctMoves,
      currentStreak,
      bestStreak: Math.max(existing.bestStreak, currentStreak),
    };

    records[openingId] = updated;
    this.safeWrite(STORAGE_KEYS.training, records);
    return updated;
  }

  public getPreferences(): UserPreferences {
    return {
      ...DEFAULT_PREFS,
      ...this.safeRead<Partial<UserPreferences>>(STORAGE_KEYS.prefs, {}),
    };
  }

  public savePreferences(prefs: UserPreferences): void {
    this.safeWrite(STORAGE_KEYS.prefs, prefs);
  }

  public exportBackup(): AcademyBackup {
    return {
      version: 1,
      exportedAt: new Date().toISOString(),
      openings: this.getOpenings(),
      banner: this.getBanner(),
      trainingRecords: this.getTrainingRecords(),
    };
  }

  public importBackup(rawJson: string): { ok: boolean; error?: string } {
    try {
      const parsed = JSON.parse(rawJson) as Partial<AcademyBackup>;
      if (!parsed.openings || !Array.isArray(parsed.openings) || parsed.openings.length === 0) {
        return { ok: false, error: 'Backup JSON must contain a non-empty openings array.' };
      }
      // Validate each opening's move sequence via chess.js
      for (const opening of parsed.openings) {
        const chess = new Chess();
        for (const m of opening.moves) {
          const result = chess.move(m.san);
          if (!result) {
            return {
              ok: false,
              error: `Invalid move "${m.san}" found in opening "${opening.title}".`,
            };
          }
        }
      }
      this.saveOpenings(parsed.openings);
      if (parsed.banner) this.saveBanner(parsed.banner);
      if (parsed.trainingRecords) {
        this.safeWrite(STORAGE_KEYS.training, parsed.trainingRecords);
      }
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Unable to parse backup JSON.',
      };
    }
  }

  public exportOpeningPgn(opening: Opening): string {
    const chess = new Chess();
    chess.setHeader('Event', 'Chess Openings Academy');
    chess.setHeader('Opening', opening.title);
    chess.setHeader('ECO', opening.eco);
    chess.setHeader('Side', opening.side);
    for (const m of opening.moves) {
      chess.move(m.san);
    }
    return chess.pgn();
  }

  public parsePgnToMoves(pgn: string): { ok: boolean; moves?: MoveNode[]; error?: string } {
    try {
      const cleaned = pgn.trim();
      if (!cleaned) {
        return { ok: false, error: 'Enter a PGN or SAN move sequence first.' };
      }
      const chess = new Chess();
      chess.loadPgn(cleaned);
      const history = chess.history();
      if (history.length === 0) {
        return { ok: false, error: 'No valid chess moves detected.' };
      }
      const moves: MoveNode[] = history.map((san, idx) => ({
        san,
        ideaTag: `Ply ${idx + 1}`,
        explanation: `Standard book continuation ${san}. Add custom coaching commentary here.`,
      }));
      return { ok: true, moves };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Invalid PGN move sequence.',
      };
    }
  }

  public getAdminPin(): string {
    return this.safeRead<string>(STORAGE_KEYS.adminPin, '1234');
  }

  public setAdminPin(pin: string): void {
    this.safeWrite(STORAGE_KEYS.adminPin, pin);
  }

  public resetAllToDefaults(): { openings: Opening[]; banner: BannerConfig } {
    this.saveOpenings(SEED_OPENINGS);
    this.saveBanner(SEED_BANNER);
    return { openings: SEED_OPENINGS, banner: SEED_BANNER };
  }
}

export const openingRepository: OpeningRepository = new LocalOpeningRepository();

/** Utility: format move array into readable PGN pairs like "1. e4 e5 2. Nf3 Nc6" */
export function formatMoveListString(moves: MoveNode[], maxPlies?: number): string {
  const slice = typeof maxPlies === 'number' ? moves.slice(0, maxPlies) : moves;
  const parts: string[] = [];
  for (let i = 0; i < slice.length; i += 2) {
    const moveNo = Math.floor(i / 2) + 1;
    const white = slice[i]?.san ?? '';
    const black = slice[i + 1]?.san;
    parts.push(black ? `${moveNo}. ${white} ${black}` : `${moveNo}. ${white}`);
  }
  return parts.join(' ');
}

/** Utility: get algebraic destination coordinates for a MoveNode */
export function getSquareCoords(square: string): { file: number; rank: number } {
  const file = square.charCodeAt(0) - 97; // a=0..h=7
  const rank = Number(square[1]) - 1; // 1=0..8=7
  return { file, rank };
}
