export type Language = 'en' | 'ru' | 'ky';

export type PieceSide = 'w' | 'b';
export type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';

export type OpeningSide = 'White' | 'Black';
export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced';
export type EcoFamily = 'A' | 'B' | 'C' | 'D' | 'E';
export type OpeningCategory =
  | 'White Repertoire'
  | 'Black Defenses'
  | 'Tactical Traps'
  | 'Endgames from Openings';

export type ArrowIntent = 'main' | 'alternative' | 'trap';

export interface BoardArrow {
  from: string; // e.g. "c4"
  to: string;   // e.g. "f7"
  intent: ArrowIntent;
  label?: string;
}

export interface AlternativeMove {
  san: string;
  explanation: string;
  evalTag?: string;
}

export interface MoveNode {
  san: string;
  explanation: string;
  ideaTag?: string;
  evalTag?: string;
  trapWarning?: string;
  arrows?: BoardArrow[];
  alternatives?: AlternativeMove[];
}

export interface OpeningVariation {
  id: string;
  name: string;
  nameRu?: string;
  nameKy?: string;
  eco?: string;
  description?: string;
  descriptionRu?: string;
  descriptionKy?: string;
  moves: MoveNode[];
}

export interface Opening {
  id: string;
  title: string;
  titleRu?: string;
  titleKy?: string;
  eco: string;
  ecoFamily?: EcoFamily;
  side: OpeningSide;
  category: OpeningCategory;
  difficulty: DifficultyLevel;
  description: string;
  descriptionRu?: string;
  descriptionKy?: string;
  image?: string;
  featured?: boolean;
  keyPlans: string[];
  pawnStructure: string;
  moves: MoveNode[];
  variations?: OpeningVariation[];
  updatedAt: string;
}

export interface BannerConfig {
  enabled: boolean;
  label: string;
  headline: string;
  subtext: string;
  ctaText: string;
  targetOpeningId: string;
  image: string;
}

export type BoardTheme = 'walnut' | 'marble' | 'obsidian';
export type CameraPreset = 'top' | 'broadcast' | 'dramatic';
export type ViewMode = 'home' | 'study' | 'trainer' | 'admin';
export type ExplorerFilter =
  | 'all'
  | 'White'
  | 'Black'
  | 'Traps'
  | 'Beginner'
  | 'Endgames';

export interface TrainingRecord {
  openingId: string;
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  nextReviewAt: number; // epoch ms
  lastPracticedAt: number;
  bestAccuracy: number;
  totalAttempts: number;
  correctAttempts: number;
  currentStreak: number;
  bestStreak: number;
}

export interface UserPreferences {
  boardTheme: BoardTheme;
  boardMode: '2d' | '3d';
  soundEnabled: boolean;
  showArrows: boolean;
  showCoordinates: boolean;
  cameraPreset: CameraPreset;
  language: Language;
}

export interface AcademyBackup {
  version: number;
  exportedAt: string;
  openings: Opening[];
  banner: BannerConfig;
  trainingRecords: Record<string, TrainingRecord>;
}
