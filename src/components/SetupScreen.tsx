import { useState, useEffect } from "react";
import { type Difficulty } from "../chess/ai";
import { startBackgroundMusic, stopBackgroundMusic, isMusicActive, setSfxVolume, setMusicVolume } from "../utils/audio";
import { cn } from "../utils/cn";

export type BoardTheme = "classic" | "emerald" | "ocean" | "midnight" | "crimson";

export interface SetupConfig {
  playerName: string;
  playerColor: "w" | "b";
  vsComputer: boolean;
  difficulty: Difficulty;
  theme: BoardTheme;
  mode: "classic" | "adventure";
}

interface SetupScreenProps {
  onStart: (config: SetupConfig) => void;
}

export interface LeaderboardEntry {
  name: string;
  mode: string;
  difficulty: string;
  result: "Win" | "Loss" | "Draw";
  date: string;
}

const t = {
  id: {
    configTitle: "Konfigurasi Arcana",
    yourName: "Nama Ksatria Anda",
    enterName: "Masukkan nama petarung...",
    gameMode: "Pilar Permainan (Mode)",
    classicMatch: "Pertempuran Klasik",
    classicDesc: "Pertarungan catur standar dengan aturan resmi",
    adventureMatch: "Gerbang Belajar (Petualangan)",
    adventureDesc: "Bimbingan langkah dasar untuk pemula",
    opponent: "Lawan Bertanding",
    vsAi: "🔮 Minimax AI (Komputer)",
    vsLocal: "👥 Duel Lokal (Gantian)",
    difficulty: "Tingkat Kesulitan AI",
    chooseColor: "Pilih Warna Pasukan",
    boardTheme: "Tema Medan Tempur (Papan)",
    musicTitle: "Pengaturan Audio & Suara Bidak",
    musicAmbient: "Musik Latar Meditasi",
    sfxVolume: "Volume Bunyi Bidak",
    startBtn: "⚔️ Mulai Pertandingan",
    startAdventure: "⚔️ Masuki Gerbang Belajar",
    leaderboard: "🏆 Aula Kehormatan (Leaderboard)",
    clearBtn: "Bersihkan Aula",
    noHistory: "Belum ada riwayat pertempuran",
    rankUp: "Selesaikan pertandingan untuk mencatat namamu di sini!",
    infoTitle: "Catur Arcana",
    infoDesc: "Selamat datang di Catur Arcana, sebuah arena catur premium dengan visual mistik yang indah. Atur nama Anda, pilih medan tempur favorit, aktifkan melodi meditasi catur, dan mulailah melangkah!",
    featureCheck: "Deteksi Skak & Skakmat real-time",
    featureAi: "Komputer Cerdas Minimax AI",
    featureTutorial: "Petualangan Belajar Langkah Bidak",
    featureSounds: "Bunyi unik ketukan bidak catur",
  },
  en: {
    configTitle: "Arcana Configuration",
    yourName: "Your Knight Name",
    enterName: "Enter combatant name...",
    gameMode: "Pillar of Play (Mode)",
    classicMatch: "Classic Skirmish",
    classicDesc: "Standard chess rules and strategy",
    adventureMatch: "Gate of Learning (Adventure)",
    adventureDesc: "Step-by-step guidance for beginners",
    opponent: "Match Opponent",
    vsAi: "🔮 Minimax AI (Computer)",
    vsLocal: "👥 Local Duel (Pass & Play)",
    difficulty: "AI Difficulty Level",
    chooseColor: "Select Army Color",
    boardTheme: "Battlefield Theme (Board)",
    musicTitle: "Audio & Move Sound Settings",
    musicAmbient: "Background Meditation Music",
    sfxVolume: "Piece Tap Volume",
    startBtn: "⚔️ Start Skirmish",
    startAdventure: "⚔️ Enter Gate of Learning",
    leaderboard: "🏆 Hall of Honor (Leaderboard)",
    clearBtn: "Clear Hall",
    noHistory: "No battles recorded yet",
    rankUp: "Finish matches to immortalize your name here!",
    infoTitle: "Arcana Chess",
    infoDesc: "Welcome to Arcana Chess, a premium mystical digital chessboard. Customize your combatant profile, choose your battlefield theme, turn on the synthesized chess melodies, and play!",
    featureCheck: "Real-time Check & Checkmate alerts",
    featureAi: "Intelligent Minimax AI opponent",
    featureTutorial: "Interactive beginner tutorial levels",
    featureSounds: "Procedural sound effects on moves",
  }
};

export default function SetupScreen({ onStart }: SetupScreenProps) {
  const [lang, setLang] = useState<"id" | "en">("id");
  const [playerName, setPlayerName] = useState(() => {
    return localStorage.getItem("chess_player_name") || "Knight 1";
  });
  const [playerColor, setPlayerColor] = useState<"w" | "b">("w");
  const [vsComputer, setVsComputer] = useState(true);
  const [difficulty, setDifficulty] = useState<Difficulty>("medium");
  const [theme, setTheme] = useState<BoardTheme>("classic");
  const [mode, setMode] = useState<"classic" | "adventure">("classic");
  const [musicOn, setMusicOn] = useState(isMusicActive());
  const [sfxVolVal, setSfxVolVal] = useState(50);
  const [musicVolVal, setMusicVolVal] = useState(20);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);

  useEffect(() => {
    const saved = localStorage.getItem("chess_leaderboard");
    if (saved) {
      try {
        setLeaderboard(JSON.parse(saved));
      } catch (e) {
        console.error(e);
      }
    }
  }, []);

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

  const handleStart = () => {
    localStorage.setItem("chess_player_name", playerName);
    onStart({
      playerName,
      playerColor,
      vsComputer,
      difficulty,
      theme,
      mode,
    });
  };

  const clearLeaderboard = () => {
    localStorage.removeItem("chess_leaderboard");
    setLeaderboard([]);
  };

  const currentT = t[lang];

  return (
    <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-[1.25fr_1fr] gap-8 items-start py-4">
      {/* Configuration Form */}
      <div className="bg-stone-900/75 backdrop-blur-md border border-amber-500/20 rounded-3xl p-6 lg:p-8 shadow-[0_0_50px_rgba(245,158,11,0.05)] space-y-6 relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-600" />
        
        <div className="flex justify-between items-center border-b border-stone-800 pb-4">
          <div>
            <h2 className="text-2xl font-black tracking-wide bg-gradient-to-r from-amber-250 to-amber-400 bg-clip-text text-transparent">
              {currentT.configTitle}
            </h2>
            <p className="text-[10px] text-stone-500 font-mono mt-0.5 uppercase tracking-widest">Setup your board alignment</p>
          </div>
          {/* Language Selector */}
          <div className="flex bg-stone-950 p-1 rounded-xl border border-stone-850">
            <button
              onClick={() => setLang("id")}
              className={cn(
                "px-3 py-1.5 text-xs font-bold rounded-lg transition-all",
                lang === "id" ? "bg-amber-500 text-stone-950 shadow-md" : "text-stone-400 hover:text-stone-200"
              )}
            >
              ID
            </button>
            <button
              onClick={() => setLang("en")}
              className={cn(
                "px-3 py-1.5 text-xs font-bold rounded-lg transition-all",
                lang === "en" ? "bg-amber-500 text-stone-950 shadow-md" : "text-stone-400 hover:text-stone-200"
              )}
            >
              EN
            </button>
          </div>
        </div>

        {/* Player Name */}
        <div className="space-y-2">
          <label className="block text-xs font-bold uppercase tracking-wider text-stone-400">
            {currentT.yourName}
          </label>
          <input
            type="text"
            value={playerName}
            onChange={(e) => setPlayerName(e.target.value)}
            className="w-full bg-stone-950/80 border border-stone-800 rounded-xl px-4 py-3 text-stone-100 placeholder-stone-700 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent transition-all font-semibold"
            placeholder={currentT.enterName}
          />
        </div>

        {/* Game Mode */}
        <div className="space-y-2">
          <label className="block text-xs font-bold uppercase tracking-wider text-stone-400">
            {currentT.gameMode}
          </label>
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => setMode("classic")}
              className={cn(
                "py-3.5 px-3 rounded-2xl border text-sm font-bold transition-all flex flex-col items-center justify-center gap-1.5 relative overflow-hidden",
                mode === "classic"
                  ? "bg-amber-500 border-amber-400 text-stone-950 shadow-[0_0_20px_rgba(245,158,11,0.2)]"
                  : "bg-stone-950/60 border-stone-850 text-stone-400 hover:text-stone-200 hover:bg-stone-950"
              )}
            >
              <span>{currentT.classicMatch}</span>
              <span className="text-[10px] font-normal opacity-80 text-center px-1">
                {currentT.classicDesc}
              </span>
            </button>
            <button
              onClick={() => setMode("adventure")}
              className={cn(
                "py-3.5 px-3 rounded-2xl border text-sm font-bold transition-all flex flex-col items-center justify-center gap-1.5 relative overflow-hidden",
                mode === "adventure"
                  ? "bg-amber-500 border-amber-400 text-stone-950 shadow-[0_0_20px_rgba(245,158,11,0.2)]"
                  : "bg-stone-950/60 border-stone-850 text-stone-400 hover:text-stone-200 hover:bg-stone-950"
              )}
            >
              <span>{currentT.adventureMatch}</span>
              <span className="text-[10px] font-normal opacity-80 text-center px-1">
                {currentT.adventureDesc}
              </span>
            </button>
          </div>
        </div>

        {/* Opponent Selection (only for classic mode) */}
        {mode === "classic" && (
          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-400">
              {currentT.opponent}
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => setVsComputer(true)}
                className={cn(
                  "py-3 rounded-xl border text-sm font-bold transition-all flex items-center justify-center gap-2",
                  vsComputer
                    ? "bg-stone-850 border-amber-500 text-amber-300 shadow-md"
                    : "bg-stone-950 border-stone-850 text-stone-450 hover:bg-stone-900"
                )}
              >
                <span>🔮</span> {currentT.vsAi}
              </button>
              <button
                onClick={() => setVsComputer(false)}
                className={cn(
                  "py-3 rounded-xl border text-sm font-bold transition-all flex items-center justify-center gap-2",
                  !vsComputer
                    ? "bg-stone-850 border-amber-500 text-amber-300 shadow-md"
                    : "bg-stone-950 border-stone-850 text-stone-450 hover:bg-stone-900"
                )}
              >
                <span>👥</span> {currentT.vsLocal}
              </button>
            </div>
          </div>
        )}

        {/* Difficulty & Color Options */}
        {mode === "classic" && vsComputer && (
          <>
            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-400">
                {currentT.difficulty}
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(["easy", "medium", "hard"] as Difficulty[]).map((d) => (
                  <button
                    key={d}
                    onClick={() => setDifficulty(d)}
                    className={cn(
                      "py-2.5 rounded-xl border text-xs font-bold uppercase tracking-wider transition-all",
                      difficulty === d
                        ? "bg-amber-600 border-amber-500 text-stone-950 shadow-md"
                        : "bg-stone-950 border-stone-850 text-stone-450 hover:text-stone-200"
                    )}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-400">
                {currentT.chooseColor}
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => setPlayerColor("w")}
                  className={cn(
                    "py-3 rounded-xl border text-sm font-bold transition-all flex items-center justify-center gap-2.5",
                    playerColor === "w"
                      ? "bg-white border-white text-stone-950 shadow-[0_0_15px_rgba(255,255,255,0.15)]"
                      : "bg-stone-950 border-stone-850 text-stone-450 hover:bg-stone-900"
                  )}
                >
                  <span className="text-2xl leading-none">♔</span> White
                </button>
                <button
                  onClick={() => setPlayerColor("b")}
                  className={cn(
                    "py-3 rounded-xl border text-sm font-bold transition-all flex items-center justify-center gap-2.5",
                    playerColor === "b"
                      ? "bg-stone-950 border-stone-700 text-white shadow-md"
                      : "bg-stone-950 border-stone-850 text-stone-450 hover:bg-stone-900"
                  )}
                >
                  <span className="text-2xl leading-none">♚</span> Black
                </button>
              </div>
            </div>
          </>
        )}

        {/* Board Theme Options */}
        <div className="space-y-2">
          <label className="block text-xs font-bold uppercase tracking-wider text-stone-400">
            {currentT.boardTheme}
          </label>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
            {(["classic", "emerald", "ocean", "midnight", "crimson"] as BoardTheme[]).map((t) => (
              <button
                key={t}
                onClick={() => setTheme(t)}
                className={cn(
                  "py-2.5 rounded-xl border flex flex-col items-center justify-center gap-2 transition-all capitalize text-xs",
                  theme === t
                    ? "border-amber-400 ring-2 ring-amber-500/50 bg-stone-850/60"
                    : "border-stone-850 bg-stone-950 hover:bg-stone-900"
                )}
              >
                {/* 2x2 board preview */}
                <div className="grid grid-cols-2 w-7 h-7 rounded-lg overflow-hidden border border-stone-800">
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
                </div>
                <span className="text-[10px] text-stone-400 font-semibold">{t}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Audio Controls */}
        <div className="pt-4 border-t border-stone-800 space-y-4">
          <h4 className="text-xs font-bold text-stone-400 uppercase tracking-wider">
            {currentT.musicTitle}
          </h4>

          <div className="flex items-center justify-between">
            <span className="text-sm text-stone-300 font-semibold">{currentT.musicAmbient}</span>
            <button
              onClick={toggleMusic}
              className={cn(
                "px-4 py-2 rounded-full text-xs font-bold transition-all border",
                musicOn
                  ? "bg-amber-500/20 border-amber-500 text-amber-200 shadow-[0_0_10px_rgba(245,158,11,0.15)]"
                  : "bg-stone-950 border-stone-850 text-stone-500"
              )}
            >
              {musicOn ? "🔊 Playing" : "🔇 Muted"}
            </button>
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-xs text-stone-400 font-semibold">
              <span>{currentT.sfxVolume}</span>
              <span>{sfxVolVal}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              value={sfxVolVal}
              onChange={(e) => handleSfxVolChange(Number(e.target.value))}
              className="w-full h-1.5 bg-stone-950 rounded-lg appearance-none cursor-pointer accent-amber-550"
            />
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-xs text-stone-400 font-semibold">
              <span>Volume Musik Latar</span>
              <span>{musicVolVal}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              value={musicVolVal}
              onChange={(e) => handleMusicVolChange(Number(e.target.value))}
              className="w-full h-1.5 bg-stone-950 rounded-lg appearance-none cursor-pointer accent-amber-550"
            />
          </div>
        </div>

        {/* Start Button */}
        <button
          onClick={handleStart}
          className="w-full bg-gradient-to-r from-amber-500 via-amber-400 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-stone-950 font-black py-4 rounded-2xl transition-all shadow-[0_4px_20px_rgba(245,158,11,0.25)] hover:shadow-[0_4px_30px_rgba(245,158,11,0.4)] active:scale-[0.98] text-base tracking-wider uppercase"
        >
          {mode === "adventure" ? currentT.startAdventure : currentT.startBtn}
        </button>
      </div>

      {/* Leaderboard and Information Panel */}
      <div className="space-y-6">
        {/* Info panel */}
        <div className="bg-stone-900/60 border border-stone-800 rounded-3xl p-6 shadow-xl space-y-4 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/5 rounded-full blur-2xl" />
          <h3 className="text-lg font-bold text-amber-250 flex items-center gap-2">
            <span>🔮</span> {currentT.infoTitle}
          </h3>
          <p className="text-stone-300 text-sm leading-relaxed">
            {currentT.infoDesc}
          </p>
          <div className="grid grid-cols-2 gap-3.5 text-xs text-stone-400 font-medium">
            <div className="flex items-center gap-2">
              <span className="text-amber-500 font-bold">✔</span> {currentT.featureCheck}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-amber-500 font-bold">✔</span> {currentT.featureAi}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-amber-500 font-bold">✔</span> {currentT.featureTutorial}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-amber-500 font-bold">✔</span> {currentT.featureSounds}
            </div>
          </div>
        </div>

        {/* Leaderboard */}
        <div className="bg-stone-900/60 border border-stone-800 rounded-3xl p-6 shadow-xl flex flex-col min-h-[300px] relative overflow-hidden">
          <div className="flex justify-between items-center border-b border-stone-850 pb-3 mb-4">
            <h3 className="text-lg font-extrabold text-stone-100 flex items-center gap-2">
              <span>👑</span> {currentT.leaderboard}
            </h3>
            {leaderboard.length > 0 && (
              <button
                onClick={clearLeaderboard}
                className="text-xs text-stone-500 hover:text-stone-300 transition-colors underline font-semibold"
              >
                {currentT.clearBtn}
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto max-h-[320px] space-y-2.5 pr-1">
            {leaderboard.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-stone-500 italic text-sm py-12">
                <span>{currentT.noHistory}</span>
                <span className="text-xs mt-1 opacity-70">{currentT.rankUp}</span>
              </div>
            ) : (
              leaderboard.map((entry, idx) => {
                const isGold = idx === 0;
                const isSilver = idx === 1;
                const isBronze = idx === 2;

                return (
                  <div
                    key={idx}
                    className={cn(
                      "flex items-center justify-between bg-stone-950/40 border rounded-xl p-3.5 transition-all hover:bg-stone-950/70",
                      isGold
                        ? "border-amber-500/50 shadow-md shadow-amber-500/5"
                        : isSilver
                        ? "border-stone-400/40"
                        : isBronze
                        ? "border-amber-700/40"
                        : "border-stone-850/60"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={cn(
                          "text-base font-extrabold w-6 text-center",
                          isGold
                            ? "text-yellow-400"
                            : isSilver
                            ? "text-stone-300"
                            : isBronze
                            ? "text-amber-600"
                            : "text-stone-500"
                        )}
                      >
                        {isGold ? "🥇" : isSilver ? "🥈" : isBronze ? "🥉" : `#${idx + 1}`}
                      </span>
                      <div>
                        <div className="text-sm font-bold text-stone-250">
                          {entry.name}
                        </div>
                        <div className="text-[10px] text-stone-500 flex items-center gap-1.5 mt-0.5">
                          <span>{entry.mode}</span>
                          <span>•</span>
                          <span className="capitalize">{entry.difficulty}</span>
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <span
                        className={cn(
                          "text-xs font-bold px-2.5 py-0.5 rounded-md",
                          entry.result === "Win"
                            ? "bg-green-500/20 text-green-400"
                            : entry.result === "Loss"
                            ? "bg-red-500/20 text-red-400"
                            : "bg-stone-500/20 text-stone-400"
                        )}
                      >
                        {entry.result}
                      </span>
                      <div className="text-[10px] text-stone-500 mt-1.5">
                        {entry.date}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
