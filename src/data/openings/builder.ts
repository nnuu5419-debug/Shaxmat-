import { Chess } from 'chess.js';
import { MoveNode, OpeningVariation } from '@/src/types/chess';

export interface VariationInput {
  id: string;
  name: string;
  nameRu: string;
  nameKy: string;
  eco?: string;
  description: string;
  descriptionRu: string;
  descriptionKy: string;
  sanList: string; // e.g. "e4 e5 Nf3 Nc6 Bc4 Bc5"
  notes?: Record<number, { explanation?: string; ideaTag?: string; evalTag?: string; trapWarning?: string }>;
  isTrapLine?: boolean;
}

/**
 * Generates a validated, arrow-annotated MoveNode[] array from a concise SAN sequence.
 * Arrow from/to coordinates are computed directly by chess.js for 100% accuracy.
 */
export function makeVariation(input: VariationInput): OpeningVariation {
  const tokens = input.sanList.trim().split(/\s+/).filter(Boolean);
  const chess = new Chess();
  const moves: MoveNode[] = [];

  for (let i = 0; i < tokens.length; i++) {
    const san = tokens[i];
    const res = chess.move(san);
    const custom = input.notes?.[i];
    const isWhite = i % 2 === 0;
    const moveNum = Math.floor(i / 2) + 1;
    const defaultIdea =
      i < 2
        ? 'Opening Move'
        : res.flags.includes('k') || res.flags.includes('q')
          ? 'King Safety'
          : res.captured
            ? 'Exchange'
            : res.san.includes('#')
              ? 'Checkmate'
              : res.san.includes('+')
                ? 'Check'
                : isWhite
                  ? 'Development'
                  : 'Counterplay';

    moves.push({
      san: res.san,
      ideaTag: custom?.ideaTag ?? defaultIdea,
      evalTag: custom?.evalTag,
      explanation:
        custom?.explanation ??
        `${moveNum}${isWhite ? '.' : '...'} ${res.san} — ${
          res.flags.includes('k') || res.flags.includes('q')
            ? 'secures the king and activates the rook.'
            : res.captured
              ? `captures on ${res.to}, reshaping the position.`
              : `continues the ${input.name} plan.`
        }`,
      trapWarning: custom?.trapWarning,
      arrows: [
        {
          from: res.from,
          to: res.to,
          intent:
            custom?.trapWarning || (input.isTrapLine && i === tokens.length - 1)
              ? 'trap'
              : 'main',
        },
      ],
    });
  }

  return {
    id: input.id,
    name: input.name,
    nameRu: input.nameRu,
    nameKy: input.nameKy,
    eco: input.eco,
    description: input.description,
    descriptionRu: input.descriptionRu,
    descriptionKy: input.descriptionKy,
    moves,
  };
}
