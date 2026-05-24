import type { Chess, Color, PieceSymbol } from "chess.js";
import { SvgPiece } from "./SvgPieces";
import type { BoardTheme } from "./SetupScreen";

interface CapturedPiecesProps {
  game: Chess;
  theme?: BoardTheme;
}

const ORDER: PieceSymbol[] = ["q", "r", "b", "n", "p"];

function getCaptured(game: Chess, capturedColor: Color): PieceSymbol[] {
  const start: Record<PieceSymbol, number> = { p: 8, n: 2, b: 2, r: 2, q: 1, k: 1 };
  const remaining: Record<PieceSymbol, number> = { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 };
  for (const row of game.board()) {
    for (const sq of row) {
      if (sq && sq.color === capturedColor) remaining[sq.type]++;
    }
  }
  const captured: PieceSymbol[] = [];
  for (const p of ORDER) {
    const diff = start[p] - remaining[p];
    for (let i = 0; i < diff; i++) captured.push(p);
  }
  return captured;
}

export default function CapturedPieces({ game, theme = "classic" }: CapturedPiecesProps) {
  const whiteCap = getCaptured(game, "b");
  const blackCap = getCaptured(game, "w");

  return (
    <div className="bg-[#1A1628] border border-stone-800/70 rounded-xl p-3">
      <div className="text-[9px] font-bold text-[#9A8FB5] uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
        <span>⚔</span> Tangkapan
      </div>
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <span className="text-[9px] text-stone-500 font-semibold w-14 shrink-0">Putih:</span>
          <div className="flex flex-wrap min-h-[18px] gap-px">
            {whiteCap.length === 0 ? (
              <span className="text-[8px] text-stone-600 italic">—</span>
            ) : (
              whiteCap.map((p, i) => (
                <div key={i} className="w-[15px] h-[15px] flex items-center justify-center">
                  <SvgPiece type={p} color="b" theme={theme} />
                </div>
              ))
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[9px] text-stone-500 font-semibold w-14 shrink-0">Hitam:</span>
          <div className="flex flex-wrap min-h-[18px] gap-px">
            {blackCap.length === 0 ? (
              <span className="text-[8px] text-stone-600 italic">—</span>
            ) : (
              blackCap.map((p, i) => (
                <div key={i} className="w-[15px] h-[15px] flex items-center justify-center">
                  <SvgPiece type={p} color="w" theme={theme} />
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
