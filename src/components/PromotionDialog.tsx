import type { Color, PieceSymbol } from "chess.js";
import { SvgPiece } from "./SvgPieces";
import { cn } from "../utils/cn";
import type { BoardTheme } from "./SetupScreen";

interface PromotionDialogProps {
  color: Color;
  onSelect: (piece: PieceSymbol) => void;
  onCancel: () => void;
  theme?: BoardTheme;
}

const OPTIONS: PieceSymbol[] = ["q", "r", "b", "n"];
const PIECE_LABELS: Record<PieceSymbol, string> = { q: "Queen", r: "Rook", b: "Bishop", n: "Knight", k: "King", p: "Pawn" };

export default function PromotionDialog({ color, onSelect, onCancel, theme = "classic" }: PromotionDialogProps) {
  return (
    <div
      className="fixed inset-0 z-50 bg-[#0D0B1A]/85 flex items-center justify-center p-4 backdrop-blur-sm"
      onClick={onCancel}
    >
      <div
        className="bg-[#1A1628] border border-[#C9A227]/30 rounded-3xl p-6 shadow-[0_0_50px_rgba(201,162,39,0.1)] max-w-xs w-full"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="text-center mb-5">
          <h3 className="text-lg font-black font-cinzel text-[#C9A227] tracking-wider">✧ Promosi ✧</h3>
          <p className="text-[9px] text-[#9A8FB5] mt-1">Pilih bidak untuk menggantikan pion</p>
        </div>
        <div className="grid grid-cols-4 gap-3">
          {OPTIONS.map((p) => (
            <button
              key={p}
              onClick={() => onSelect(p)}
              className={cn(
                "aspect-square rounded-2xl flex flex-col items-center justify-center gap-1 transition-all border-2 cursor-pointer",
                "bg-[#0D0B1A] border-stone-800 hover:border-[#C9A227]/60 hover:bg-[#1A1628]",
                "active:scale-90 hover:shadow-[0_0_15px_rgba(201,162,39,0.15)]"
              )}
              aria-label={p}
            >
              <div className="w-[72%] h-[72%] flex items-center justify-center p-1">
                <SvgPiece type={p} color={color} theme={theme} />
              </div>
              <span className="text-[7px] font-bold text-[#9A8FB5] tracking-wider uppercase">
                {PIECE_LABELS[p]}
              </span>
            </button>
          ))}
        </div>
        <button
          onClick={onCancel}
          className="mt-4 w-full py-2.5 text-[10px] font-bold text-stone-500 hover:text-stone-300 transition-colors rounded-xl border border-stone-800 hover:border-stone-700"
        >
          Batal
        </button>
      </div>
    </div>
  );
}
