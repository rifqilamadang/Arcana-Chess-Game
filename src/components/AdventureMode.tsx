import { useState, useEffect, useMemo, useCallback } from "react";
import { Chess, Square } from "chess.js";
import Board from "./Board";
import { BoardTheme } from "./SetupScreen";
import { playMoveSound, playCaptureSound, playWinSound, playCheckSound } from "../utils/audio";
import { cn } from "../utils/cn";
import { SvgPiece } from "./SvgPieces";

interface AdventureLevel {
  id: number;
  title: string;
  titleId: string;
  description: string;
  descriptionId: string;
  guide: string;
  guideId: string;
  setupFen: string;
  isComplete: (game: Chess, moveCount: number) => boolean;
  isFailed?: (game: Chess, moveCount: number) => boolean;
  hint: string;
  hintId: string;
}

const LEVELS: AdventureLevel[] = [
  {
    id: 1,
    title: "Level 1: Pawn Rush & Promotion",
    titleId: "Level 1: Langkah Pion & Promosi",
    description: "Learn how the pawn moves and promotes. Pawns move forward and capture diagonally. Push your pawn to the end of the board (row 8) and promote it to a Queen to win!",
    descriptionId: "Pelajari cara melangkah pion dan promosi. Pion bergerak maju dan memakan secara diagonal. Dorong pion Anda hingga ujung papan (baris 8) dan ubah menjadi Ratu (Queen) untuk menang!",
    guide: "Select the pawn on e7 and move it forward to e8, then select the Queen to promote.",
    guideId: "Pilih pion di e7 lalu jalankan maju ke e8, kemudian pilih Ratu (Q) untuk promosi.",
    setupFen: "8/4P3/8/8/8/8/8/4k2K w - - 0 1",
    isComplete: (game) => {
      const board = game.board();
      for (const row of board) {
        for (const sq of row) {
          if (sq && sq.type === "q" && sq.color === "w") {
            return true;
          }
        }
      }
      return false;
    },
    hint: "Move the pawn on e7 to e8, then choose the Queen (Q) to promote.",
    hintId: "Jalankan pion dari e7 ke e8, lalu pilih opsi Ratu (Q) saat jendela promosi muncul.",
  },
  {
    id: 2,
    title: "Level 2: The Knight's Jump",
    titleId: "Level 2: Lompatan Kuda (Knight)",
    description: "Knights move in an 'L' shape and can jump over other pieces. In this challenge, use your Knight to capture all 3 Black pawns. Avoid losing your Knight!",
    descriptionId: "Kuda melompat dengan bentuk huruf 'L' dan dapat melewati bidak lain. Dalam tantangan ini, gunakan Kuda Anda untuk memakan ke-3 pion hitam. Jangan sampai Kuda Anda dimakan lawan!",
    setupFen: "8/6p1/8/5p1p/8/5N2/8/2k4K w - - 0 1",
    guide: "Find the L-shaped path to capture the pawns on f5, g7, and h5.",
    guideId: "Temukan jalur berbentuk L untuk memakan pion hitam di f5, g7, dan h5.",
    isComplete: (game) => {
      const board = game.board();
      let pawnCount = 0;
      for (const row of board) {
        for (const sq of row) {
          if (sq && sq.type === "p" && sq.color === "b") {
            pawnCount++;
          }
        }
      }
      return pawnCount === 0;
    },
    isFailed: (game) => {
      const board = game.board();
      let knightExists = false;
      for (const row of board) {
        for (const sq of row) {
          if (sq && sq.type === "n" && sq.color === "w") {
            knightExists = true;
          }
        }
      }
      return !knightExists;
    },
    hint: "A Knight moves 2 squares in one direction and 1 square to the side. Plan your jumps to land on the pawns.",
    hintId: "Kuda melangkah 2 kotak ke depan/belakang/samping dan 1 kotak berbelok. Rencanakan langkah agar mendarat tepat di posisi pion lawan.",
  },
  {
    id: 3,
    title: "Level 3: Scholar's Mate-in-One",
    titleId: "Level 3: Skakmat Satu Langkah (Scholar's Mate)",
    description: "Checkmate is the ultimate goal! Find the single move that traps the Black King, leaving them with no legal moves to escape check.",
    descriptionId: "Skakmat adalah tujuan utama permainan! Temukan satu langkah jitu untuk mengunci Raja Hitam hingga tidak memiliki jalan keluar sama sekali.",
    setupFen: "r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/8/PPPP1PPP/RNBQK1NR w KQkq - 4 3",
    guide: "White to move and deliver checkmate in exactly one move. Look at your attacking Queen and Bishop.",
    guideId: "Giliran Putih untuk memberikan skakmat dalam 1 langkah. Perhatikan serangan Ratu (Queen) dan Gajah (Bishop) Anda.",
    isComplete: (game) => {
      return game.isCheckmate();
    },
    isFailed: (game, moveCount) => {
      return moveCount >= 1 && !game.isCheckmate();
    },
    hint: "The Queen on d1 can capture the pawn on f7, guarded by the white Bishop on c4. Checkmate!",
    hintId: "Ratu di d1 dapat memakan pion di f7 dengan perlindungan dari Gajah putih di c4. Itu adalah skakmat langsung!",
  },
];

interface AdventureModeProps {
  theme: BoardTheme;
  onExit: () => void;
  playerColor?: "w" | "b";
}

export default function AdventureMode({ theme, onExit }: AdventureModeProps) {
  const [lang, setLang] = useState<"id" | "en">("id");
  const [currentLevelIdx, setCurrentLevelIdx] = useState(0);
  const currentLevel = LEVELS[currentLevelIdx];

  const [game, setGame] = useState(() => new Chess(currentLevel.setupFen));
  const [selected, setSelected] = useState<Square | null>(null);
  const [moveCount, setMoveCount] = useState(0);
  const [status, setStatus] = useState<"playing" | "complete" | "failed">("playing");
  const [showHint, setShowHint] = useState(false);
  const [promotionPending, setPromotionPending] = useState<{
    from: Square;
    to: Square;
  } | null>(null);

  useEffect(() => {
    setGame(new Chess(currentLevel.setupFen));
    setSelected(null);
    setMoveCount(0);
    setStatus("playing");
    setShowHint(false);
    setPromotionPending(null);
  }, [currentLevelIdx, currentLevel]);

  const legalTargets = useMemo<Square[]>(() => {
    if (!selected) return [];
    return game
      .moves({ square: selected, verbose: true })
      .map((m) => m.to as Square);
  }, [game, selected]);

  const inCheckSquare = useMemo<Square | null>(() => {
    if (!game.inCheck()) return null;
    const color = game.turn();
    for (const row of game.board()) {
      for (const sq of row) {
        if (sq && sq.type === "k" && sq.color === color) {
          return sq.square as Square;
        }
      }
    }
    return null;
  }, [game]);

  const lastMove = useMemo(() => {
    const hist = game.history({ verbose: true });
    if (hist.length === 0) return null;
    const m = hist[hist.length - 1];
    return { from: m.from as Square, to: m.to as Square };
  }, [game]);

  const checkLevelStatus = (g: Chess, count: number) => {
    if (currentLevel.isComplete(g, count)) {
      setStatus("complete");
      playWinSound();
    } else if (
      currentLevel.isFailed?.(g, count) ||
      (currentLevelIdx === 2 && count >= 1 && !g.isCheckmate())
    ) {
      setStatus("failed");
      playCheckSound();
    }
  };

  const handleSquareClick = useCallback(
    (sq: Square) => {
      if (status !== "playing") return;

      const piece = game.get(sq);

      if (selected && legalTargets.includes(sq)) {
        const movingPiece = game.get(selected);

        // Capture sound check
        const isCapture = !!piece;

        // Check for promotion
        if (
          movingPiece &&
          movingPiece.type === "p" &&
          ((movingPiece.color === "w" && sq[1] === "8") ||
            (movingPiece.color === "b" && sq[1] === "1"))
        ) {
          setPromotionPending({ from: selected, to: sq });
          return;
        }

        const g = new Chess(game.fen());
        try {
          const m = g.move({ from: selected, to: sq });
          if (m) {
            if (isCapture) playCaptureSound();
            else playMoveSound();

            const nextCount = moveCount + 1;
            setMoveCount(nextCount);
            setGame(g);
            setSelected(null);
            checkLevelStatus(g, nextCount);

            if (currentLevelIdx === 2 && !g.isCheckmate()) {
              setStatus("failed");
              playCheckSound();
            }
          }
        } catch {
          setSelected(null);
        }
        return;
      }

      if (piece && piece.color === game.turn()) {
        setSelected(sq);
      } else {
        setSelected(null);
      }
    },
    [game, selected, legalTargets, moveCount, status, currentLevelIdx]
  );

  const handlePromotionSelect = (piece: "q" | "r" | "b" | "n") => {
    if (!promotionPending) return;
    const g = new Chess(game.fen());
    try {
      const m = g.move({
        from: promotionPending.from,
        to: promotionPending.to,
        promotion: piece,
      });
      if (m) {
        playMoveSound();
        const nextCount = moveCount + 1;
        setMoveCount(nextCount);
        setGame(g);
        setPromotionPending(null);
        setSelected(null);
        checkLevelStatus(g, nextCount);
      }
    } catch {
      setPromotionPending(null);
      setSelected(null);
    }
  };

  const resetLevel = () => {
    setGame(new Chess(currentLevel.setupFen));
    setSelected(null);
    setMoveCount(0);
    setStatus("playing");
    setPromotionPending(null);
    setShowHint(false);
  };

  const nextLevel = () => {
    if (currentLevelIdx < LEVELS.length - 1) {
      setCurrentLevelIdx((prev) => prev + 1);
    } else {
      onExit();
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-4 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-stone-800 pb-4 gap-4">
        <div>
          <span className="text-xs font-semibold text-amber-500 uppercase tracking-widest">
            {lang === "id" ? "Mode Belajar Catur Interaktif" : "Adventure Learning Mode"}
          </span>
          <h2 className="text-2xl font-bold text-stone-100 mt-0.5">
            {lang === "id" ? currentLevel.titleId : currentLevel.title}
          </h2>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex bg-stone-950 p-1 rounded-lg border border-stone-800">
            <button
              onClick={() => setLang("id")}
              className={cn(
                "px-2.5 py-1 text-xs font-bold rounded transition-colors",
                lang === "id" ? "bg-amber-600 text-stone-950" : "text-stone-400 hover:text-stone-200"
              )}
            >
              ID
            </button>
            <button
              onClick={() => setLang("en")}
              className={cn(
                "px-2.5 py-1 text-xs font-bold rounded transition-colors",
                lang === "en" ? "bg-amber-600 text-stone-950" : "text-stone-400 hover:text-stone-200"
              )}
            >
              EN
            </button>
          </div>
          <button
            onClick={onExit}
            className="bg-stone-850 hover:bg-stone-800 border border-stone-700 text-stone-300 hover:text-stone-100 px-4 py-2 rounded-lg text-sm font-semibold transition-all"
          >
            {lang === "id" ? "Keluar Menu" : "Exit to Menu"}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6 lg:gap-8 items-start">
        {/* Play Board Area */}
        <div className="flex flex-col items-center">
          {status === "complete" && (
            <div className="w-full max-w-[560px] mb-4 bg-green-500/20 border border-green-500/30 text-green-300 p-4 rounded-xl text-center space-y-2">
              <div className="font-bold text-lg">🎉 {lang === "id" ? "Level Selesai!" : "Level Completed!"}</div>
              <div className="text-sm">{lang === "id" ? "Hebat! Anda berhasil menyelesaikan tutorial ini." : "Great job completing this tutorial challenge."}</div>
              <button
                onClick={nextLevel}
                className="mt-2 bg-green-500 hover:bg-green-400 text-stone-950 font-bold px-5 py-2 rounded-lg text-sm transition-all"
              >
                {currentLevelIdx === LEVELS.length - 1
                  ? (lang === "id" ? "Selesai Belajar" : "Finish Adventure")
                  : (lang === "id" ? "Tantangan Berikutnya ➜" : "Next Challenge ➜")}
              </button>
            </div>
          )}

          {status === "failed" && (
            <div className="w-full max-w-[560px] mb-4 bg-red-500/20 border border-red-500/30 text-red-300 p-4 rounded-xl text-center space-y-2">
              <div className="font-bold text-lg">❌ {lang === "id" ? "Gagal Menyelesaikan" : "Challenge Failed"}</div>
              <div className="text-sm">{lang === "id" ? "Bidak Anda habis atau langkah tidak sesuai target." : "You did not complete the objective or lost your pieces."}</div>
              <button
                onClick={resetLevel}
                className="mt-2 bg-red-500 hover:bg-red-400 text-white font-bold px-5 py-2 rounded-lg text-sm transition-all"
              >
                {lang === "id" ? "Coba Lagi ⟳" : "Try Again ⟳"}
              </button>
            </div>
          )}

          <Board
            game={game}
            selected={selected}
            legalTargets={legalTargets}
            lastMove={lastMove}
            flipped={false}
            onSquareClick={handleSquareClick}
            inCheckSquare={inCheckSquare}
            theme={theme}
          />
        </div>

        {/* Level details, Selector & Instructions */}
        <div className="space-y-4 w-full">
          {/* Level Selector */}
          <div className="bg-stone-900/60 border border-stone-800 rounded-xl p-4 space-y-2">
            <h4 className="text-xs font-bold text-stone-400 uppercase tracking-wider mb-2">
              {lang === "id" ? "Pilih Level Belajar" : "Select Lesson"}
            </h4>
            <div className="grid grid-cols-3 gap-2">
              {LEVELS.map((lvl, index) => (
                <button
                  key={lvl.id}
                  onClick={() => setCurrentLevelIdx(index)}
                  className={cn(
                    "py-2 rounded-lg border text-xs font-bold transition-all",
                    currentLevelIdx === index
                      ? "bg-amber-600 border-amber-500 text-stone-950"
                      : "bg-stone-950 border-stone-850 text-stone-400 hover:bg-stone-900"
                  )}
                >
                  Lvl {lvl.id}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-stone-900/60 border border-stone-800 rounded-xl p-5 space-y-4">
            <h3 className="text-lg font-bold text-amber-200">{lang === "id" ? "Tantangan Utama" : "Objective"}</h3>
            <p className="text-stone-300 text-sm leading-relaxed">
              {lang === "id" ? currentLevel.descriptionId : currentLevel.description}
            </p>

            <div className="bg-stone-950 p-4 rounded-lg border border-stone-800">
              <div className="text-xs text-stone-450 font-bold mb-1 uppercase tracking-wider">
                {lang === "id" ? "Panduan Langkah" : "Step-by-Step Guide"}
              </div>
              <p className="text-stone-205 text-xs leading-relaxed">
                {lang === "id" ? currentLevel.guideId : currentLevel.guide}
              </p>
            </div>

            <div className="flex justify-between items-center text-xs text-stone-400">
              <span>{lang === "id" ? "Jumlah Langkah" : "Moves"}: {moveCount}</span>
              <button
                onClick={() => setShowHint((h) => !h)}
                className="text-amber-500 hover:text-amber-400 transition-colors underline font-medium"
              >
                {showHint ? (lang === "id" ? "Sembunyikan Petunjuk" : "Hide Hint") : (lang === "id" ? "Tampilkan Petunjuk" : "Show Hint")}
              </button>
            </div>

            {showHint && (
              <div className="bg-amber-500/10 border border-amber-500/20 text-amber-250 p-3 rounded-lg text-xs leading-relaxed">
                <strong>💡 {lang === "id" ? "Petunjuk" : "Hint"}:</strong> {lang === "id" ? currentLevel.hintId : currentLevel.hint}
              </div>
            )}

            <button
              onClick={resetLevel}
              className="w-full bg-stone-800 hover:bg-stone-700 text-stone-300 hover:text-stone-100 font-bold py-2.5 rounded-lg transition-all text-xs"
            >
              {lang === "id" ? "Ulangi Papan ⟳" : "Reset Board ⟳"}
            </button>
          </div>

          <div className="bg-stone-900/40 border border-stone-850 rounded-xl p-4 text-xs text-stone-500">
            <h4 className="font-bold text-stone-400 mb-1">{lang === "id" ? "Tentang Mode Petualangan" : "About Adventure Mode"}</h4>
            {lang === "id"
              ? "Kami mendesain level ini agar pemula catur lebih mudah menguasai bidak tertentu secara terisolasi tanpa stres."
              : "Our chess lessons help beginners build confidence by isolating specific board mechanics. Focus on one goal at a time!"}
          </div>
        </div>
      </div>

      {promotionPending && (
        <div className="fixed inset-0 z-50 bg-[#0D0B1A]/85 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-[#1A1628] border border-[#C9A227]/30 rounded-2xl p-6 shadow-[0_0_40px_rgba(201,162,39,0.1)] max-w-xs w-full text-center">
            <h3 className="text-base font-black font-cinzel text-[#C9A227] mb-4 tracking-wider">
              {lang === "id" ? "✧ Ubah Bidak ✧" : "✧ Promote Pawn ✧"}
            </h3>
            <div className="grid grid-cols-4 gap-3">
              {(["q", "r", "b", "n"] as const).map((p) => (
                <button
                  key={p}
                  onClick={() => handlePromotionSelect(p)}
                  className="aspect-square rounded-xl bg-[#0D0B1A] border-2 border-stone-800 hover:border-[#C9A227]/60 hover:bg-[#1A1628] flex flex-col items-center justify-center gap-1 transition-all active:scale-95"
                >
                  <div className="w-3/4 h-3/4 flex items-center justify-center p-0.5">
                    <SvgPiece type={p} color={game.turn() === "w" ? "w" : "b"} theme={theme} />
                  </div>
                  <span className="text-[7px] font-bold text-[#9A8FB5] uppercase tracking-wider">{p.toUpperCase()}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
