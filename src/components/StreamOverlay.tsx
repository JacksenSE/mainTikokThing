// src/components/StreamOverlay.tsx
import { useEffect, useRef } from "react";
import type { GameState } from "../types/game";
import { Heart, Clock, Trophy, Vote } from "lucide-react";
import confetti from "canvas-confetti";

interface StreamOverlayProps {
  gameState: GameState;
}

/** "ball" -> "b a l l" (preserves spacing like "- - - -") */
function spaced(word: string): string {
  return (word || "").split("").join(" ");
}

export function StreamOverlay({ gameState }: StreamOverlayProps) {
  const {
    phase,
    currentBoss,
    secretWordMasked,
    secretMeta,
    secretWord,
    guesses,
    leaderboard,
    votes,
    bossOptions,
    phaseTimer,
    players,
    totalDamageDealt,
  } = gameState;

  const lastCorrect = (gameState as any).lastCorrect as
    | { username: string; profilePicture?: string }
    | undefined;
  const justSolvedWord =
    (gameState as any).justSolvedWord as string | undefined;

  /** Track boss HP for animations */
  const prevHpRef = useRef<number | null>(null);

  /** What should appear in the dash slot line right now */
  const dashLineText =
    phase === "intermission"
      ? spaced(justSolvedWord || secretWord || "")
      : (secretWordMasked || "—");

  /* -------------------- EFFECTS -------------------- */

  // Fireworks when a correct guess happens (intermission phase)
  useEffect(() => {
    if (phase === "intermission" && lastCorrect) {
      launchFireworks();
      playSound("/sounds/correct.mp3");
    }
  }, [phase, lastCorrect]);

  // Big fireworks when boss is defeated (leaderboard phase)
  useEffect(() => {
    if (phase === "leaderboard") {
      launchFireworks(true);
      playSound("/sounds/victory.mp3");
    }
  }, [phase]);

  // Boss damage animations
  useEffect(() => {
    if (phase === "battle" && currentBoss) {
      const prevHp = prevHpRef.current;
      const hp = currentBoss.currentHp;

      if (prevHp !== null && hp < prevHp) {
        const hpLost = prevHp - hp;

        // Play a hit sound
        playSound("/sounds/boss-hit.mp3");

        // Shake effect on boss container
        const bossEl = document.querySelector(".boss-container");
        if (bossEl) {
          bossEl.classList.add("animate-shake");
          setTimeout(() => bossEl.classList.remove("animate-shake"), 500);
        }

        // Extra effect if big damage
        if (hpLost > currentBoss.maxHp * 0.2) {
          confetti({
            particleCount: 50,
            spread: 100,
            origin: { x: 0.5, y: 0.3 },
          });
        }
      }

      prevHpRef.current = hp;
    }
  }, [phase, currentBoss?.currentHp]);

  function launchFireworks(big: boolean = false) {
    const duration = 1200;
    const animationEnd = Date.now() + duration;
    const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 100 };

    const interval: any = setInterval(() => {
      const timeLeft = animationEnd - Date.now();

      if (timeLeft <= 0) {
        return clearInterval(interval);
      }

      const particleCount = big ? 200 : 80;
      confetti({
        ...defaults,
        particleCount,
        origin: { x: Math.random(), y: Math.random() - 0.2 },
      });
    }, 250);
  }

  function playSound(src: string) {
    const audio = new Audio(src);
    audio.volume = 0.6;
    audio.play().catch(() => {
      // ignore autoplay restrictions, works in OBS browser source
    });
  }

  /* -------------------- PAUSED -------------------- */
  if (phase === "paused") {
    return (
      <div className="fixed inset-0 bg-gradient-to-br from-gray-900 to-black flex items-center justify-center">
        <div className="text-center">
          <div className="text-6xl mb-4">⚡</div>
          <h1 className="text-4xl font-bold text-white mb-2">
            TikTok Word Battle
          </h1>
          <p className="text-xl text-gray-400">Game is paused</p>
        </div>
      </div>
    );
  }

  /* -------------------- LEADERBOARD -------------------- */
  if (phase === "leaderboard") {
    return (
      <div className="fixed inset-0 bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 flex flex-col items-center justify-center p-8">
        <div className="text-center mb-8">
          <Trophy className="w-16 h-16 text-yellow-400 mx-auto mb-4" />
          <h1 className="text-5xl font-bold text-white mb-2">
            Boss Defeated!
          </h1>
          <p className="text-2xl text-gray-300">
            {currentBoss?.name} has fallen
          </p>
          <div className="flex items-center justify-center mt-4 text-xl text-yellow-400">
            <Clock className="w-6 h-6 mr-2" />
            {phaseTimer}s
          </div>
        </div>

        <div className="bg-black/40 rounded-lg p-6 backdrop-blur-sm border border-purple-500/30 w-full max-w-2xl">
          <h2 className="text-2xl font-bold text-white mb-4 text-center">
            🏆 Champions 🏆
          </h2>
          <div className="space-y-3">
            {leaderboard.slice(0, 5).map((player, index) => (
              <div
                key={player.id}
                className="flex items-center justify-between rounded-lg p-4 border border-purple-400/20 bg-gradient-to-r from-purple-600/20 to-blue-600/20"
              >
                <div className="flex items-center">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center font-bold mr-4 ${
                      index === 0
                        ? "bg-yellow-500 text-black"
                        : index === 1
                        ? "bg-gray-300 text-black"
                        : index === 2
                        ? "bg-amber-600 text-black"
                        : "bg-purple-600 text-white"
                    }`}
                  >
                    {index + 1}
                  </div>
                  {player.profilePicture ? (
                    <img
                      src={player.profilePicture}
                      alt={player.username}
                      className="w-8 h-8 rounded-full mr-3 object-cover"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full mr-3 bg-white/10 flex items-center justify-center text-sm">
                      {player.username.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <span className="font-semibold text-white">
                    {player.username}
                  </span>
                </div>
                <div className="text-right">
                  <div className="text-yellow-400 font-bold">
                    {player.points} pts
                  </div>
                  <div className="text-sm text-gray-300">
                    {player.correctGuesses} correct
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  /* -------------------- VOTING -------------------- */
  if (phase === "voting") {
    const counts = new Map<string, number>();
    votes.forEach((v) => counts.set(v.bossId, (counts.get(v.bossId) || 0) + 1));

    return (
      <div className="fixed inset-0 bg-gradient-to-br from-gray-900 via-purple-900 to-black flex flex-col items-center justify-center p-8">
        <div className="text-center mb-8">
          <Vote className="w-16 h-16 text-purple-400 mx-auto mb-4" />
          <h1 className="text-5xl font-bold text-white mb-2">
            Choose Your Next Boss!
          </h1>
          <p className="text-xl text-gray-300">Type 1, 2, or 3 in chat to vote</p>
          <div className="flex items-center justify-center mt-4 text-2xl text-yellow-400">
            <Clock className="w-8 h-8 mr-2" />
            {phaseTimer}s
          </div>
        </div>

        <div className="grid grid-cols-3 gap-6 w-full max-w-4xl">
          {bossOptions.map((boss, index) => {
            const count = counts.get(boss.id) || 0;
            const isLeading =
              count > 0 && Math.max(...Array.from(counts.values())) === count;
            return (
              <div
                key={boss.id}
                className={`rounded-lg p-6 transition-all transform hover:scale-[1.02] border-2 ${
                  isLeading
                    ? "border-yellow-400 shadow-lg shadow-yellow-400/20 bg-gray-900/70"
                    : "border-gray-600 bg-gray-900/50"
                }`}
                style={{ borderColor: isLeading ? "#fbbf24" : boss.color }}
              >
                <div className="text-center">
                  <div className="text-6xl mb-4">{boss.icon}</div>
                  <h3 className="text-2xl font-bold text-white mb-1">
                    {boss.name}
                  </h3>
                  <p className="text-sm text-gray-300 mb-2">{boss.theme}</p>
                  <div className="flex items-center justify-center mb-4 text-white">
                    <Heart className="w-5 h-5 text-red-500 mr-2" />
                    <span>{boss.maxHp} HP</span>
                  </div>
                  <div className="bg-black/40 rounded-lg p-3">
                    <div className="text-3xl font-bold text-yellow-400">
                      {index + 1}
                    </div>
                    <div className="text-lg text-white">{count} votes</div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  /* -------------------- INTERMISSION -------------------- */
  if (phase === "intermission") {
    return (
      <div className="fixed inset-0 bg-gradient-to-b from-gray-950 to-gray-900 text-white">
        {currentBoss && (
          <div className="max-w-2xl mx-auto px-4 pt-6 boss-container">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="text-4xl">{currentBoss.icon}</div>
                <div>
                  <div className="text-xl font-semibold">{currentBoss.name}</div>
                  <div className="text-xs text-gray-400">
                    {currentBoss.theme}
                  </div>
                </div>
              </div>

              <div className="w-[160px] max-w-[25vw] transition-all duration-500">
                <div className="flex items-center justify-between text-[11px] text-gray-300 mb-1">
                  <span>Health</span>
                  <span>
                    {currentBoss.currentHp} / {currentBoss.maxHp}
                  </span>
                </div>
                <div className="h-3 bg-gray-800/80 rounded-full overflow-hidden border border-gray-700">
                  <div
                    className={`h-full bg-red-500 transition-all duration-500 ${
                      currentBoss.currentHp < currentBoss.maxHp * 0.3
                        ? "animate-pulse"
                        : ""
                    }`}
                    style={{
                      width: `${Math.max(
                        0,
                        Math.min(
                          100,
                          (currentBoss.currentHp / currentBoss.maxHp) * 100
                        )
                      )}%`,
                    }}
                  />
                </div>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-center">
              <div className="inline-flex items-center gap-3 bg-black/40 border border-gray-700 rounded-lg px-4 py-2">
                <div className="font-mono tracking-[0.35em] text-lg text-gray-100 whitespace-pre">
                  {dashLineText}
                </div>
                {secretMeta && (
                  <div className="text-[11px] text-gray-400">{secretMeta}</div>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="max-w-4xl mx-auto mt-8 px-4">
          <div className="rounded-2xl border border-emerald-700 bg-emerald-900/25 px-5 py-6 text-emerald-100">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-full bg-emerald-700/40 overflow-hidden flex items-center justify-center shrink-0">
                {lastCorrect?.profilePicture ? (
                  <img
                    src={lastCorrect.profilePicture}
                    alt={lastCorrect.username}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-sm font-semibold">
                    {(lastCorrect?.username || "✔").charAt(0).toUpperCase()}
                  </span>
                )}
              </div>

              <div className="flex-1">
                <div className="text-lg sm:text-xl font-semibold">
                  ✅ Correct
                  {lastCorrect?.username ? ` — ${lastCorrect.username}!` : "!"}
                </div>
                <div className="text-sm text-emerald-200/90 mt-1">
                  Get ready… a new word starts in{" "}
                  <span className="font-semibold">{phaseTimer}s</span>.
                </div>
              </div>

              <div className="hidden sm:flex items-center gap-2 text-emerald-200/80 shrink-0">
                <Clock className="w-4 h-4" />
                <span className="text-sm">{phaseTimer}s</span>
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-4xl mx-auto px-4 mt-8">
          <div className="bg-black/30 border border-gray-800 rounded-2xl p-4 min-h-[40vh]" />
        </div>
      </div>
    );
  }

  /* -------------------- BATTLE -------------------- */
  if (phase === "battle" && currentBoss) {
    const recent = guesses.slice(-12).reverse();
    const hpPct = Math.max(
      0,
      Math.min(100, (currentBoss.currentHp / currentBoss.maxHp) * 100)
    );

    return (
      <div className="fixed inset-0 bg-gradient-to-b from-gray-950 to-gray-900 text-white">
        <div className="max-w-2xl mx-auto px-4 pt-6 boss-container">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="text-4xl">{currentBoss.icon}</div>
              <div>
                <div className="text-xl font-semibold">{currentBoss.name}</div>
                <div className="text-xs text-gray-400">{currentBoss.theme}</div>
              </div>
            </div>

            <div className="w-[160px] max-w-[25vw] transition-all duration-500">
              <div className="flex items-center justify-between text-[11px] text-gray-300 mb-1">
                <span>Health</span>
                <span>
                  {currentBoss.currentHp} / {currentBoss.maxHp}
                </span>
              </div>
              <div className="h-3 bg-gray-800/80 rounded-full overflow-hidden border border-gray-700">
                <div
                  className={`h-full bg-red-500 transition-all duration-500 ${
                    currentBoss.currentHp < currentBoss.maxHp * 0.3
                      ? "animate-pulse"
                      : ""
                  }`}
                  style={{ width: `${hpPct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-center">
            <div className="inline-flex items-center gap-3 bg-black/40 border border-gray-700 rounded-lg px-4 py-2">
              <div className="font-mono tracking-[0.35em] text-lg text-gray-100 whitespace-pre">
                {dashLineText}
              </div>
              {secretMeta && (
                <div className="text-[11px] text-gray-400">{secretMeta}</div>
              )}
            </div>
          </div>
        </div>

        <div className="max-w-4xl mx-auto px-4 mt-4 flex items-center justify-between text-xs text-gray-300">
          <div>Players: {players.size}</div>
          <div>Total Damage: {totalDamageDealt}</div>
        </div>

        <div className="max-w-4xl mx-auto px-4 mt-4">
          <div className="bg-black/30 border border-gray-800 rounded-2xl p-4">
            <div className="text-lg font-semibold text-white mb-3">
              Recent Guesses
            </div>
            <div className="space-y-2 max-h-[62vh] overflow-y-auto pr-1">
              {recent.map((g) => {
                const bgClass = g.isCorrect
                  ? "bg-emerald-700/40"
                  : g.rank <= 10
                  ? "bg-sky-700/40"
                  : g.rank <= 40
                  ? "bg-cyan-700/40"
                  : g.rank <= 120
                  ? "bg-teal-700/40"
                  : "bg-gray-800/60";

                const textClass = g.isCorrect
                  ? "text-emerald-100"
                  : g.rank <= 10
                  ? "text-sky-100"
                  : g.rank <= 40
                  ? "text-cyan-100"
                  : g.rank <= 120
                  ? "text-teal-100"
                  : "text-gray-200";

                return (
                  <div
                    key={g.id}
                    className={`rounded-xl px-4 py-2 ${bgClass} ${textClass} flex items-center justify-between`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center text-[12px] font-bold">
                        {g.username.charAt(0).toUpperCase()}
                      </div>
                      <div className="truncate">
                        <span className="font-semibold">{g.username}</span>{" "}
                        <span className="opacity-90">“{g.word}”</span>
                      </div>
                    </div>
                    <div className="text-xs shrink-0 ml-3">
                      {g.isCorrect
                        ? "✓"
                        : `#${g.rank} (${Math.round(g.similarity * 100)}%)`}
                    </div>
                  </div>
                );
              })}
              {recent.length === 0 && (
                <div className="text-sm text-gray-400 py-6 text-center">
                  No guesses yet… try one in chat!
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* -------------------- FALLBACK -------------------- */
  return (
    <div className="fixed inset-0 bg-gray-900 text-gray-200 flex items-center justify-center">
      <div className="text-center">
        <p className="text-xl">Preparing…</p>
        {phaseTimer ? (
          <p className="text-sm text-gray-400 mt-2">Next phase in {phaseTimer}s</p>
        ) : null}
      </div>
    </div>
  );
}

export default StreamOverlay;
