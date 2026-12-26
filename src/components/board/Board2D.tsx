import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess, Square } from 'chess.js';
import {
  BoardArrow,
  BoardTheme,
  PieceSide,
  PieceType,
} from '@/src/types/chess';
import { ChessPieceSvg } from '@/src/components/pieces/ChessPieceSvg';

interface AnimatedPiece {
  uid: string;
  type: PieceType;
  color: PieceSide;
  square: string;
}

interface Board2DProps {
  fen: string;
  orientation: 'white' | 'black';
  theme: BoardTheme;
  lastMove?: { from: string; to: string } | null;
  arrows?: BoardArrow[];
  showArrows?: boolean;
  showCoordinates?: boolean;
  interactive?: boolean;
  shakeTrigger?: number;
  wrongFlashTrigger?: number;
  hintSquare?: { from: string; to: string } | null;
  onMove?: (from: string, to: string, promotion?: string) => boolean;
  className?: string;
}

const THEME_STYLES: Record<
  BoardTheme,
  {
    frame: string;
    light: string;
    dark: string;
    lightCoord: string;
    darkCoord: string;
    lastLight: string;
    lastDark: string;
    textureOverlay: string;
  }
> = {
  walnut: {
    frame: 'bg-[#251B14] border-[#C9A96E]/25',
    light: '#D7C09E',
    dark: '#6A4B34',
    lightCoord: '#5C3F2B',
    darkCoord: '#E4D1B4',
    lastLight: '#C9B468',
    lastDark: '#8D7A39',
    textureOverlay:
      'repeating-linear-gradient(12deg, rgba(255,248,235,0.03) 0px, rgba(255,248,235,0.03) 2px, transparent 2px, transparent 9px)',
  },
  marble: {
    frame: 'bg-[#17191D] border-[#DFC490]/22',
    light: '#D8D4CC',
    dark: '#484D56',
    lightCoord: '#3B4048',
    darkCoord: '#E4DFD5',
    lastLight: '#B4BA94',
    lastDark: '#697255',
    textureOverlay:
      'radial-gradient(ellipse at 25% 35%, rgba(255,255,255,0.08) 0%, transparent 55%), radial-gradient(ellipse at 75% 70%, rgba(0,0,0,0.08) 0%, transparent 50%)',
  },
  obsidian: {
    frame: 'bg-[#0E1014] border-white/[0.12]',
    light: '#3E434D',
    dark: '#1C1F25',
    lightCoord: '#B8B1A3',
    darkCoord: '#8C8579',
    lastLight: '#695C42',
    lastDark: '#473D2B',
    textureOverlay:
      'linear-gradient(135deg, rgba(255,255,255,0.03) 0%, transparent 45%)',
  },
};

function squareToGrid(square: string, orientation: 'white' | 'black') {
  const file = square.charCodeAt(0) - 97; // 0..7
  const rank = Number(square[1]) - 1; // 0..7
  if (orientation === 'white') {
    return { col: file, row: 7 - rank };
  }
  return { col: 7 - file, row: rank };
}

function gridToSquare(col: number, row: number, orientation: 'white' | 'black') {
  const file = orientation === 'white' ? col : 7 - col;
  const rank = orientation === 'white' ? 7 - row : row;
  return `${String.fromCharCode(97 + file)}${rank + 1}`;
}

function readBoardPieces(fen: string): Array<{ square: string; type: PieceType; color: PieceSide }> {
  const chess = new Chess(fen);
  const items: Array<{ square: string; type: PieceType; color: PieceSide }> = [];
  for (const row of chess.board()) {
    for (const cell of row) {
      if (cell) {
        items.push({
          square: cell.square,
          type: cell.type as PieceType,
          color: cell.color as PieceSide,
        });
      }
    }
  }
  return items;
}

export const Board2D: React.FC<Board2DProps> = ({
  fen,
  orientation,
  theme,
  lastMove = null,
  arrows = [],
  showArrows = true,
  showCoordinates = true,
  interactive = true,
  shakeTrigger = 0,
  wrongFlashTrigger = 0,
  hintSquare = null,
  onMove,
  className = '',
}) => {
  const boardRef = useRef<HTMLDivElement>(null);
  const nextUidRef = useRef(1);
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null);
  const [dragging, setDragging] = useState<{
    uid: string;
    square: string;
    offsetX: number;
    offsetY: number;
    hoverSquare: string | null;
  } | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<{
    from: string;
    to: string;
    color: PieceSide;
  } | null>(null);
  const [userArrows, setUserArrows] = useState<BoardArrow[]>([]);
  const rightDragStartRef = useRef<string | null>(null);

  const [isShaking, setIsShaking] = useState(false);
  const [isFlashing, setIsFlashing] = useState(false);

  // Sync piece animation identity list whenever FEN changes
  const [pieces, setPieces] = useState<AnimatedPiece[]>(() =>
    readBoardPieces(fen).map((p) => ({
      ...p,
      uid: `p-${nextUidRef.current++}`,
    })),
  );

  useEffect(() => {
    setSelectedSquare(null);
    setPendingPromotion(null);
    setUserArrows([]);
    setPieces((prev) => {
      const nextRaw = readBoardPieces(fen);
      const usedPrev = new Set<string>();
      const matched = new Map<string, AnimatedPiece>();

      // Pass 1: exact same square, color, type
      for (const np of nextRaw) {
        const hit = prev.find(
          (op) =>
            !usedPrev.has(op.uid) &&
            op.square === np.square &&
            op.color === np.color &&
            op.type === np.type,
        );
        if (hit) {
          usedPrev.add(hit.uid);
          matched.set(np.square, hit);
        }
      }

      // Pass 2: match moved piece via lastMove if available
      if (lastMove) {
        const np = nextRaw.find(
          (item) => item.square === lastMove.to && !matched.has(item.square),
        );
        if (np) {
          const hit = prev.find(
            (op) =>
              !usedPrev.has(op.uid) &&
              op.square === lastMove.from &&
              op.color === np.color,
          );
          if (hit) {
            usedPrev.add(hit.uid);
            matched.set(np.square, { ...hit, square: np.square, type: np.type });
          }
        }
      }

      // Pass 3: match closest remaining same color & type (handles castling rook, undo, etc.)
      const result: AnimatedPiece[] = [];
      for (const np of nextRaw) {
        const already = matched.get(np.square);
        if (already) {
          result.push(already);
          continue;
        }
        const candidates = prev.filter(
          (op) =>
            !usedPrev.has(op.uid) &&
            op.color === np.color &&
            op.type === np.type,
        );
        if (candidates.length > 0) {
          const tf = np.square.charCodeAt(0);
          const tr = Number(np.square[1]);
          candidates.sort((a, b) => {
            const da =
              Math.hypot(a.square.charCodeAt(0) - tf, Number(a.square[1]) - tr);
            const db =
              Math.hypot(b.square.charCodeAt(0) - tf, Number(b.square[1]) - tr);
            return da - db;
          });
          const best = candidates[0];
          usedPrev.add(best.uid);
          result.push({ ...best, square: np.square });
        } else {
          result.push({ ...np, uid: `p-${nextUidRef.current++}` });
        }
      }
      return result;
    });
  }, [fen, lastMove]);

  useEffect(() => {
    if (shakeTrigger === 0) return;
    setIsShaking(true);
    const t = window.setTimeout(() => setIsShaking(false), 390);
    return () => window.clearTimeout(t);
  }, [shakeTrigger]);

  useEffect(() => {
    if (wrongFlashTrigger === 0) return;
    setIsFlashing(true);
    const t = window.setTimeout(() => setIsFlashing(false), 480);
    return () => window.clearTimeout(t);
  }, [wrongFlashTrigger]);

  const chessInstance = useMemo(() => new Chess(fen), [fen]);
  const turn = chessInstance.turn();

  const checkedKingSquare = useMemo(() => {
    if (!chessInstance.isCheck()) return null;
    for (const row of chessInstance.board()) {
      for (const cell of row) {
        if (cell && cell.type === 'k' && cell.color === turn) {
          return cell.square;
        }
      }
    }
    return null;
  }, [chessInstance, turn]);

  const legalMovesForSelected = useMemo(() => {
    if (!selectedSquare || !interactive) return [];
    try {
      return chessInstance.moves({
        square: selectedSquare as Square,
        verbose: true,
      });
    } catch {
      return [];
    }
  }, [chessInstance, selectedSquare, interactive]);

  const legalTargetMap = useMemo(() => {
    const map = new Map<string, boolean>();
    for (const m of legalMovesForSelected) {
      map.set(m.to, Boolean(m.captured));
    }
    return map;
  }, [legalMovesForSelected]);

  const tryCommitMove = useCallback(
    (from: string, to: string) => {
      if (!interactive || !onMove || from === to) return;
      const moves = chessInstance.moves({ square: from as Square, verbose: true });
      const matching = moves.filter((m) => m.to === to);
      if (matching.length === 0) {
        return;
      }
      const needsPromo = matching.some((m) => Boolean(m.promotion));
      if (needsPromo) {
        setPendingPromotion({ from, to, color: turn as PieceSide });
        return;
      }
      setSelectedSquare(null);
      onMove(from, to);
    },
    [chessInstance, interactive, onMove, turn],
  );

  const getSquareFromPoint = useCallback(
    (clientX: number, clientY: number): string | null => {
      const rect = boardRef.current?.getBoundingClientRect();
      if (!rect) return null;
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      if (x < 0 || y < 0 || x >= rect.width || y >= rect.height) return null;
      const col = Math.floor((x / rect.width) * 8);
      const row = Math.floor((y / rect.height) * 8);
      return gridToSquare(col, row, orientation);
    },
    [orientation],
  );

  const handleSquareClick = useCallback(
    (square: string) => {
      if (!interactive) return;
      if (selectedSquare && legalTargetMap.has(square)) {
        tryCommitMove(selectedSquare, square);
        return;
      }
      const piece = chessInstance.get(square as Square);
      if (piece && piece.color === turn) {
        setSelectedSquare(square === selectedSquare ? null : square);
      } else {
        setSelectedSquare(null);
      }
    },
    [interactive, selectedSquare, legalTargetMap, tryCommitMove, chessInstance, turn],
  );

  const handlePiecePointerDown = useCallback(
    (e: React.PointerEvent, piece: AnimatedPiece) => {
      if (e.button === 2) {
        rightDragStartRef.current = piece.square;
        return;
      }
      if (!interactive || e.button !== 0) return;
      if (piece.color !== turn) {
        // Allow clicking opponent piece to capture if selected
        if (selectedSquare && legalTargetMap.has(piece.square)) {
          e.preventDefault();
          tryCommitMove(selectedSquare, piece.square);
        }
        return;
      }
      e.preventDefault();
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      setSelectedSquare(piece.square);
      setDragging({
        uid: piece.uid,
        square: piece.square,
        offsetX: 0,
        offsetY: 0,
        hoverSquare: piece.square,
      });
      const startX = e.clientX;
      const startY = e.clientY;
      const target = e.currentTarget as HTMLElement;

      const onMovePtr = (ev: PointerEvent) => {
        const hover = getSquareFromPoint(ev.clientX, ev.clientY);
        setDragging({
          uid: piece.uid,
          square: piece.square,
          offsetX: ev.clientX - startX,
          offsetY: ev.clientY - startY,
          hoverSquare: hover,
        });
      };

      const onUpPtr = (ev: PointerEvent) => {
        target.removeEventListener('pointermove', onMovePtr);
        target.removeEventListener('pointerup', onUpPtr);
        target.removeEventListener('pointercancel', onUpPtr);
        const dropSquare = getSquareFromPoint(ev.clientX, ev.clientY);
        setDragging(null);
        if (dropSquare && dropSquare !== piece.square) {
          tryCommitMove(piece.square, dropSquare);
        }
      };

      target.addEventListener('pointermove', onMovePtr);
      target.addEventListener('pointerup', onUpPtr);
      target.addEventListener('pointercancel', onUpPtr);
    },
    [interactive, turn, selectedSquare, legalTargetMap, getSquareFromPoint, tryCommitMove],
  );

  const handleBoardContextDown = (e: React.PointerEvent) => {
    if (e.button === 2) {
      rightDragStartRef.current = getSquareFromPoint(e.clientX, e.clientY);
    }
  };

  const handleBoardContextUp = (e: React.PointerEvent) => {
    if (e.button === 2 && rightDragStartRef.current) {
      const endSq = getSquareFromPoint(e.clientX, e.clientY);
      const startSq = rightDragStartRef.current;
      rightDragStartRef.current = null;
      if (endSq && endSq !== startSq) {
        setUserArrows((prev) => {
          const exists = prev.some((a) => a.from === startSq && a.to === endSq);
          if (exists) {
            return prev.filter((a) => !(a.from === startSq && a.to === endSq));
          }
          return [...prev, { from: startSq, to: endSq, intent: 'alternative' }];
        });
      }
    }
  };

  const activeStyle = THEME_STYLES[theme];
  const combinedArrows = useMemo(() => {
    const base = showArrows ? arrows : [];
    return [...base, ...userArrows];
  }, [showArrows, arrows, userArrows]);

  const files = orientation === 'white'
    ? ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']
    : ['h', 'g', 'f', 'e', 'd', 'c', 'b', 'a'];
  const ranks = orientation === 'white'
    ? ['8', '7', '6', '5', '4', '3', '2', '1']
    : ['1', '2', '3', '4', '5', '6', '7', '8'];

  return (
    <div
      className={`relative select-none ${isShaking ? 'animate-board-shake' : ''} ${className}`}
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Framed luxury board shell */}
      <div
        className={`relative p-1.5 sm:p-2.5 rounded-lg border shadow-[0_24px_60px_rgba(0,0,0,0.65)] ${activeStyle.frame}`}
      >
        <div
          ref={boardRef}
          className="relative aspect-square w-full overflow-hidden rounded-[4px]"
          onPointerDown={handleBoardContextDown}
          onPointerUp={handleBoardContextUp}
        >
          {/* 64 Squares grid */}
          <div className="grid grid-cols-8 grid-rows-8 w-full h-full">
            {Array.from({ length: 64 }).map((_, idx) => {
              const row = Math.floor(idx / 8);
              const col = idx % 8;
              const square = gridToSquare(col, row, orientation);
              const fileIdx = square.charCodeAt(0) - 97;
              const rankIdx = Number(square[1]) - 1;
              const isLight = (fileIdx + rankIdx) % 2 === 1;
              const isLast =
                lastMove && (lastMove.from === square || lastMove.to === square);
              const isSelected = selectedSquare === square;
              const isHint =
                hintSquare && (hintSquare.from === square || hintSquare.to === square);
              const isCheckedKing = checkedKingSquare === square;
              const isDropHover = dragging?.hoverSquare === square;
              const isLegalTarget = legalTargetMap.has(square);
              const isCaptureTarget = legalTargetMap.get(square) === true;

              return (
                <button
                  key={square}
                  type="button"
                  aria-label={`Square ${square}`}
                  onClick={() => handleSquareClick(square)}
                  className="relative w-full h-full p-0 m-0 border-0 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#C9A96E] cursor-pointer"
                  style={{
                    backgroundColor: isLast
                      ? isLight
                        ? activeStyle.lastLight
                        : activeStyle.lastDark
                      : isLight
                        ? activeStyle.light
                        : activeStyle.dark,
                    backgroundImage: activeStyle.textureOverlay,
                  }}
                >
                  {/* Selected highlight */}
                  {isSelected && (
                    <div className="absolute inset-0 bg-[#C9A96E]/35 pointer-events-none" />
                  )}

                  {/* Hint glow */}
                  {isHint && (
                    <div className="absolute inset-0 ring-2 ring-inset ring-[#2EA073] bg-[#2EA073]/22 pointer-events-none" />
                  )}

                  {/* Check radial halo */}
                  {isCheckedKing && (
                    <div
                      className="absolute inset-0 pointer-events-none"
                      style={{
                        background:
                          'radial-gradient(circle, rgba(207,82,82,0.88) 0%, rgba(207,82,82,0.28) 62%, transparent 80%)',
                      }}
                    />
                  )}

                  {/* Drag hover ring */}
                  {isDropHover && dragging && (
                    <div className="absolute inset-0 ring-2 ring-inset ring-[#F4EFE6]/65 pointer-events-none" />
                  )}

                  {/* Legal move indicator */}
                  {isLegalTarget && !isCaptureTarget && (
                    <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[26%] h-[26%] rounded-full bg-[#101216]/35 ring-1 ring-[#F4EFE6]/20 pointer-events-none" />
                  )}
                  {isLegalTarget && isCaptureTarget && (
                    <span className="absolute inset-[7%] rounded-full border-[3px] border-[#101216]/38 pointer-events-none" />
                  )}

                  {/* Rank coordinate (left edge) */}
                  {showCoordinates && col === 0 && (
                    <span
                      className="absolute top-[5%] left-[7%] text-[10px] sm:text-[11px] font-mono font-semibold leading-none pointer-events-none"
                      style={{ color: isLight ? activeStyle.lightCoord : activeStyle.darkCoord }}
                    >
                      {ranks[row]}
                    </span>
                  )}

                  {/* File coordinate (bottom edge) */}
                  {showCoordinates && row === 7 && (
                    <span
                      className="absolute bottom-[5%] right-[7%] text-[10px] sm:text-[11px] font-mono font-semibold leading-none pointer-events-none"
                      style={{ color: isLight ? activeStyle.lightCoord : activeStyle.darkCoord }}
                    >
                      {files[col]}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Animated sliding pieces layer */}
          <div className="absolute inset-0 pointer-events-none">
            {pieces.map((piece) => {
              const { col, row } = squareToGrid(piece.square, orientation);
              const isBeingDragged = dragging?.uid === piece.uid;
              const translateX = col * 100;
              const translateY = row * 100;

              return (
                <div
                  key={piece.uid}
                  onPointerDown={(e) => handlePiecePointerDown(e, piece)}
                  className="absolute left-0 top-0 w-[12.5%] h-[12.5%] flex items-center justify-center pointer-events-auto touch-none"
                  style={{
                    transform: isBeingDragged
                      ? `translate3d(${translateX}%, ${translateY}%, 0) translate(${dragging.offsetX}px, ${dragging.offsetY}px) scale(1.12)`
                      : `translate3d(${translateX}%, ${translateY}%, 0)`,
                    transition: isBeingDragged
                      ? 'none'
                      : 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)',
                    zIndex: isBeingDragged ? 40 : 10,
                    cursor:
                      interactive && piece.color === turn
                        ? isBeingDragged
                          ? 'grabbing'
                          : 'grab'
                        : interactive && selectedSquare
                          ? 'pointer'
                          : 'default',
                    filter: isBeingDragged
                      ? 'drop-shadow(0 12px 16px rgba(0, 0, 0, 0.55))'
                      : undefined,
                  }}
                >
                  <ChessPieceSvg
                    type={piece.type}
                    color={piece.color}
                    className="w-[88%] h-[88%]"
                  />
                </div>
              );
            })}
          </div>

          {/* Arrow overlay layer */}
          {combinedArrows.length > 0 && (
            <svg
              viewBox="0 0 800 800"
              className="absolute inset-0 w-full h-full pointer-events-none z-20"
            >
              <defs>
                <marker
                  id="arrow-main"
                  markerWidth="4.2"
                  markerHeight="4.2"
                  refX="2.7"
                  refY="2.1"
                  orient="auto"
                >
                  <polygon points="0 0, 4.2 2.1, 0 4.2" fill="#2EA073" />
                </marker>
                <marker
                  id="arrow-alternative"
                  markerWidth="4.2"
                  markerHeight="4.2"
                  refX="2.7"
                  refY="2.1"
                  orient="auto"
                >
                  <polygon points="0 0, 4.2 2.1, 0 4.2" fill="#D49435" />
                </marker>
                <marker
                  id="arrow-trap"
                  markerWidth="4.2"
                  markerHeight="4.2"
                  refX="2.7"
                  refY="2.1"
                  orient="auto"
                >
                  <polygon points="0 0, 4.2 2.1, 0 4.2" fill="#CF5252" />
                </marker>
              </defs>

              {combinedArrows.map((arrow, idx) => {
                const start = squareToGrid(arrow.from, orientation);
                const end = squareToGrid(arrow.to, orientation);
                const x1 = start.col * 100 + 50;
                const y1 = start.row * 100 + 50;
                const x2 = end.col * 100 + 50;
                const y2 = end.row * 100 + 50;
                const dx = x2 - x1;
                const dy = y2 - y1;
                const len = Math.hypot(dx, dy);
                if (len < 1) return null;
                const nx = dx / len;
                const ny = dy / len;
                const trimEnd = 24;
                const trimStart = 12;

                const strokeColor =
                  arrow.intent === 'main'
                    ? '#2EA073'
                    : arrow.intent === 'alternative'
                      ? '#D49435'
                      : '#CF5252';

                return (
                  <line
                    key={`${arrow.from}-${arrow.to}-${arrow.intent}-${idx}`}
                    x1={x1 + nx * trimStart}
                    y1={y1 + ny * trimStart}
                    x2={x2 - nx * trimEnd}
                    y2={y2 - ny * trimEnd}
                    stroke={strokeColor}
                    strokeWidth="15"
                    strokeOpacity="0.82"
                    strokeLinecap="round"
                    markerEnd={`url(#arrow-${arrow.intent})`}
                  />
                );
              })}
            </svg>
          )}

          {/* Wrong move crimson flash */}
          {isFlashing && (
            <div className="absolute inset-0 bg-[#CF5252]/40 pointer-events-none z-30 animate-wrong-flash" />
          )}

          {/* Promotion picker */}
          {pendingPromotion && (
            <div className="absolute inset-0 bg-[#0D0E10]/70 z-50 flex items-center justify-center p-2">
              <div className="flex flex-col sm:flex-row items-center gap-1.5 sm:gap-2 p-2.5 rounded-lg bg-[#181B20] border border-[#C9A96E]/35 shadow-2xl max-w-full">
                <div className="flex items-center gap-1 sm:gap-2">
                  {(['q', 'r', 'b', 'n'] as PieceType[]).map((promo) => (
                    <button
                      key={promo}
                      type="button"
                      onClick={() => {
                        onMove?.(pendingPromotion.from, pendingPromotion.to, promo);
                        setPendingPromotion(null);
                        setSelectedSquare(null);
                      }}
                      className="w-12 h-12 sm:w-14 sm:h-14 p-1.5 rounded-md hover:bg-[#C9A96E]/20 transition-colors cursor-pointer"
                      aria-label={`Promote to ${promo}`}
                    >
                      <ChessPieceSvg type={promo} color={pendingPromotion.color} />
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setPendingPromotion(null)}
                  className="sm:ml-1 px-3 py-1.5 sm:py-2 text-xs text-[#A39B8F] hover:text-[#F4EFE6] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
