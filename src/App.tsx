import { useCallback, useEffect, useMemo, useState, useRef } from "react";
import { Chess, Square } from "chess.js";
import Board from "./components/Board";
import PromotionDialog from "./components/PromotionDialog";
import CapturedPieces from "./components/CapturedPieces";
import { SetupConfig, LeaderboardEntry, BoardTheme } from "./components/SetupScreen";
import AdventureMode from "./components/AdventureMode";
import { findBestMove, type Difficulty } from "./chess/ai";
import { cn } from "./utils/cn";
import { playMoveSound, playCaptureSound, playWinSound, playCheckSound, isMusicActive, startBackgroundMusic, stopBackgroundMusic, setSfxVolume, setMusicVolume } from "./utils/audio";

type PromotionPending = {
  from: Square;
  to: Square;
  color: "w" | "b";
} | null;

export default function App() {
  // Mobile-first Screen State Machine
  // "splash" -> "home" (after loading) -> "playing" (during actual game or adventure)
  const [appState, setAppState] = useState<"splash" | "home" | "playing">("splash");
  
  // Navigation Tabs for Bottom Navigation Bar
  // Only accessible when appState is "home"
  const [activeTab, setActiveTab] = useState<"main" | "rules" | "leaderboard" | "settings">("main");

  // Splash Screen progress timer
  const [splashProgress, setSplashProgress] = useState(0);

  // Setup Config
  const [playerName, setPlayerName] = useState("Knight 1");
  const [vsComputer, setVsComputer] = useState(true);
  const [playerColor, setPlayerColor] = useState<"w" | "b">("w");
  const [difficulty, setDifficulty] = useState<Difficulty>("medium");
  const [boardTheme, setBoardTheme] = useState<BoardTheme>("classic");
  const [gameMode, setGameMode] = useState<"classic" | "adventure">("classic");

  // Game Logic States
  const [game, setGame] = useState(() => new Chess());
  const [selected, setSelected] = useState<Square | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [promotion, setPromotion] = useState<PromotionPending>(null);
  const [thinking, setThinking] = useState(false);
  const [fenKey, setFenKey] = useState(0);
  const [loggedResult, setLoggedResult] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);

  // Bottom Sheet Modal selection for starting game
  const [showSetupSheet, setShowSetupSheet] = useState(false);

  // Undo Constraints
  const [undosRemaining, setUndosRemaining] = useState(2);
  const [maxUndos, setMaxUndos] = useState(2);

  // Game Timers (White and Black) - 5 minutes default (300 seconds)
  const [whiteTime, setWhiteTime] = useState(300);
  const [blackTime, setBlackTime] = useState(300);

  // Local Leaderboard
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);

  // Toast notifications
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastVisible, setToastVisible] = useState(false);
  const toastTimeoutRef = useRef<any>(null);

  // Audio preferences
  const [musicOn, setMusicOn] = useState(isMusicActive());
  const [sfxVolVal, setSfxVolVal] = useState(50);
  const [musicVolVal, setMusicVolVal] = useState(20);

  // Load leaderboard & settings initially
  useEffect(() => {
    const saved = localStorage.getItem("chess_leaderboard");
    if (saved) {
      try {
        setLeaderboard(JSON.parse(saved));
      } catch {}
    }
    const savedName = localStorage.getItem("chess_player_name");
    if (savedName) {
      setPlayerName(savedName);
    }
  }, []);

  // Splash Screen progress emulation
  useEffect(() => {
    if (appState !== "splash") return;
    const interval = setInterval(() => {
      setSplashProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setTimeout(() => {
            setAppState("home");
          }, 300);
          return 100;
        }
        return prev + 4;
      });
    }, 60);

    return () => clearInterval(interval);
  }, [appState]);

  // Game turn timers ticking — PAUSED when it's AI's turn
  useEffect(() => {
    if (appState !== "playing" || gameMode === "adventure" || game.isGameOver()) {
      return;
    }
    
    // If vs computer and it's NOT the player's turn, pause the timer
    if (vsComputer && game.turn() !== playerColor) {
      return;
    }

    const timer = setInterval(() => {
      const activeColor = game.turn();
      if (activeColor === "w") {
        setWhiteTime((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            recordLeaderboardResult("Loss");
            return 0;
          }
          return prev - 1;
        });
      } else {
        setBlackTime((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            recordLeaderboardResult("Win");
            return 0;
          }
          return prev - 1;
        });
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [appState, gameMode, game, fenKey, vsComputer, playerColor]);

  // Set initial board flipped status based on player color choice
  useEffect(() => {
    if (appState === "playing" && vsComputer) {
      setFlipped(playerColor === "b");
    }
  }, [appState, vsComputer, playerColor]);

  // Re-create chess instance with each move so React picks up changes
  const updateGame = useCallback((g: Chess) => {
    const ng = new Chess(g.fen());
    setGame(ng);
    setFenKey((k) => k + 1);
  }, []);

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

  // Show customized top toast notification
  const showToast = useCallback((msg: string) => {
    if (toastTimeoutRef.current) {
      clearTimeout(toastTimeoutRef.current);
    }
    setToastMessage(msg);
    setToastVisible(true);
    toastTimeoutRef.current = setTimeout(() => {
      setToastVisible(false);
    }, 2000);
  }, []);

  const tryMove = useCallback(
    (from: Square, to: Square, promotionPiece?: "q" | "r" | "b" | "n") => {
      const g = new Chess(game.fen());
      try {
        const isCapture = !!g.get(to);
        const move = g.move({
          from,
          to,
          promotion: promotionPiece,
        });
        if (move) {
          if (isCapture) playCaptureSound();
          else playMoveSound();

          // Haptic feedback support
          if (navigator.vibrate) {
            navigator.vibrate(30);
          }

          updateGame(g);
          setSelected(null);

          // Toast notifications on checks/moves
          if (g.inCheck()) {
            showToast("⚠️ SKAK! / CHECK!");
          } else {
            showToast(g.turn() === "w" ? "Giliran Putih ♟" : "Giliran Hitam ♟");
          }

          return true;
        }
      } catch {
        // Play error/haptic bounce
        if (navigator.vibrate) {
          navigator.vibrate([20, 10, 20]);
        }
        return false;
      }
      return false;
    },
    [game, updateGame, showToast],
  );

  const handleSquareClick = useCallback(
    (sq: Square) => {
      if (game.isGameOver() || thinking) return;
      if (vsComputer && game.turn() !== playerColor) return;

      const piece = game.get(sq);

      // If we have a selection and clicked a legal target
      if (selected && legalTargets.includes(sq)) {
        const movingPiece = game.get(selected);
        if (
          movingPiece &&
          movingPiece.type === "p" &&
          ((movingPiece.color === "w" && sq[1] === "8") ||
            (movingPiece.color === "b" && sq[1] === "1"))
        ) {
          setPromotion({
            from: selected,
            to: sq,
            color: movingPiece.color,
          });
          return;
        }
        tryMove(selected, sq);
        return;
      }

      // Otherwise select new piece if it's ours
      if (piece && piece.color === game.turn()) {
        setSelected(sq);
        // Play micro haptic click
        if (navigator.vibrate) {
          navigator.vibrate(15);
        }
      } else {
        setSelected(null);
      }
    },
    [game, selected, legalTargets, vsComputer, playerColor, thinking, tryMove],
  );

  // Computer AI move trigger
  useEffect(() => {
    if (appState !== "playing") return;
    if (!vsComputer) return;
    if (game.isGameOver()) return;
    if (game.turn() === playerColor) return;

    setThinking(true);
    const timer = setTimeout(() => {
      const g = new Chess(game.fen());
      const move = findBestMove(g, difficulty);
      if (move) {
        const isCapture = !!g.get(move.to);
        g.move(move);
        if (isCapture) playCaptureSound();
        else playMoveSound();
        updateGame(g);
      }
      setThinking(false);
    }, 450);

    return () => {
      clearTimeout(timer);
      setThinking(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appState, vsComputer, playerColor, difficulty, fenKey]);

  const getInitialUndos = useCallback((isComp: boolean, diff: Difficulty) => {
    if (!isComp) return 3;
    if (diff === "easy") return 5;
    if (diff === "medium") return 2;
    return 0; // hard
  }, []);

  const handleNewGame = useCallback(() => {
    const ng = new Chess();
    setGame(ng);
    setSelected(null);
    setPromotion(null);
    setLoggedResult(false);
    
    // Reset timers to 5 minutes
    setWhiteTime(300);
    setBlackTime(300);

    const limit = getInitialUndos(vsComputer, difficulty);
    setUndosRemaining(limit);
    setMaxUndos(limit);
    setFenKey((k) => k + 1);
  }, [vsComputer, difficulty, getInitialUndos]);

  const handleUndo = () => {
    if (undosRemaining <= 0) return;

    const g = new Chess(game.fen());
    
    const historyCount = g.history().length;
    if (historyCount === 0) return;

    if (vsComputer && game.turn() === playerColor) {
      if (historyCount < 2) return;
      g.undo();
      g.undo();
    } else {
      g.undo();
    }
    
    setUndosRemaining((prev) => Math.max(0, prev - 1));
    updateGame(g);
    setSelected(null);
  };

  const handleResign = () => {
    if (window.confirm("Apakah Anda yakin ingin menyerah? / Are you sure you want to resign?")) {
      recordLeaderboardResult(vsComputer ? "Loss" : "Draw");
      handleNewGame();
      setAppState("home");
    }
  };

  const recordLeaderboardResult = (forcedResult?: "Win" | "Loss" | "Draw") => {
    if (loggedResult) return;
    let result: "Win" | "Loss" | "Draw" = forcedResult || "Draw";

    if (!forcedResult) {
      if (game.isCheckmate()) {
        const winner = game.turn() === "w" ? "b" : "w";
        if (vsComputer) {
          result = winner === playerColor ? "Win" : "Loss";
        } else {
          result = "Win";
        }
      }
    }

    const newEntry: LeaderboardEntry = {
      name: playerName,
      mode: vsComputer ? "VS AI" : "Pass & Play",
      difficulty: vsComputer ? difficulty : "N/A",
      result,
      date: new Date().toLocaleDateString(),
    };

    const existing = localStorage.getItem("chess_leaderboard");
    let list: LeaderboardEntry[] = [];
    if (existing) {
      try {
        list = JSON.parse(existing);
      } catch {}
    }
    list.unshift(newEntry);
    const updated = list.slice(0, 15);
    localStorage.setItem("chess_leaderboard", JSON.stringify(updated));
    setLeaderboard(updated);
    setLoggedResult(true);
  };

  const status = useMemo(() => {
    if (game.isCheckmate()) {
      const winner = game.turn() === "w" ? "Black" : "White";
      return { text: `Checkmate — ${winner} wins!`, tone: "win" as const };
    }
    if (game.isStalemate())
      return { text: "Stalemate — Draw", tone: "draw" as const };
    if (game.isThreefoldRepetition())
      return { text: "Draw by repetition", tone: "draw" as const };
    if (game.isInsufficientMaterial())
      return { text: "Draw — insufficient material", tone: "draw" as const };
    if (game.isDraw()) return { text: "Draw", tone: "draw" as const };
    if (game.inCheck()) {
      return {
        text: `${game.turn() === "w" ? "White" : "Black"} is in check`,
        tone: "check" as const,
      };
    }
    return {
      text: `${game.turn() === "w" ? "White" : "Black"} to move`,
      tone: "normal" as const,
    };
  }, [game]);

  // Alert check/win sounds
  useEffect(() => {
    if (appState !== "playing") return;
    if (status.tone === "win") {
      playWinSound();
      recordLeaderboardResult("Win");
    } else if (status.tone === "check") {
      playCheckSound();
    }
  }, [status.tone, appState]);

  const handleStartGame = (config: SetupConfig) => {
    setPlayerName(config.playerName);
    setPlayerColor(config.playerColor);
    setVsComputer(config.vsComputer);
    setDifficulty(config.difficulty);
    setBoardTheme(config.theme);
    setGameMode(config.mode);
    setAppState("playing");

    // Set undo limits instantly to avoid state delay
    const limit = getInitialUndos(config.vsComputer, config.difficulty);
    setUndosRemaining(limit);
    setMaxUndos(limit);

    const ng = new Chess();
    setGame(ng);
    setSelected(null);
    setPromotion(null);
    setLoggedResult(false);
    setWhiteTime(300);
    setBlackTime(300);
    setFenKey((k) => k + 1);
    setShowSetupSheet(false);
  };

  const handleBackToSetup = () => {
    if (appState === "playing" && !game.isGameOver() && gameMode !== "adventure") {
      setShowExitConfirm(true);
    } else {
      setAppState("home");
    }
  };

  // Helper format seconds into MM:SS
  const formatTime = (seconds: number) => {
    const min = Math.floor(seconds / 60);
    const sec = seconds % 60;
    return `${min.toString().padStart(2, "0")}:${sec.toString().padStart(2, "0")}`;
  };

  // Stats Counters from Leaderboard
  const statsSummary = useMemo(() => {
    let wins = 0;
    let draws = 0;
    let losses = 0;
    leaderboard.forEach((e) => {
      if (e.result === "Win") wins++;
      else if (e.result === "Draw") draws++;
      else losses++;
    });
    return { wins, draws, losses };
  }, [leaderboard]);

  const toggleMusic = () => {
    if (musicOn) {
      stopBackgroundMusic();
      setMusicOn(false);
    } else {
      startBackgroundMusic();
      setMusicOn(true);
    }
  };

  const handleMusicVolChange = (val: number) => {
    setMusicVolVal(val);
    setMusicVolume(val / 100);
  };

  const handleSfxVolChange = (val: number) => {
    setSfxVolVal(val);
    setSfxVolume(val / 100);
  };

  return (
    <div className="flex flex-col min-h-screen bg-[#0D0B1A] text-[#F0E6FF] font-raleway select-none justify-between">
      {/* Toast Notice (Fixed to Top) */}
      <div
        className={cn(
          "fixed top-4 left-1/2 transform -translate-x-1/2 z-50 bg-[#7B2FBE] border border-[#C9A227]/40 text-[#F0E6FF] px-5 py-2.5 rounded-full shadow-[0_0_20px_rgba(123,47,190,0.5)] text-sm font-bold transition-all duration-300 pointer-events-none text-center min-w-[200px]",
          toastVisible ? "opacity-100 translate-y-0 scale-100" : "opacity-0 -translate-y-4 scale-95"
        )}
      >
        {toastMessage}
      </div>

      <div className={cn(
        "flex-1 w-full max-w-[430px] mx-auto flex flex-col",
        appState === "playing" ? "px-1 py-1" : "px-4 py-4 justify-between"
      )}>
        
        {/* ============================================================== */}
        {/* SCREEN 1: SPLASH SCREEN                                        */}
        {/* ============================================================== */}
        {appState === "splash" && (
          <div className="flex-1 flex flex-col items-center justify-center py-20 space-y-8 animate-fade-in">
            {/* Pulsing Magic Rune Logo */}
            <div className="relative w-36 h-36 flex items-center justify-center">
              <div className="absolute inset-0 rounded-full border-4 border-dashed border-[#C9A227]/60 animate-[spin_10s_infinite_linear]" />
              <div className="absolute inset-4 rounded-full border-2 border-dashed border-[#7B2FBE]/60 animate-[spin_6s_infinite_linear_reverse]" />
              <span className="text-7xl drop-shadow-[0_0_15px_#C9A227] animate-pulse">🔮</span>
            </div>

            <div className="text-center space-y-2">
              <h1 className="text-3xl font-black tracking-widest font-cinzel bg-gradient-to-r from-[#C9A227] via-[#E8C547] to-[#C9A227] bg-clip-text text-transparent">
                CATUR ARCANA
              </h1>
              <p className="text-xs text-[#9A8FB5] font-mono tracking-widest uppercase">
                Mystical Chess Arena
              </p>
            </div>

            {/* Arcana Progress Bar */}
            <div className="w-56 h-2.5 bg-[#1A1628] border border-[#C9A227]/30 rounded-full overflow-hidden relative shadow-[0_0_10px_rgba(201,162,39,0.15)]">
              <div
                className="h-full bg-gradient-to-r from-[#7B2FBE] via-[#E8C547] to-[#C9A227] transition-all duration-75"
                style={{ width: `${splashProgress}%` }}
              />
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* SCREEN 2: HOME SCREEN (with Navigation Tabs)                   */}
        {/* ============================================================== */}
        {appState === "home" && (
          <div className="flex-1 flex flex-col justify-between py-2 space-y-6">
            
            {/* Header */}
            <header className="flex items-center justify-between border-b border-stone-850 pb-3">
              <div className="flex items-center gap-2">
                <span className="text-2xl">🔮</span>
                <span className="text-lg font-black font-cinzel text-[#C9A227] tracking-wider">
                  Catur Arcana
                </span>
              </div>
              <div className="w-8 h-8 rounded-full bg-[#7B2FBE]/30 border border-[#C9A227]/40 flex items-center justify-center text-xs shadow-md">
                👤
              </div>
            </header>

            {/* Sub-Views based on Navigation Tab */}
            <div className="flex-1 flex flex-col justify-start">
              
              {/* Tab 1: MAIN */}
              {activeTab === "main" && (
                <div className="space-y-6">
                  {/* Hero Banner with mist / fog */}
                  <div className="relative h-44 rounded-2xl overflow-hidden border border-[#C9A227]/30 bg-gradient-to-t from-[#1A1628] to-[#0D0B1A] flex flex-col justify-end p-4 shadow-[inset_0_-20px_35px_rgba(13,11,26,0.9)]">
                    {/* Simulated glowing fog */}
                    <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-[#7B2FBE]/20 via-[#0D0B1A]/50 to-transparent pointer-events-none" />
                    
                    <div className="relative z-10 space-y-1">
                      <span className="text-[10px] font-bold tracking-widest text-[#C9A227] uppercase">Battleground Mode</span>
                      <h2 className="text-xl font-extrabold text-[#F0E6FF] leading-tight">Mystical Chess Arena</h2>
                      <p className="text-xs text-[#9A8FB5]">Play against advanced Minimax AI or local friends</p>
                    </div>
                  </div>

                  {/* Primary CTA Button */}
                  <button
                    onClick={() => setShowSetupSheet(true)}
                    className="w-full h-14 bg-gradient-to-r from-[#C9A227] via-[#E8C547] to-[#C9A227] text-[#0D0B1A] font-cinzel font-bold text-base tracking-widest rounded-xl transition-all shadow-[0_4px_15px_rgba(201,162,39,0.25)] active:scale-[0.98] hover:shadow-[0_4px_25px_rgba(201,162,39,0.4)] flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>⚔️</span> MULAI BERMAIN / PLAY NOW
                  </button>

                  {/* Game Mode Selector Cards */}
                  <div className="space-y-2.5">
                    <h3 className="text-xs font-bold text-[#9A8FB5] uppercase tracking-wider">
                      Game Mode Selection
                    </h3>
                    <div className="flex gap-3 overflow-x-auto pb-2 pr-1 snap-x scrollbar-thin">
                      <button
                        onClick={() => {
                          setVsComputer(true);
                          setGameMode("classic");
                          setShowSetupSheet(true);
                        }}
                        className="flex-shrink-0 w-32 bg-[#1A1628] border border-stone-800 rounded-xl p-3.5 flex flex-col items-center justify-center gap-1.5 snap-center hover:border-[#7B2FBE]/50"
                      >
                        <span className="text-2xl">🔮</span>
                        <span className="text-xs font-bold text-[#F0E6FF]">vs AI</span>
                      </button>

                      <button
                        onClick={() => {
                          setVsComputer(false);
                          setGameMode("classic");
                          setShowSetupSheet(true);
                        }}
                        className="flex-shrink-0 w-32 bg-[#1A1628] border border-stone-800 rounded-xl p-3.5 flex flex-col items-center justify-center gap-1.5 snap-center hover:border-[#7B2FBE]/50"
                      >
                        <span className="text-2xl">👥</span>
                        <span className="text-xs font-bold text-[#F0E6FF]">vs Player</span>
                      </button>

                      <button
                        onClick={() => {
                          setGameMode("adventure");
                          setAppState("playing");
                        }}
                        className="flex-shrink-0 w-32 bg-[#1A1628] border border-stone-800 rounded-xl p-3.5 flex flex-col items-center justify-center gap-1.5 snap-center hover:border-[#7B2FBE]/50"
                      >
                        <span className="text-2xl">📖</span>
                        <span className="text-xs font-bold text-[#F0E6FF]">Adventure</span>
                      </button>
                    </div>
                  </div>

                  {/* Stats Cards (3 stat boxes in 1 row) */}
                  <div className="space-y-2">
                    <h3 className="text-xs font-bold text-[#9A8FB5] uppercase tracking-wider">
                      Arena Statistics
                    </h3>
                    <div className="grid grid-cols-3 gap-2.5">
                      <div className="bg-[#1A1628] border border-stone-850 rounded-xl p-3 text-center">
                        <div className="text-xxs text-[#1ABC9C] font-semibold uppercase tracking-wider">Won</div>
                        <div className="text-xl font-black text-[#F0E6FF]">{statsSummary.wins}</div>
                      </div>
                      <div className="bg-[#1A1628] border border-stone-850 rounded-xl p-3 text-center">
                        <div className="text-xxs text-[#9A8FB5] font-semibold uppercase tracking-wider">Draw</div>
                        <div className="text-xl font-black text-[#F0E6FF]">{statsSummary.draws}</div>
                      </div>
                      <div className="bg-[#1A1628] border border-stone-850 rounded-xl p-3 text-center">
                        <div className="text-xxs text-[#C0392B] font-semibold uppercase tracking-wider">Lost</div>
                        <div className="text-xl font-black text-[#F0E6FF]">{statsSummary.losses}</div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 2: ATURAN */}
              {activeTab === "rules" && (
                <div className="bg-[#1A1628] border border-stone-800 rounded-2xl p-5 space-y-4 max-h-[460px] overflow-y-auto">
                  <h2 className="text-lg font-bold text-[#C9A227] font-cinzel border-b border-stone-850 pb-2">
                    📖 Aturan & Cara Bermain
                  </h2>
                  <div className="space-y-3.5 text-xs text-[#9A8FB5] leading-relaxed">
                    <div>
                      <h3 className="font-bold text-[#F0E6FF] mb-1">1. Pion (Pawn)</h3>
                      <p>Bergerak maju satu langkah (atau dua langkah pada awal). Memakan lawan secara diagonal ke depan. Jika pion mencapai baris terakhir lawan, ia akan mendapat **Promosi** menjadi Ratu, Benteng, Gajah, atau Kuda.</p>
                    </div>
                    <div>
                      <h3 className="font-bold text-[#F0E6FF] mb-1">2. Kuda (Knight)</h3>
                      <p>Melompat membentuk huruf 'L' (dua kotak lurus dan satu kotak menyamping). Kuda adalah satu-satunya bidak yang bisa melompati bidak lainnya.</p>
                    </div>
                    <div>
                      <h3 className="font-bold text-[#F0E6FF] mb-1">3. Gajah (Bishop) & Benteng (Rook)</h3>
                      <p>Gajah bergerak diagonal tanpa batas jarak. Benteng bergerak horizontal atau vertikal lurus tanpa batas jarak.</p>
                    </div>
                    <div>
                      <h3 className="font-bold text-[#F0E6FF] mb-1">4. Ratu (Queen) & Raja (King)</h3>
                      <p>Ratu adalah bidak terkuat yang menggabungkan kemampuan Benteng dan Gajah. Raja hanya bergerak satu langkah ke segala arah untuk menjaga keselamatan.</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 3: SKOR */}
              {activeTab === "leaderboard" && (
                <div className="bg-[#1A1628] border border-stone-800 rounded-2xl p-5 space-y-4 max-h-[460px] overflow-y-auto">
                  <div className="flex justify-between items-center border-b border-stone-850 pb-2">
                    <h2 className="text-lg font-bold text-[#C9A227] font-cinzel">
                      🏆 Aula Kehormatan
                    </h2>
                    {leaderboard.length > 0 && (
                      <button
                        onClick={() => {
                          localStorage.removeItem("chess_leaderboard");
                          setLeaderboard([]);
                        }}
                        className="text-[10px] text-stone-500 hover:text-stone-300 transition-colors underline font-semibold"
                      >
                        Hapus Semua
                      </button>
                    )}
                  </div>

                  <div className="space-y-2">
                    {leaderboard.length === 0 ? (
                      <div className="text-center text-stone-500 py-10 italic text-xs">
                        Belum ada riwayat pertempuran catur
                      </div>
                    ) : (
                      leaderboard.map((entry, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between bg-[#0D0B1A]/40 border border-stone-850 rounded-xl p-3"
                        >
                          <div className="flex items-center gap-2.5">
                            <span className="text-sm font-bold text-[#C9A227] font-mono">
                              #{idx + 1}
                            </span>
                            <div>
                              <div className="text-xs font-bold text-[#F0E6FF]">{entry.name}</div>
                              <div className="text-[9px] text-[#9A8FB5]">
                                {entry.mode} · {entry.difficulty}
                              </div>
                            </div>
                          </div>
                          <span
                            className={cn(
                              "text-[10px] font-bold px-2 py-0.5 rounded",
                              entry.result === "Win"
                                ? "bg-green-500/20 text-green-400"
                                : entry.result === "Loss"
                                ? "bg-red-500/20 text-red-400"
                                : "bg-stone-500/20 text-stone-400"
                            )}
                          >
                            {entry.result}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* Tab 4: SETTING */}
              {activeTab === "settings" && (
                <div className="bg-[#1A1628] border border-stone-800 rounded-2xl p-5 space-y-5 max-h-[460px] overflow-y-auto">
                  <h2 className="text-lg font-bold text-[#C9A227] font-cinzel border-b border-stone-850 pb-2">
                    ⚙️ Pengaturan Audio
                  </h2>

                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-[#F0E6FF] font-semibold">Musik Meditasi</span>
                      <button
                        onClick={toggleMusic}
                        className={cn(
                          "px-3 py-1.5 rounded-full text-xs font-bold transition-all border",
                          musicOn
                            ? "bg-amber-500/20 border-amber-500 text-amber-200"
                            : "bg-stone-950 border-stone-800 text-stone-550"
                        )}
                      >
                        {musicOn ? "Aktif" : "Mati"}
                      </button>
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-xs text-[#9A8FB5] font-semibold">
                        <span>Volume Suara Bidak (SFX)</span>
                        <span>{sfxVolVal}%</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={sfxVolVal}
                        onChange={(e) => handleSfxVolChange(Number(e.target.value))}
                        className="w-full h-1.5 bg-[#0D0B1A] rounded-lg appearance-none cursor-pointer accent-[#C9A227]"
                      />
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-xs text-[#9A8FB5] font-semibold">
                        <span>Volume Musik Latar</span>
                        <span>{musicVolVal}%</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={musicVolVal}
                        onChange={(e) => handleMusicVolChange(Number(e.target.value))}
                        className="w-full h-1.5 bg-[#0D0B1A] rounded-lg appearance-none cursor-pointer accent-[#C9A227]"
                      />
                    </div>
                  </div>
                </div>
              )}

            </div>

            {/* Bottom Navigation Bar */}
            <nav className="h-[60px] bg-[#1A1628] border-t border-[#C9A227]/20 flex items-center justify-around -mx-4 px-4">
              <button
                onClick={() => setActiveTab("main")}
                className={cn(
                  "flex flex-col items-center justify-center w-12 h-12 relative transition-all",
                  activeTab === "main" ? "text-[#C9A227]" : "text-[#9A8FB5]"
                )}
              >
                <span className="text-xl">♟</span>
                <span className="text-[10px] font-bold mt-0.5">Main</span>
                {activeTab === "main" && (
                  <span className="absolute bottom-0 w-1.5 h-1.5 rounded-full bg-[#C9A227]" />
                )}
              </button>

              <button
                onClick={() => setActiveTab("rules")}
                className={cn(
                  "flex flex-col items-center justify-center w-12 h-12 relative transition-all",
                  activeTab === "rules" ? "text-[#C9A227]" : "text-[#9A8FB5]"
                )}
              >
                <span className="text-xl">📖</span>
                <span className="text-[10px] font-bold mt-0.5">Aturan</span>
                {activeTab === "rules" && (
                  <span className="absolute bottom-0 w-1.5 h-1.5 rounded-full bg-[#C9A227]" />
                )}
              </button>

              <button
                onClick={() => setActiveTab("leaderboard")}
                className={cn(
                  "flex flex-col items-center justify-center w-12 h-12 relative transition-all",
                  activeTab === "leaderboard" ? "text-[#C9A227]" : "text-[#9A8FB5]"
                )}
              >
                <span className="text-xl">🏆</span>
                <span className="text-[10px] font-bold mt-0.5">Skor</span>
                {activeTab === "leaderboard" && (
                  <span className="absolute bottom-0 w-1.5 h-1.5 rounded-full bg-[#C9A227]" />
                )}
              </button>

              <button
                onClick={() => setActiveTab("settings")}
                className={cn(
                  "flex flex-col items-center justify-center w-12 h-12 relative transition-all",
                  activeTab === "settings" ? "text-[#C9A227]" : "text-[#9A8FB5]"
                )}
              >
                <span className="text-xl">⚙</span>
                <span className="text-[10px] font-bold mt-0.5">Setting</span>
                {activeTab === "settings" && (
                  <span className="absolute bottom-0 w-1.5 h-1.5 rounded-full bg-[#C9A227]" />
                )}
              </button>
            </nav>

          </div>
        )}

        {/* ============================================================== */}
        {/* SCREEN 3: BOTTOM SHEET MODAL (Setup / Difficulty selection)    */}
        {/* ============================================================== */}
        {showSetupSheet && (
          <div
            className="fixed inset-0 z-50 bg-[#0D0B1A]/85 backdrop-blur-sm flex items-end justify-center"
            onClick={() => setShowSetupSheet(false)}
          >
            {/* Sheet Content */}
            <div
              className="w-full max-w-[430px] bg-[#1A1628] border-t-2 border-[#C9A227]/40 rounded-t-3xl p-5 pb-8 space-y-5 animate-slide-up shadow-[0_-10px_35px_rgba(201,162,39,0.1)]"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Drag Pill */}
              <div className="flex justify-center -mt-2">
                <div className="w-12 h-1 bg-stone-700 rounded-full" />
              </div>

              <div className="flex justify-between items-center border-b border-stone-850 pb-2">
                <h3 className="text-lg font-black font-cinzel text-[#C9A227] tracking-wider">
                  Pengaturan Tempur
                </h3>
                <button
                  onClick={() => setShowSetupSheet(false)}
                  className="text-stone-500 hover:text-stone-300 font-bold"
                >
                  ✕
                </button>
              </div>

              {/* Player Name */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-wider text-[#9A8FB5]">
                  Nama Ksatria
                </label>
                <input
                  type="text"
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  className="w-full bg-[#0D0B1A] border border-stone-800 rounded-xl px-4 py-2.5 text-xs text-[#F0E6FF] placeholder-stone-700 focus:outline-none focus:ring-1 focus:ring-[#C9A227] font-semibold"
                />
              </div>

              {/* Vs Mode Switch */}
              <div className="flex items-center justify-between border-t border-b border-stone-850 py-2">
                <span className="text-xs text-[#F0E6FF] font-semibold">Lawan Bot AI</span>
                <button
                  onClick={() => setVsComputer((v) => !v)}
                  className={cn(
                    "relative w-11 h-6 rounded-full transition-colors",
                    vsComputer ? "bg-[#C9A227]" : "bg-stone-800"
                  )}
                >
                  <span
                    className={cn(
                      "absolute top-0.5 w-5 h-5 bg-white rounded-full transition-transform",
                      vsComputer ? "translate-x-5" : "translate-x-0.5"
                    )}
                  />
                </button>
              </div>

              {/* AI Difficulty (only if vs AI) */}
              {vsComputer && (
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-[#9A8FB5]">
                    Tingkat Kesulitan AI
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(["easy", "medium", "hard"] as const).map((d) => (
                      <button
                        key={d}
                        onClick={() => setDifficulty(d)}
                        className={cn(
                          "py-2 rounded-xl border text-[10px] font-bold uppercase tracking-wider transition-all",
                          difficulty === d
                            ? "bg-[#7B2FBE] border-[#C9A227] text-[#F0E6FF]"
                            : "bg-[#0D0B1A] border-stone-850 text-[#9A8FB5]"
                        )}
                      >
                        {d === "easy" ? "Pemula" : d === "medium" ? "Menengah" : "Grandmaster"}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Select Color */}
              {vsComputer && (
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-[#9A8FB5]">
                    Pilih Warna Pasukan
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => setPlayerColor("w")}
                      className={cn(
                        "py-2 rounded-xl border text-xs font-bold transition-all flex items-center justify-center gap-1.5",
                        playerColor === "w"
                          ? "bg-white border-white text-[#0D0B1A] font-bold"
                          : "bg-[#0D0B1A] border-stone-850 text-[#9A8FB5]"
                      )}
                    >
                      ♔ White
                    </button>
                    <button
                      onClick={() => setPlayerColor("b")}
                      className={cn(
                        "py-2 rounded-xl border text-xs font-bold transition-all flex items-center justify-center gap-1.5",
                        playerColor === "b"
                          ? "bg-stone-900 border-stone-700 text-white font-bold"
                          : "bg-[#0D0B1A] border-stone-850 text-[#9A8FB5]"
                      )}
                    >
                      ♚ Black
                    </button>
                  </div>
                </div>
              )}

              {/* Theme grid */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-wider text-[#9A8FB5]">
                  Tema Medan Tempur
                </label>
                <div className="grid grid-cols-5 gap-2">
                  {(["classic", "emerald", "ocean", "midnight", "crimson"] as BoardTheme[]).map((t) => (
                    <button
                      key={t}
                      onClick={() => setBoardTheme(t)}
                      className={cn(
                        "py-1.5 rounded-lg border flex flex-col items-center justify-center gap-1 capitalize text-[9px] font-semibold",
                        boardTheme === t
                          ? "border-[#C9A227] ring-1 ring-[#C9A227] bg-[#0D0B1A]"
                          : "border-stone-850 bg-[#0D0B1A]"
                      )}
                    >
                      <div className="grid grid-cols-2 w-6 h-6 rounded overflow-hidden border border-stone-800">
                        <div
                          className={cn(
                            "w-full h-full",
                            t === "classic" && "bg-[#f0d9b5]",
                            t === "emerald" && "bg-[#e6eedc]",
                            t === "ocean" && "bg-[#e0eaf0]",
                            t === "midnight" && "bg-[#e2e8f0]",
                            t === "crimson" && "bg-[#ffe4e6]"
                          )}
                        />
                        <div
                          className={cn(
                            "w-full h-full",
                            t === "classic" && "bg-[#b58863]",
                            t === "emerald" && "bg-[#4b7338]",
                            t === "ocean" && "bg-[#3b688c]",
                            t === "midnight" && "bg-[#1e1b4b]",
                            t === "crimson" && "bg-[#9f1239]"
                          )}
                        />
                      </div>
                      <span className="text-[#9A8FB5] text-[8px]">{t}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Start Trigger */}
              <button
                onClick={() =>
                  handleStartGame({
                    playerName,
                    playerColor,
                    vsComputer,
                    difficulty,
                    theme: boardTheme,
                    mode: gameMode,
                  })
                }
                className="w-full py-3 bg-gradient-to-r from-[#C9A227] to-[#E8C547] text-[#0D0B1A] font-cinzel font-bold text-sm tracking-widest rounded-xl transition-all shadow-md cursor-pointer text-center"
              >
                MULAI PERTEMPURAN ⚔️
              </button>

            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* SCREEN 4: GAME SCREEN — PREMIUM IMMERSIVE DESIGN              */}
        {/* ============================================================== */}
        {appState === "playing" && gameMode !== "adventure" && (
          <div className="flex flex-col h-full w-full overflow-hidden gap-0" style={{ minHeight: "calc(100dvh - 80px)" }}>
            
            {/* ===== MINIMAL HEADER ===== */}
            <div className="flex-shrink-0 flex items-center justify-between px-0 py-1">
              <button
                onClick={handleBackToSetup}
                className="flex items-center gap-1 text-[#9A8FB5] hover:text-[#C9A227] transition-colors text-[10px] font-bold py-1 px-2 rounded-md bg-[#1A1628]/80 border border-stone-800/60"
              >
                ✕ Tutup
              </button>
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-bold text-[#C9A227] font-cinzel tracking-widest">ARCANA</span>
                <div className="w-1 h-1 rounded-full bg-[#C9A227]/60" />
                <span className="text-[8px] text-[#9A8FB5] font-mono tracking-wider uppercase">
                  {vsComputer ? `vs AI ${difficulty}` : "vs Player"}
                </span>
              </div>
              <div className="w-14" />
            </div>

            {/* ===== OPPONENT CARD ===== */}
            <div className="flex-shrink-0 flex items-center justify-between bg-gradient-to-r from-[#1A1628] to-[#0D0B1A] border border-stone-800/60 rounded-xl px-3 py-2 mt-0.5">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-[#0D0B1A] border border-stone-800 flex items-center justify-center text-base">
                  {vsComputer ? "🤖" : "♚"}
                </div>
                <div>
                  <div className="text-xs font-bold text-[#F0E6FF] leading-tight">
                    {vsComputer ? `Minimax AI` : "Player 2"}
                  </div>
                  <div className="text-[8px] text-[#9A8FB5] font-medium flex items-center gap-1">
                    <span className={cn(
                      "inline-block w-1.5 h-1.5 rounded-full",
                      game.turn() === "b" ? "bg-[#C9A227] shadow-[0_0_4px_rgba(201,162,39,0.6)]" : "bg-stone-700"
                    )} />
                    {game.turn() === "b" ? "Thinking" : "Waiting"}
                  </div>
                </div>
              </div>
              <div className={cn(
                "font-mono text-sm font-bold bg-[#0D0B1A] px-2.5 py-1 rounded-lg border min-w-[56px] text-center transition-colors",
                game.turn() === "b" ? "text-[#C9A227] border-[#C9A227]/40" : "text-stone-500 border-stone-800"
              )}>
                {formatTime(blackTime)}
              </div>
            </div>

            {/* ===== BOARD AREA ===== */}
            <div className="flex-[1.2] flex items-center justify-center min-h-0 py-1.5 overflow-hidden px-0.5">
              <Board
                game={game}
                selected={selected}
                legalTargets={legalTargets}
                lastMove={lastMove}
                flipped={flipped}
                onSquareClick={handleSquareClick}
                inCheckSquare={inCheckSquare}
                theme={boardTheme}
              />
            </div>

            {/* ===== PLAYER CARD ===== */}
            <div className="flex-shrink-0 flex items-center justify-between bg-gradient-to-r from-[#0D0B1A] to-[#1A1628] border border-stone-800/60 rounded-xl px-3 py-2">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-[#1A1628] border border-stone-800 flex items-center justify-center text-base">
                  👤
                </div>
                <div>
                  <div className="text-xs font-bold text-[#F0E6FF] leading-tight">{playerName}</div>
                  <div className="text-[8px] text-[#9A8FB5] font-medium flex items-center gap-1">
                    <span className={cn(
                      "inline-block w-1.5 h-1.5 rounded-full",
                      game.turn() === "w" ? "bg-[#C9A227] shadow-[0_0_4px_rgba(201,162,39,0.6)]" : "bg-stone-700"
                    )} />
                    {game.turn() === "w" ? "Your Turn" : "Waiting"}
                  </div>
                </div>
              </div>
              <div className={cn(
                "font-mono text-sm font-bold bg-[#0D0B1A] px-2.5 py-1 rounded-lg border min-w-[56px] text-center transition-colors",
                game.turn() === "w" ? "text-[#C9A227] border-[#C9A227]/40" : "text-stone-500 border-stone-800"
              )}>
                {formatTime(whiteTime)}
              </div>
            </div>

            {/* ===== CAPTURED PIECES ===== */}
            <div className="flex-shrink-0 mt-1">
              <CapturedPieces game={game} theme={boardTheme} />
            </div>

            {/* ===== ACTION BAR ===== */}
            <div className="flex-shrink-0 grid grid-cols-3 gap-2 mt-2"
                 style={{ paddingBottom: "max(4px, env(safe-area-inset-bottom, 0))" }}>
              <button
                onClick={handleUndo}
                disabled={game.history().length === 0 || undosRemaining === 0}
                className="bg-[#1A1628] hover:bg-[#2A1F3D] disabled:opacity-25 disabled:cursor-not-allowed text-[#F0E6FF] font-bold py-2 rounded-xl text-[10px] border border-stone-800/70 flex flex-col items-center justify-center gap-px min-h-[42px] transition-all active:scale-95"
              >
                <span>↶ Mundur</span>
                <span className="text-[7px] text-[#C9A227] font-semibold">({undosRemaining}/{maxUndos})</span>
              </button>

              <button
                onClick={handleResign}
                className="bg-[#1A1628] hover:bg-[#3D1A1A] text-[#FB7185] font-bold py-2 rounded-xl text-[10px] border border-red-900/40 flex flex-col items-center justify-center gap-px min-h-[42px] transition-all active:scale-95"
              >
                <span>🏳 Menyerah</span>
                <span className="text-[7px] opacity-60">Resign</span>
              </button>

              <button
                onClick={() => setFlipped((f) => !f)}
                className="bg-[#1A1628] hover:bg-[#2A1F3D] text-[#F0E6FF] font-bold py-2 rounded-xl text-[10px] border border-stone-800/70 flex flex-col items-center justify-center gap-px min-h-[42px] transition-all active:scale-95"
              >
                <span>⇅ Balik</span>
                <span className="text-[7px] opacity-60">Flip</span>
              </button>
            </div>

          </div>
        )}

        {/* Adventure / Tutorial Mode */}
        {appState === "playing" && gameMode === "adventure" && (
          <AdventureMode
            theme={boardTheme}
            onExit={() => setAppState("home")}
          />
        )}

      </div>

      {/* ============================================================== */}
      {/* SCREEN 5: CHECKMATE / GAME OVER OVERLAY                       */}
      {/* ============================================================== */}
      {appState === "playing" && game.isGameOver() && (
        <div className="fixed inset-0 z-50 bg-[#0D0B1A]/90 flex flex-col items-center justify-center p-6 backdrop-blur-md animate-fade-in">
          {/* Glowing Rune Circle */}
          <div className="relative w-40 h-40 flex items-center justify-center mb-6">
            <div className="absolute inset-0 rounded-full border-4 border-dashed border-[#C9A227] animate-[spin_12s_infinite_linear]" />
            <div className="absolute inset-4 rounded-full border-2 border-solid border-[#7B2FBE]/60 animate-[spin_8s_infinite_linear_reverse]" />
            <span className="text-6xl drop-shadow-[0_0_20px_#C9A227] animate-bounce">👑</span>
          </div>

          <div className="text-center space-y-2 mb-8">
            <h2 className="text-3xl font-black font-cinzel text-[#C9A227] tracking-widest drop-shadow-[0_0_15px_#C9A227]">
              PERMAINAN SELESAI
            </h2>
            <p className="text-sm text-[#F0E6FF] font-semibold">
              {status.text}
            </p>
          </div>

          <div className="w-full max-w-[280px] space-y-3">
            <button
              onClick={handleNewGame}
              className="w-full py-3.5 bg-gradient-to-r from-[#C9A227] to-[#E8C547] text-[#0D0B1A] font-cinzel font-bold text-sm tracking-widest rounded-xl transition-all shadow-md cursor-pointer"
            >
              MAIN LAGI / REMATCH
            </button>
            <button
              onClick={() => {
                handleNewGame();
                setAppState("home");
              }}
              className="w-full py-3 bg-[#1A1628] border border-stone-850 text-[#9A8FB5] hover:text-[#F0E6FF] font-bold text-xs rounded-xl transition-all cursor-pointer"
            >
              KEMBALI KE MENU / HOME
            </button>
          </div>
        </div>
      )}

      {/* Confirmation Exit Modal */}
      {showExitConfirm && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-[#1A1628] border border-[#C9A227]/30 rounded-2xl p-6 shadow-2xl max-w-sm w-full text-center space-y-4">
            <h3 className="text-lg font-bold text-[#F0E6FF]">
              Keluar Permainan?
            </h3>
            <p className="text-xs text-[#9A8FB5] leading-relaxed">
              Anda sedang dalam pertandingan aktif. Keluar akan mencatat hasil kekalahan pada statistik Anda.
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  recordLeaderboardResult("Loss");
                  setAppState("home");
                  setShowExitConfirm(false);
                }}
                className="flex-1 bg-red-600 hover:bg-red-500 text-white font-bold py-2.5 rounded-xl text-xs transition-all cursor-pointer"
              >
                Ya, Keluar
              </button>
              <button
                onClick={() => setShowExitConfirm(false)}
                className="flex-1 bg-stone-800 hover:bg-stone-750 text-stone-300 font-bold py-2.5 rounded-xl text-xs transition-all cursor-pointer"
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Promotion Dialog (Pawn reach 8th row) */}
      {promotion && (
        <PromotionDialog
          color={promotion.color}
          onSelect={(piece) => {
            tryMove(
              promotion.from,
              promotion.to,
              piece as "q" | "r" | "b" | "n",
            );
            setPromotion(null);
          }}
          onCancel={() => {
            setPromotion(null);
            setSelected(null);
          }}
          theme={boardTheme}
        />
      )}

      {/* Credit Footer */}
      <footer className="w-full text-center py-5 border-t border-stone-900 bg-[#0D0B1A] text-xxs text-[#9A8FB5] font-medium mt-auto">
        Dibuat dengan ❤️ oleh{" "}
        <a
          href="https://lynk.id/rifqilamadang"
          target="_blank"
          rel="noopener noreferrer"
          className="text-[#C9A227] hover:text-[#E8C547] font-semibold underline underline-offset-2 transition-colors"
        >
          Rifqi Lamadang
        </a>
      </footer>
    </div>
  );
}
