import { useMemo } from "react";
import type { Chess, Square } from "chess.js";
import { cn } from "../utils/cn";
import { SvgPiece } from "./SvgPieces";
import type { BoardTheme } from "./SetupScreen";

interface BoardProps {
  game: Chess;
  selected: Square | null;
  legalTargets: Square[];
  lastMove: { from: Square; to: Square } | null;
  flipped: boolean;
  onSquareClick: (sq: Square) => void;
  inCheckSquare: Square | null;
  theme?: BoardTheme;
}

const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"];
const RANKS = ["8", "7", "6", "5", "4", "3", "2", "1"];

const THEME_FRAME: Record<BoardTheme, { border: string; glow: string; label: string }> = {
  classic: { border: "border-[#C9A227]/30", glow: "shadow-[0_0_30px_rgba(201,162,39,0.08)]", label: "text-[#C9A227]/60" },
  emerald: { border: "border-[#52B788]/30", glow: "shadow-[0_0_30px_rgba(82,183,136,0.08)]", label: "text-[#52B788]/60" },
  ocean:   { border: "border-[#7DD3FC]/30", glow: "shadow-[0_0_30px_rgba(125,211,252,0.08)]", label: "text-[#7DD3FC]/60" },
  midnight:{ border: "border-[#A78BFA]/30", glow: "shadow-[0_0_30px_rgba(167,139,250,0.08)]", label: "text-[#A78BFA]/60" },
  crimson: { border: "border-[#FB7185]/30", glow: "shadow-[0_0_30px_rgba(251,113,133,0.08)]", label: "text-[#FB7185]/60" },
};

/** Immersive chess board with decorative arcana frame & theme-coordinated pieces */
export default function Board({
  game, selected, legalTargets, lastMove, flipped, onSquareClick, inCheckSquare, theme = "classic",
}: BoardProps) {
  const board = useMemo(() => game.board(), [game.fen()]);
  const files = flipped ? [...FILES].reverse() : FILES;
  const ranks = flipped ? [...RANKS].reverse() : RANKS;
  const frame = THEME_FRAME[theme];

  const lightColors: Record<BoardTheme, string> = {
    classic: "bg-[#f0d9b5]", emerald: "bg-[#e6eedc]", ocean: "bg-[#e0eaf0]", midnight: "bg-[#e2e8f0]", crimson: "bg-[#ffe4e6]",
  };
  const darkColors: Record<BoardTheme, string> = {
    classic: "bg-[#b58863]", emerald: "bg-[#4b7338]", ocean: "bg-[#3b688c]", midnight: "bg-[#1e1b4b]", crimson: "bg-[#9f1239]",
  };
  const lastLight: Record<BoardTheme, string> = {
    classic: "bg-[#d4e157]/80", emerald: "bg-[#81c784]/80", ocean: "bg-[#4fc3f7]/80", midnight: "bg-[#c084fc]/80", crimson: "bg-[#fda4af]/80",
  };
  const lastDark: Record<BoardTheme, string> = {
    classic: "bg-[#afb42b]/80", emerald: "bg-[#2e7d32]/80", ocean: "bg-[#0277bd]/80", midnight: "bg-[#6b21a8]/80", crimson: "bg-[#be123c]/80",
  };
  const selStyle: Record<BoardTheme, string> = {
    classic: "ring-2 ring-yellow-400/90 bg-amber-500/20", emerald: "ring-2 ring-emerald-400/90 bg-emerald-500/20",
    ocean: "ring-2 ring-sky-400/90 bg-sky-500/20", midnight: "ring-2 ring-purple-400/90 bg-purple-500/20",
    crimson: "ring-2 ring-pink-500/90 bg-pink-500/20",
  };

  return (
    <div className={cn("w-full max-w-full relative", frame.glow)}>
      {/* Ornate top frame */}
      <div className={cn("flex items-center justify-between px-1 pb-1", frame.label)}>
        <div className="flex items-center gap-1 text-[7px] tracking-[0.3em] font-mono uppercase opacity-60">✧ Arena ✧</div>
        <div className="flex items-center gap-1 text-[7px] tracking-[0.3em] font-mono uppercase opacity-60">Arcana ✧</div>
      </div>

      {/* Board + coordinates integrated */}
      <div className={cn("relative overflow-hidden rounded-lg border-2", frame.border, "bg-[#1A1628] p-[3px]")}>
        <div className="grid grid-cols-8 grid-rows-8 w-full aspect-square rounded-md overflow-hidden">
          {ranks.map((rank, ri) =>
            files.map((file, fi) => {
              const sq = (file + rank) as Square;
              const fileIdx = FILES.indexOf(file);
              const rankIdx = RANKS.indexOf(rank);
              const piece = board[rankIdx][fileIdx];
              const isLight = (fileIdx + rankIdx) % 2 === 0;
              const isSelected = selected === sq;
              const isLegal = legalTargets.includes(sq);
              const isLastFrom = lastMove?.from === sq;
              const isLastTo = lastMove?.to === sq;
              const isCheck = inCheckSquare === sq;
              const hasEnemy = isLegal && !!piece;

              const showRankLabel = !flipped ? fi === 0 : fi === 7;
              const showFileLabel = !flipped ? ri === 7 : ri === 0;

              return (
                <button
                  key={sq}
                  onClick={() => onSquareClick(sq)}
                  className={cn(
                    "relative flex items-center justify-center w-full h-full min-w-0 min-h-0 outline-none transition-colors duration-150",
                    isLight ? lightColors[theme] : darkColors[theme],
                    (isLastFrom || isLastTo) && (isLight ? lastLight[theme] : lastDark[theme]),
                    isSelected && selStyle[theme],
                    isCheck && "!bg-red-500/70 ring-2 ring-red-500 z-10",
                    "active:brightness-110"
                  )}
                  aria-label={piece ? `${piece.color === "w" ? "White" : "Black"} ${piece.type} on ${sq.toUpperCase()}` : `${sq.toUpperCase()}, empty`}
                  style={{ WebkitTapHighlightColor: "transparent" }}
                >
                  {/* Rank label inside */}
                  {showRankLabel && (
                    <span className={cn(
                      "absolute top-[1px] left-[2px] leading-none pointer-events-none text-[clamp(6px,1.2vw,9px)] font-bold",
                      isLight ? "text-[#7B5F3F]/60" : "text-[#F0E6FF]/50"
                    )} aria-hidden>{rank}</span>
                  )}
                  {/* File label inside */}
                  {showFileLabel && (
                    <span className={cn(
                      "absolute bottom-[1px] right-[2px] leading-none pointer-events-none text-[clamp(6px,1.2vw,9px)] font-bold",
                      isLight ? "text-[#7B5F3F]/60" : "text-[#F0E6FF]/50"
                    )} aria-hidden>{file.toUpperCase()}</span>
                  )}

                  {/* Piece SVG */}
                  {piece && (
                    <div className={cn(
                      "w-[82%] h-[82%] flex items-center justify-center pointer-events-none select-none z-10",
                      "drop-shadow-[0_2px_1px_rgba(0,0,0,0.2)]",
                      isSelected && "animate-[float_1.5s_infinite_ease-in-out]"
                    )}>
                      <SvgPiece type={piece.type} color={piece.color} theme={theme} />
                    </div>
                  )}

                  {/* Legal move dots */}
                  {isLegal && !hasEnemy && (
                    <span className="absolute w-[26%] h-[26%] rounded-full bg-amber-500/60 pointer-events-none z-20 shadow-[0_0_6px_rgba(201,162,39,0.5)]" />
                  )}
                  {isLegal && hasEnemy && (
                    <span className="absolute inset-[6%] rounded-full ring-3 ring-red-500/85 pointer-events-none z-20" />
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Corner decorations */}
      <div className={cn("flex items-center justify-between px-1 pt-1", frame.label)}>
        <span className="text-[8px] opacity-40 font-mono">◈</span>
        <span className="text-[8px] opacity-40 font-mono">◈</span>
      </div>
    </div>
  );
}
