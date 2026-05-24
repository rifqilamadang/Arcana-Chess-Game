import { useEffect, useRef } from "react";
import type { Chess } from "chess.js";

interface MoveHistoryProps {
  game: Chess;
}

export default function MoveHistory({ game }: MoveHistoryProps) {
  const history = game.history();
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [history.length]);

  const pairs: { num: number; white?: string; black?: string }[] = [];
  for (let i = 0; i < history.length; i += 2) {
    pairs.push({
      num: i / 2 + 1,
      white: history[i],
      black: history[i + 1],
    });
  }

  return (
    <div className="bg-stone-900/60 border border-stone-700 rounded-lg overflow-hidden flex flex-col">
      <div className="px-3 py-2 bg-stone-950/60 border-b border-stone-700 text-sm font-semibold text-stone-200">
        Move History
      </div>
      <div
        ref={scrollRef}
        className="overflow-y-auto max-h-64 font-mono text-sm"
      >
        {pairs.length === 0 ? (
          <div className="px-3 py-4 text-stone-500 text-center italic">
            No moves yet — White to play
          </div>
        ) : (
          <table className="w-full">
            <tbody>
              {pairs.map((p) => (
                <tr
                  key={p.num}
                  className="border-b border-stone-800 last:border-0 hover:bg-stone-800/40"
                >
                  <td className="px-3 py-1 text-stone-500 w-10">{p.num}.</td>
                  <td className="px-2 py-1 text-stone-100">{p.white}</td>
                  <td className="px-2 py-1 text-stone-300">{p.black || ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
