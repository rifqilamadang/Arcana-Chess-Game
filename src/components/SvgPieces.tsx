import React from "react";
import type { BoardTheme } from "./SetupScreen";

interface PieceProps {
  color: "w" | "b";
  className?: string;
  theme?: BoardTheme;
}

/**
 * 🏆 CHESS PIECES — Premium Redesign
 * 
 * Each piece has a UNIQUE, ICONIC silhouette for instant recognition:
 * ♔ King   → Tall crown + cross on top (the tallest piece)
 * ♕ Queen  → Crown with 3 points + round body (feminine curves)
 * ♖ Rook   → Flat castle top with battlements (blocky, square)
 * ♗ Bishop → Mitre hat with cross, slanted cut (diagonal line)
 * ♘ Knight → Clearly a HORSE HEAD with mane & ears (only animal)
 * ♙ Pawn   → Small round head, tapered body (the smallest)
 */

const THEME_STYLES: Record<
  BoardTheme,
  { w: { fill: string; stroke: string; glow: string }; b: { fill: string; stroke: string; glow: string } }
> = {
  classic: {
    w: { fill: "#FFFFFF", stroke: "#5D4037", glow: "drop-shadow(0 2px 4px rgba(0,0,0,0.5))" },
    b: { fill: "#1A120B", stroke: "#C9A227", glow: "drop-shadow(0 0 6px rgba(201,162,39,0.35)) drop-shadow(0 2px 3px rgba(0,0,0,0.4))" },
  },
  emerald: {
    w: { fill: "#F5F5F0", stroke: "#1B4332", glow: "drop-shadow(0 2px 4px rgba(0,0,0,0.5))" },
    b: { fill: "#081C15", stroke: "#52B788", glow: "drop-shadow(0 0 6px rgba(82,183,136,0.35)) drop-shadow(0 2px 3px rgba(0,0,0,0.4))" },
  },
  ocean: {
    w: { fill: "#F0F8FF", stroke: "#0C4A6E", glow: "drop-shadow(0 2px 4px rgba(0,0,0,0.5))" },
    b: { fill: "#082F49", stroke: "#7DD3FC", glow: "drop-shadow(0 0 6px rgba(125,211,252,0.35)) drop-shadow(0 2px 3px rgba(0,0,0,0.4))" },
  },
  midnight: {
    w: { fill: "#F0E6FF", stroke: "#2D1B69", glow: "drop-shadow(0 2px 4px rgba(0,0,0,0.5))" },
    b: { fill: "#0F0A1A", stroke: "#A78BFA", glow: "drop-shadow(0 0 6px rgba(167,139,250,0.35)) drop-shadow(0 2px 3px rgba(0,0,0,0.4))" },
  },
  crimson: {
    w: { fill: "#FFF5F5", stroke: "#7F1D1D", glow: "drop-shadow(0 2px 4px rgba(0,0,0,0.5))" },
    b: { fill: "#1A0505", stroke: "#FB7185", glow: "drop-shadow(0 0 6px rgba(251,113,133,0.35)) drop-shadow(0 2px 3px rgba(0,0,0,0.4))" },
  },
};

const SW = 1.6;

// =====================================================================
// ♔ KING — Tallest piece, crown with cross on top + cross on body
// Memory tip: "King = Crown + Cross = Tallest & Most Important"
// =====================================================================
export const SvgKing: React.FC<PieceProps> = ({ color, className, theme = "classic" }) => {
  const s = THEME_STYLES[theme][color];
  return (
    <svg viewBox="0 0 45 45" className={className} style={{ filter: s.glow }} width="100%" height="100%">
      <g fill={s.fill} fillRule="evenodd" stroke={s.stroke} strokeWidth={SW} strokeLinecap="round" strokeLinejoin="round">
        {/* Tall crown base */}
        <path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-3-6-9.5-.5-9.5-.5s-3-11.5-6.5-11.5-6.5 11.5-6.5 11.5-6.5-5.5-9.5.5c-3 6 6 10.5 6 10.5v7z" />
        {/* Cross on top */}
        <path d="M22.5 11.63V6M20 8h5" />
        {/* Vertical center line */}
        <path d="M22.5 25V13" />
        {/* Horizontal bands */}
        <path d="M11.5 30c5.5 2 15.5 2 21 0" />
        <path d="M11.5 33.5c5.5 2 15.5 2 21 0" />
        {/* Crown jewel */}
        <circle cx="22.5" cy="15" r="2.2" fill={color === "w" ? "#FFD700" : "#FF6B6B"} stroke="none" opacity="0.9" />
      </g>
    </svg>
  );
};

// =====================================================================
// ♕ QUEEN — Crown with 3 points, elegant curves, rounder body
// Memory tip: "Queen = 3-point Crown + Curvy Body = The Most Powerful"
// =====================================================================
export const SvgQueen: React.FC<PieceProps> = ({ color, className, theme = "classic" }) => {
  const s = THEME_STYLES[theme][color];
  return (
    <svg viewBox="0 0 45 45" className={className} style={{ filter: s.glow }} width="100%" height="100%">
      <g fill={s.fill} fillRule="evenodd" stroke={s.stroke} strokeWidth={SW} strokeLinecap="round" strokeLinejoin="round">
        {/* Three crown points */}
        <circle cx="8" cy="11" r="1.8" />
        <circle cx="24" cy="9" r="1.8" />
        <circle cx="40" cy="11" r="1.8" />
        {/* Elegant body */}
        <path d="M9 37c5.5 3 21.5 3 27 0v-5s8.5-12 1.5-16c-7-4-10 7-10 7s-1.5-11-5-11-5 11-5 11-3-11-10-7c-7 4 1.5 16 1.5 16v5z" />
        {/* Horizontal bands */}
        <path d="M11.5 30c5.5 1.5 16.5 1.5 22 0" />
        <path d="M11.5 33.5c5.5 1.5 16.5 1.5 22 0" />
      </g>
    </svg>
  );
};

// =====================================================================
// ♖ ROOK — Castle shape, flat top with battlements, very blocky
// Memory tip: "Rook = Castle = Flat Square Top = Moves Straight"
// =====================================================================
export const SvgRook: React.FC<PieceProps> = ({ color, className, theme = "classic" }) => {
  const s = THEME_STYLES[theme][color];
  return (
    <svg viewBox="0 0 45 45" className={className} style={{ filter: s.glow }} width="100%" height="100%">
      <g fill={s.fill} fillRule="evenodd" stroke={s.stroke} strokeWidth={SW} strokeLinecap="round" strokeLinejoin="round">
        {/* Base */}
        <path d="M9 39h27v-3H9v3z" />
        {/* Tall body */}
        <path d="M12 36v-7.5h21V36H12z" />
        <path d="M12 28.5V18h21v10.5H12.25z" />
        {/* Battlements (4 castle towers) */}
        <path d="M14 18l-2.25-6H17V9h3.75v3h3.5V9H28v3h3.75V9h3.75v3H35.5l-2.25 6H14z" />
        {/* Window */}
        <rect x="17" y="21" width="4" height="4" rx="1" fill={s.stroke} opacity="0.4" />
      </g>
    </svg>
  );
};

// =====================================================================
// ♗ BISHOP — Mitre hat, pointed top with cross, diagonal slash visible
// Memory tip: "Bishop = Pointy Hat + Cross = Moves Diagonal"
// =====================================================================
export const SvgBishop: React.FC<PieceProps> = ({ color, className, theme = "classic" }) => {
  const s = THEME_STYLES[theme][color];
  return (
    <svg viewBox="0 0 45 45" className={className} style={{ filter: s.glow }} width="100%" height="100%">
      <g fill={s.fill} fillRule="evenodd" stroke={s.stroke} strokeWidth={SW} strokeLinecap="round" strokeLinejoin="round">
        {/* Robe / body */}
        <path d="M9 36c3.39 1.45 13.84 2.18 27 0v-4.5H9V36z" />
        {/* Main oval body */}
        <path d="M22.5 12.5c-3.1 0-7.5 4.9-7.5 12 0 5.1 3 7 7.5 7s7.5-1.9 7.5-7c0-7.1-4.4-12-7.5-12z" />
        {/* Cross on top */}
        <path d="M22.5 6v3" />
        <path d="M18.75 7.5h7.5" />
        {/* Diagonal slash (the "bishop cut") */}
        <path d="M17.5 18h10" />
        <path d="M22.5 14v8" />
        <circle cx="22.5" cy="4.5" r="1.5" />
      </g>
    </svg>
  );
};

// =====================================================================
// ♘ KNIGHT — CLEAR HORSE HEAD with mane, ears, eye, nostril
// Memory tip: "Knight = HORSE = The Only Animal = Jumps in L-shape"
// =====================================================================
export const SvgKnight: React.FC<PieceProps> = ({ color, className, theme = "classic" }) => {
  const s = THEME_STYLES[theme][color];
  return (
    <svg viewBox="0 0 45 45" className={className} style={{ filter: s.glow }} width="100%" height="100%">
      <g fill={s.fill} fillRule="evenodd" stroke={s.stroke} strokeWidth={SW} strokeLinecap="round" strokeLinejoin="round">
        {/* Horse HEAD silhouette — clearly a horse profile facing left */}
        <path d="M22 10c-5 0-9.5 4.5-9.5 9.5 0 2.5.5 5 2.5 6.5L12.5 36h21l-2.5-9c3-1.5 4-4.5 4-8.5 0-4.5-4.5-8.5-13-8.5z" />
        {/* Horse EAR (pointy triangle on top) */}
        <path d="M16.5 9.5l1.5 3" fill="none" />
        {/* Horse EYE */}
        <circle cx="18" cy="17.5" r="1.2" fill={s.stroke} stroke="none" />
        {/* Horse NOSTRIL */}
        <circle cx="15.5" cy="20.5" r="0.7" fill="none" />
        {/* Mouth line */}
        <path d="M14 22c0.5 0.5 1.5 0.5 2 0" fill="none" />
        {/* Mane (hair along neck) */}
        <path d="M22 10c1 1 2 2 1.5 3.5" fill="none" opacity="0.6" />
      </g>
    </svg>
  );
};

// =====================================================================
// ♙ PAWN — Smallest piece, round head, tapered body, wide base
// Memory tip: "Pawn = Small & Simple = Rounded Head = Moves Forward Only"
// =====================================================================
export const SvgPawn: React.FC<PieceProps> = ({ color, className, theme = "classic" }) => {
  const s = THEME_STYLES[theme][color];
  return (
    <svg viewBox="0 0 45 45" className={className} style={{ filter: s.glow }} width="100%" height="100%">
      <g fill={s.fill} fillRule="evenodd" stroke={s.stroke} strokeWidth={SW} strokeLinecap="round" strokeLinejoin="round">
        {/* Round head */}
        <path d="M22.5 9a6.5 6.5 0 0 0-6.5 6.5c0 2.5.5 5 2.5 7L15.5 36h14l-3-13.5c2-2 2.5-4.5 2.5-7A6.5 6.5 0 0 0 22.5 9z" />
        {/* Wide base */}
        <path d="M15.5 33h14" />
        <path d="M17 36h11" />
      </g>
    </svg>
  );
};

// =====================================================================
// 🎯 PIECE SELECTOR
// =====================================================================
export const SvgPiece: React.FC<{
  type: string;
  color: "w" | "b";
  className?: string;
  theme?: BoardTheme;
}> = ({ type, color, className, theme = "classic" }) => {
  switch (type.toLowerCase()) {
    case "k": return <SvgKing color={color} className={className} theme={theme} />;
    case "q": return <SvgQueen color={color} className={className} theme={theme} />;
    case "r": return <SvgRook color={color} className={className} theme={theme} />;
    case "b": return <SvgBishop color={color} className={className} theme={theme} />;
    case "n": return <SvgKnight color={color} className={className} theme={theme} />;
    case "p": default: return <SvgPawn color={color} className={className} theme={theme} />;
  }
};
