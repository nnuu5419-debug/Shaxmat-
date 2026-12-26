import { BannerConfig, Opening } from '@/src/types/chess';
import { ALL_OPENINGS } from '@/src/data/openings';

export const HERO_SALON_IMAGE =
  '/src/assets/images/hero_chess_salon_1798294708026.jpg';
export const SEASON_BANNER_IMAGE =
  '/src/assets/images/banner_grandmaster_season_1798294710459.jpg';

export const SEED_BANNER: BannerConfig = {
  enabled: true,
  label: 'Winter Study Series',
  headline: 'Master the First Twelve Moves',
  subtext:
    'Focused opening lines annotated with concrete plans, pawn structures, and tactical warnings—ready for both quiet study and spaced repetition drills.',
  ctaText: 'Study Italian Game',
  targetOpeningId: 'italian-game',
  image: SEASON_BANNER_IMAGE,
};

export const SEED_OPENINGS: Opening[] = ALL_OPENINGS;
