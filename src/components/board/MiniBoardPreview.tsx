import React, { useMemo } from 'react';
import { Chess } from 'chess.js';
import { Opening, PieceSide, PieceType } from '@/src/types/chess';
import { ChessPieceSvg } from '@/src/components/pieces/ChessPieceSvg';

interface MiniBoardPreviewProps {
  opening: Opening;
  className?: string;
}

/**
 * Renders the exact resulting tabiya position for an opening card
 * using lightweight Staunton SVGs.
 */
export const MiniBoardPreview: React.FC<MiniBoardPreviewProps> = ({
  opening,
  className = '',
}) => {
  const { board, lastMove } = useMemo(() => {
    const chess = new Chess();
    let lm: { from: string; to: string } | null = null;
    const plyCount = Math.min(opening.moves.length, 10);
    for (let i = 0; i < plyCount; i++) {
      const res = chess.move(opening.moves[i].san);
      if (res) lm = { from: res.from, to: res.to };
    }
    return { board: chess.board(), lastMove: lm };
  }, [opening.moves]);

  const flipped = opening.side === 'Black';
  const rows = flipped ? [...board].reverse() : board;

  return (
    <div
      className={`relative aspect-[4/3] w-full overflow-hidden bg-[#121418] flex items-center justify-center p-4 ${className}`}
    >
      <div
        className="grid grid-cols-8 aspect-square h-full max-h-full rounded-[4px] overflow-hidden border border-[#C9A96E]/25 shadow-[0_14px_30px_rgba(0,0,0,0.65)]"
        aria-label={`${opening.title} board preview`}
      >
        {rows.map((rankArr, rIdx) => {
          const cols = flipped ? [...rankArr].reverse() : rankArr;
          return cols.map((cell, cIdx) => {
            const actualRank = flipped ? rIdx : 7 - rIdx;
            const actualFile = flipped ? 7 - cIdx : cIdx;
            const square = `${String.fromCharCode(97 + actualFile)}${actualRank + 1}`;
            const isLight = (actualFile + actualRank) % 2 === 1;
            const isLast =
              lastMove && (lastMove.from === square || lastMove.to === square);

            return (
              <div
                key={square}
                className="relative flex items-center justify-center"
                style={{
                  backgroundColor: isLast
                    ? isLight
                      ? '#B89B5E'
                      : '#7D683C'
                    : isLight
                      ? '#6D5B49'
                      : '#2C2620',
                }}
              >
                {cell && (
                  <ChessPieceSvg
                    type={cell.type as PieceType}
                    color={cell.color as PieceSide}
                    className="w-[88%] h-[88%]"
                  />
                )}
              </div>
            );
          });
        })}
      </div>
    </div>
  );
};
