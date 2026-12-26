import { Opening } from '@/src/types/chess';
import { ECO_A_OPENINGS } from './ecoA';
import { ECO_B_OPENINGS } from './ecoB';
import { ECO_C_OPENINGS } from './ecoC';
import { ECO_D_OPENINGS } from './ecoD';
import { ECO_E_OPENINGS } from './ecoE';

/**
 * Ensures every opening exposes `moves` synced to its primary variation
 * so legacy components, MiniBoardPreview, and Admin CMS stay 100% compatible.
 */
function normalizeOpening(op: Opening): Opening {
  const firstMoves = op.variations?.[0]?.moves ?? op.moves;
  return {
    ...op,
    moves: firstMoves,
  };
}

export const ALL_OPENINGS: Opening[] = [
  ...ECO_C_OPENINGS,
  ...ECO_B_OPENINGS,
  ...ECO_D_OPENINGS,
  ...ECO_E_OPENINGS,
  ...ECO_A_OPENINGS,
].map(normalizeOpening);

export const TOTAL_VARIATIONS_COUNT = ALL_OPENINGS.reduce(
  (sum, op) => sum + (op.variations?.length ?? 1),
  0,
);
