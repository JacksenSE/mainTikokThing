// src/components/StreamOverlay.tsx
import { useEffect, useRef } from "react";
import type { GameState } from "../types/game";
import { Heart, Clock, Trophy, Vote, Zap, Shield, Siren as Fire, Snowflake } from "lucide-react";
import confetti from "canvas-confetti";
import { getRankColor } from "../types/game";
import { isEventActive } from "../data/mini_events";

interface StreamOverlayProps {
  gameState: GameState;
}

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
    currentEvent,
    allies,
    giftLeaderboard,
    backgroundTheme
  } = gameState;

  const lastCorrect = (gameState as any).lastCorrect as
    | { username: string; profilePicture?: string }
    | undefined;
  const justSolvedWord = (gameState as any).justSolvedWord as string | undefined;

  const prevHpRef = useRef<number | null>(null);

  const dashLineText =
    phase === "intermission"
      ? spaced(justSolvedWord || secretWord || "")
      : (secretWordMasked || "—");

  // 🆕 Dynamic background based on boss theme
  const getBackgroundClass = () => {
    switch (backgroundTheme) {
      case 'ocean': return 'bg-gradient-to-br from-blue-900 via-cyan-900 to-teal-900';
      case 'fantasy': return 'bg-gradient-to-br from-purple-900 via-pink-900 to-red-900';
      case 'sci-fi': return 'bg-gradient-to-br from-gray-900 via-purple-900 to-blue-900';
      case 'nature': return 'bg-gradient-to-br from-green-900 via-emerald-900 to-teal-900';
      case 'space': return 'bg-gradient-to-br from-black via-purple-900 to-blue-900';
      case 'music': return 'bg-gradient-to-br from-yellow-900 via-orange-900 to-red-900';
      case 'apocalypse': return 'bg-gradient-to-br from-red-900 via-black to-gray-900';
      case 'cosmic': return 'bg-gradient-to-br from-purple-900 via-indigo-900 to-black';
      default: return 'bg-gradient-to-b from-gray-950 to-gray-900';
    }
  };

  /* -------------------- EFFECTS -------------------- */
  useEffect(() => {
    if (phase === "intermission" && lastCorrect) {
      launchFireworks();
    }
  }, [phase, lastCorrect]);

  useEffect(() => {
    if (phase === "leaderboard") {
      launchFireworks(true);
    }
  }, [phase]);

  useEffect(() => {
    if (phase === "battle" && currentBoss) {
      const prevHp = prevHpRef.current;
      const hp = currentBoss.currentHp;

      if (prevHp !== null && hp < prevHp) {
        const hpLost = prevHp - hp;

        const bossEl = document.querySelector(".boss-container");
        if (bossEl) {
          bossEl.classList.add("animate-bounce");
          setTimeout(() => bossEl.classList.remove("animate-bounce"), 500);
        }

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

  /* -------------------- PAUSED -------------------- */
  if (phase === "paused") {
    return (
      <div className={`fixed inset-0 ${getBackgroundClass()} flex items-center justify-center`}>
        <div className="text-center">
          <div className="text-6xl mb-4 animate-pulse">⚡</div>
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
      <div className={`fixed inset-0 ${getBackgroundClass()} flex flex-col items-center justify-center p-8`}>
        <div className="text-center mb-8">
          <Trophy className="w-16 h-16 text-yellow-400 mx-auto mb-4 animate-bounce" />
          <h1 className="text-5xl font-bold text-white mb-2 animate-pulse">
            Boss Defeated!
          </h1>
          <p className="text-2xl text-gray-300">
            {currentBoss?.name} has fallen
          </p>
          {currentBoss?.isMegaBoss && (
            <div className="text-lg text-purple-400 mt-2 animate-pulse">
              🌟 MEGA BOSS CONQUERED! 🌟
            </div>
          )}
          <div className="flex items-center justify-center mt-4 text-xl text-yellow-400">
            <Clock className="w-6 h-6 mr-2" />
            {phaseTimer}s
          </div>
        </div>

        <div className="bg-black/40 rounded-lg p-6 backdrop-blur-sm border border-purple-500/30 w-full max-w-4xl">
          <h2 className="text-2xl font-bold text-white mb-4 text-center">
            🏆 Champions 🏆
          </h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Main Leaderboard */}
            <div className="space-y-3">
              <h3 className="text-lg font-semibold text-purple-300">Top Guessers</h3>
              {leaderboard.slice(0, 5).map((player, index) => (
                <div
                  key={player.id}
                  className="flex items-center justify-between rounded-lg p-4 border border-purple-400/20 bg-gradient-to-r from-purple-600/20 to-blue-600/20"
                  data-player={player.username}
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
                    <div>
                      <span 
                        className="font-semibold text-white"
                        style={{ color: getRankColor(player.rank) }}
                      >
                        {player.username}
                      </span>
                      <div className="text-xs text-gray-400">
                        {player.rank} • Streak: {player.currentStreak}
                      </div>
                    </div>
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

            {/* Gift Leaderboard */}
            <div className="space-y-3">
              <h3 className="text-lg font-semibold text-pink-300">Top Gifters</h3>
              {giftLeaderboard.slice(0, 5).map((gifter, index) => (
                <div
                  key={gifter.username}
                  className="flex items-center justify-between rounded-lg p-4 border border-pink-400/20 bg-gradient-to-r from-pink-600/20 to-purple-600/20"
                >
                  <div className="flex items-center">
                    <div className="w-8 h-8 rounded-full bg-pink-600 text-white flex items-center justify-center font-bold mr-4">
                      {index + 1}
                    </div>
                    <span className="font-semibold text-white">
                      {gifter.username}
                    </span>
                  </div>
                  <div className="text-right">
                    <div className="text-pink-400 font-bold">
                      💎 {gifter.totalDiamonds}
                    </div>
                  </div>
                </div>
              ))}
            </div>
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
      <div className={`fixed inset-0 ${getBackgroundClass()} flex flex-col items-center justify-center p-8`}>
        <div className="text-center mb-8">
          <Vote className="w-16 h-16 text-purple-400 mx-auto mb-4 animate-pulse" />
          <h1 className="text-5xl font-bold text-white mb-2">
            Choose Your Next Boss!
          </h1>
          <p className="text-xl text-gray-300">Type 1, 2, or 3 in chat to vote</p>
          <div className="flex items-center justify-center mt-4 text-2xl text-yellow-400">
            <Clock className="w-8 h-8 mr-2" />
            {phaseTimer}s
          </div>
        </div>

        <div className="grid grid-cols-3 gap-6 w-full max-w-6xl">
          {bossOptions.map((boss, index) => {
            const count = counts.get(boss.id) || 0;
            const isLeading =
              count > 0 && Math.max(...Array.from(counts.values())) === count;
            return (
              <div
                key={boss.id}
                className={`rounded-lg p-6 transition-all transform hover:scale-[1.02] border-2 ${
                  isLeading
                    ? "border-yellow-400 shadow-lg shadow-yellow-400/20 bg-gray-900/70 animate-pulse"
                    : "border-gray-600 bg-gray-900/50"
                }`}
                style={{ borderColor: isLeading ? "#fbbf24" : boss.color }}
              >
                <div className="text-center">
                  <div className="text-6xl mb-4 animate-bounce">{boss.icon}</div>
                  <h3 className="text-2xl font-bold text-white mb-1">
                    {boss.name}
                  </h3>
                  <p className="text-sm text-gray-300 mb-2">{boss.theme}</p>
                  {boss.isMegaBoss && (
                    <div className="text-xs text-purple-400 mb-2 animate-pulse">
                      ⭐ MEGA BOSS ⭐
                    </div>
                  )}
                  <div className="flex items-center justify-center mb-4 text-white">
                    <Heart className="w-5 h-5 text-red-500 mr-2" />
                    <span>{boss.maxHp} HP</span>
                  </div>
                  <div className="bg-black/40 rounded-lg p-3">
                    <div className="text-3xl font-bold text-yellow-400">
                      {index + 1}
                    </div>
                    <div className="text-lg text-white">{count} votes</div>
                    {isLeading && (
                      <div className="text-sm text-yellow-400 animate-pulse">
                        👑 LEADING
                      </div>
                    )}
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
      <div className={`fixed inset-0 ${getBackgroundClass()} text-white`}>
        {currentBoss && (
          <div className="max-w-2xl mx-auto px-4 pt-6 boss-container">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="text-4xl animate-pulse">{currentBoss.icon}</div>
                <div>
                  <div className="text-xl font-semibold">{currentBoss.name}</div>
                  <div className="text-xs text-gray-400">
                    {currentBoss.theme}
                    {currentBoss.isMegaBoss && (
                      <span className="ml-2 text-purple-400">⭐ MEGA BOSS</span>
                    )}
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
                    className={`h-full transition-all duration-500 ${
                      currentBoss.isEnraged 
                        ? "bg-red-600 animate-pulse" 
                        : "bg-red-500"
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
                {currentBoss.isEnraged && (
                  <div className="text-xs text-red-400 mt-1 animate-pulse">
                    🔥 ENRAGED!
                  </div>
                )}
              </div>
            </div>

            <div className="mt-4 flex items-center justify-center">
              <div className="inline-flex items-center gap-3 bg-black/40 border border-gray-700 rounded-lg px-4 py-2">
                <div className="font-mono tracking-[0.35em] text-lg text-gray-100 whitespace-pre animate-pulse">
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
      <div className={`fixed inset-0 ${getBackgroundClass()} text-white relative overflow-hidden`}>
        {/* 🆕 Active Event Banner */}
        {currentEvent && isEventActive(currentEvent) && (
          <div className="absolute top-4 left-1/2 transform -translate-x-1/2 z-50">
            <div className="bg-gradient-to-r from-yellow-500 to-orange-500 text-black px-6 py-2 rounded-full font-bold text-sm animate-pulse shadow-lg">
              <div className="flex items-center gap-2">
                {currentEvent.effect === 'double_damage' && <Zap className="w-4 h-4" />}
                {currentEvent.effect === 'word_storm' && <Fire className="w-4 h-4" />}
                {currentEvent.effect === 'mirror_mode' && <Shield className="w-4 h-4" />}
                {currentEvent.name} Active!
              </div>
            </div>
          </div>
        )}

        {/* 🆕 Allies Display */}
        {allies.length > 0 && (
          <div className="absolute top-4 right-4 z-40">
            <div className="bg-black/60 rounded-lg p-3 border border-blue-500/30">
              <div className="text-xs text-blue-300 mb-2">Active Allies</div>
              <div className="flex flex-wrap gap-2">
                {allies.map(ally => (
                  <div key={ally.id} className="flex items-center gap-1 text-xs">
                    <span className="text-lg">{ally.icon}</span>
                    <span className="text-blue-200">{ally.name}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="max-w-2xl mx-auto px-4 pt-6 boss-container">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`text-4xl ${currentBoss.isEnraged ? 'animate-bounce text-red-400' : ''}`}>
                {currentBoss.icon}
              </div>
              <div>
                <div className="text-xl font-semibold flex items-center gap-2">
                  {currentBoss.name}
                  {currentBoss.isMegaBoss && (
                    <span className="text-purple-400 text-sm animate-pulse">⭐ MEGA</span>
                  )}
                  {currentBoss.phase && currentBoss.maxPhases && (
                    <span className="text-yellow-400 text-sm">
                      Phase {currentBoss.phase}/{currentBoss.maxPhases}
                    </span>
                  )}
                </div>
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
                  className={`h-full transition-all duration-500 ${
                    currentBoss.isEnraged
                      ? "bg-red-600 animate-pulse shadow-lg shadow-red-500/50"
                      : hpPct < 30
                      ? "bg-orange-500"
                      : "bg-red-500"
                  }`}
                  style={{ width: `${hpPct}%` }}
                />
              </div>
              {currentBoss.isEnraged && (
                <div className="text-xs text-red-400 mt-1 animate-pulse font-bold">
                  🔥 ENRAGED! 🔥
                </div>
              )}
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
          <div className="flex items-center gap-4">
            <span>Players: {players.size}</span>
            <span>Total Damage: {totalDamageDealt}</span>
            {allies.length > 0 && (
              <span className="text-blue-300">Allies: {allies.length}</span>
            )}
          </div>
          {currentEvent && isEventActive(currentEvent) && (
            <div className="text-yellow-300 animate-pulse">
              {currentEvent.name} • {Math.ceil((currentEvent.startTime! + currentEvent.duration * 1000 - Date.now()) / 1000)}s
            </div>
          )}
        </div>

        <div className="max-w-4xl mx-auto px-4 mt-4">
          <div className="bg-black/30 border border-gray-800 rounded-2xl p-4">
            <div className="text-lg font-semibold text-white mb-3">
              Recent Guesses
            </div>
            <div className="space-y-2 max-h-[62vh] overflow-y-auto pr-1">
              {recent.map((g) => {
                const bgClass = g.isCorrect
                  ? g.isCritical
                    ? "bg-red-700/60 border border-red-500/50"
                    : "bg-emerald-700/40"
                  : g.rank <= 10
                  ? "bg-sky-700/40"
                  : g.rank <= 40
                  ? "bg-cyan-700/40"
                  : g.rank <= 120
                  ? "bg-teal-700/40"
                  : "bg-gray-800/60";

                const textClass = g.isCorrect
                  ? g.isCritical
                    ? "text-red-100"
                    : "text-emerald-100"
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
                    className={`rounded-xl px-4 py-2 ${bgClass} ${textClass} flex items-center justify-between transition-all duration-300`}
                    data-player={g.username}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center text-[12px] font-bold">
                        {g.username.charAt(0).toUpperCase()}
                      </div>
                      <div className="truncate">
                        <span className="font-semibold">{g.username}</span>{" "}
                        <span className="opacity-90">"{g.word}"</span>
                        {g.isCritical && (
                          <span className="ml-2 text-red-300 animate-pulse">💥 CRIT!</span>
                        )}
                        {g.comboMultiplier && g.comboMultiplier > 1 && (
                          <span className="ml-2 text-yellow-300">
                            x{g.comboMultiplier.toFixed(1)}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="text-xs shrink-0 ml-3">
                      {g.isCorrect ? (
                        <div className="text-right">
                          <div className="text-green-300">✓ {g.damage} DMG</div>
                          <div className="text-yellow-300">+{g.points} pts</div>
                        </div>
                      ) : (
                        `#${g.rank} (${Math.round(g.similarity * 100)}%)`
                      )}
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
    <div className={`fixed inset-0 ${getBackgroundClass()} text-gray-200 flex items-center justify-center`}>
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