import { useState } from 'react';
import { GameState,} from '../types/game';
import { BOSSES } from '../data/bosses';
import { Play, Pause, RotateCcw, SkipBack as Skip, Users, Trophy, Clock } from 'lucide-react';

interface AdminPanelProps {
  gameState: GameState;
  onStartBossBattle: (bossId?: string) => void;
  onPauseGame: () => void;
  onResetGame: () => void;
  onForceNextPhase: () => void;
  onSetBossHp: (hp: number) => void;
  onProcessGuess: (username: string, guess: string) => void;
  onProcessVote: (username: string, bossId: string) => void;
}

export function AdminPanel({
  gameState,
  onStartBossBattle,
  onPauseGame,
  onResetGame,
  onForceNextPhase,
  onSetBossHp,
  onProcessGuess,
  onProcessVote
}: AdminPanelProps) {
  const [selectedBoss, setSelectedBoss] = useState<string>('');
  const [testUsername, setTestUsername] = useState('TestUser');
  const [testGuess, setTestGuess] = useState('');

  const handleStartBattle = () => {
    onStartBossBattle(selectedBoss || undefined);
  };

  const handleTestGuess = () => {
    if (testGuess.trim() && testUsername.trim()) {
      onProcessGuess(testUsername, testGuess.trim());
      setTestGuess('');
    }
  };

  const handleTestVote = (bossId: string) => {
    onProcessVote(testUsername, bossId);
  };

  const getPhaseColor = (phase: string) => {
    switch (phase) {
      case 'battle': return 'text-red-500';
      case 'leaderboard': return 'text-yellow-500';
      case 'voting': return 'text-purple-500';
      case 'paused': return 'text-gray-500';
      default: return 'text-gray-500';
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white p-6">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold mb-8 text-center">🎮 Game Admin Panel</h1>

        {/* Game Status */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Game Phase</p>
                <p className={`text-2xl font-bold capitalize ${getPhaseColor(gameState.phase)}`}>
                  {gameState.phase}
                </p>
              </div>
              <Clock className="w-8 h-8 text-blue-400" />
            </div>
            {gameState.phaseTimer > 0 && (
              <p className="text-yellow-400 text-lg mt-2">{gameState.phaseTimer}s remaining</p>
            )}
          </div>

          <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Players</p>
                <p className="text-2xl font-bold text-blue-400">{gameState.players.size}</p>
              </div>
              <Users className="w-8 h-8 text-blue-400" />
            </div>
          </div>

          <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Total Guesses</p>
                <p className="text-2xl font-bold text-green-400">{gameState.guesses.length}</p>
              </div>
              <Trophy className="w-8 h-8 text-green-400" />
            </div>
          </div>

          <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Boss HP</p>
                <p className="text-2xl font-bold text-red-400">
                  {gameState.currentBoss ? `${gameState.currentBoss.currentHp}/${gameState.currentBoss.maxHp}` : 'N/A'}
                </p>
              </div>
              <div className="text-2xl">{gameState.currentBoss?.icon || '❓'}</div>
            </div>
          </div>
        </div>

        {/* Game Controls */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
            <h2 className="text-xl font-bold mb-4">🎮 Game Controls</h2>
            
            <div className="space-y-4">
              <div className="flex gap-3">
                {gameState.phase === 'paused' ? (
                  <button
                    onClick={handleStartBattle}
                    className="flex items-center px-4 py-2 bg-green-600 hover:bg-green-700 rounded-lg transition-colors"
                  >
                    <Play className="w-5 h-5 mr-2" />
                    Start Battle
                  </button>
                ) : (
                  <button
                    onClick={onPauseGame}
                    className="flex items-center px-4 py-2 bg-red-600 hover:bg-red-700 rounded-lg transition-colors"
                  >
                    <Pause className="w-5 h-5 mr-2" />
                    Pause Game
                  </button>
                )}
                
                <button
                  onClick={onResetGame}
                  className="flex items-center px-4 py-2 bg-gray-600 hover:bg-gray-700 rounded-lg transition-colors"
                >
                  <RotateCcw className="w-5 h-5 mr-2" />
                  Reset
                </button>

                {gameState.phaseTimer > 0 && (
                  <button
                    onClick={onForceNextPhase}
                    className="flex items-center px-4 py-2 bg-purple-600 hover:bg-purple-700 rounded-lg transition-colors"
                  >
                    <Skip className="w-5 h-5 mr-2" />
                    Skip Phase
                  </button>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Select Boss for Next Battle
                </label>
                <select
                  value={selectedBoss}
                  onChange={(e) => setSelectedBoss(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Random Boss</option>
                  {BOSSES.map(boss => (
                    <option key={boss.id} value={boss.id}>
                      {boss.icon} {boss.name} ({boss.theme})
                    </option>
                  ))}
                </select>
              </div>

              {gameState.currentBoss && (
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Adjust Boss HP
                  </label>
                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min="0"
                      max={gameState.currentBoss.maxHp}
                      value={gameState.currentBoss.currentHp}
                      onChange={(e) => onSetBossHp(Number(e.target.value))}
                      className="flex-1"
                    />
                    <span className="text-sm text-gray-400 w-20">
                      {gameState.currentBoss.currentHp} HP
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
            <h2 className="text-xl font-bold mb-4">🧪 Test Controls</h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Test Username
                </label>
                <input
                  type="text"
                  value={testUsername}
                  onChange={(e) => setTestUsername(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter test username"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Test Guess
                </label>
                <div className="flex gap-2">
                  <input
                type="text"
                  value={testGuess}
                  onChange={(e) => setTestGuess(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleTestGuess()} // ✅ switched to onKeyDown
                  className="flex-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter a guess"
                  />
                  <button
                    onClick={handleTestGuess}
                    disabled={!testGuess.trim() || !testUsername.trim()}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed rounded-lg transition-colors"
                  >
                    Send
                  </button>
                </div>
              </div>

              {gameState.phase === 'voting' && (
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Test Vote
                  </label>
                  <div className="flex gap-2">
                    {gameState.bossOptions.map((boss, index) => (
                      <button
                        key={boss.id}
                        onClick={() => handleTestVote(boss.id)}
                        className="px-3 py-2 bg-purple-600 hover:bg-purple-700 rounded-lg transition-colors text-sm"
                      >
                        Vote {index + 1}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Current Game Info */}
        {gameState.currentBoss && (
          <div className="bg-gray-800 rounded-lg p-6 border border-gray-700 mb-6">
            <h2 className="text-xl font-bold mb-4">📊 Current Battle Info</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div>
                <h3 className="font-semibold text-gray-300 mb-2">Boss Details</h3>
                <div className="space-y-1 text-sm">
                  <p><span className="text-gray-400">Name:</span> {gameState.currentBoss.name}</p>
                  <p><span className="text-gray-400">Theme:</span> {gameState.currentBoss.theme}</p>
                  <p><span className="text-gray-400">HP:</span> {gameState.currentBoss.currentHp}/{gameState.currentBoss.maxHp}</p>
                  <p><span className="text-gray-400">Damage:</span> {gameState.totalDamageDealt}</p>
                </div>
              </div>

              <div>
                <h3 className="font-semibold text-gray-300 mb-2">Secret Word</h3>
                <div className="bg-black/40 rounded px-3 py-2 font-mono text-lg">
                  {gameState.secretWord || 'Not set'}
                </div>
              </div>

              <div>
                <h3 className="font-semibold text-gray-300 mb-2">Stats</h3>
                <div className="space-y-1 text-sm">
                  <p><span className="text-gray-400">Players:</span> {gameState.players.size}</p>
                  <p><span className="text-gray-400">Guesses:</span> {gameState.guesses.length}</p>
                  <p><span className="text-gray-400">Correct:</span> {gameState.guesses.filter(g => g.isCorrect).length}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Recent Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
            <h2 className="text-xl font-bold mb-4">💬 Recent Guesses</h2>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {gameState.guesses.slice(-10).reverse().map((guess) => (
                <div key={guess.id} className="bg-gray-700 rounded p-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="font-semibold text-blue-400">{guess.username}</span>
                      <span className="ml-2">"{guess.word}"</span>
                    </div>
                    <div className="text-right text-sm">
                      {guess.isCorrect ? (
                        <span className="text-green-400 font-bold">✓ CORRECT</span>
                      ) : (
                        <span className="text-gray-400">#{guess.rank} ({Math.round(guess.similarity * 100)}%)</span>
                      )}
                      {guess.points > 0 && (
                        <div className="text-yellow-400">+{guess.points} pts</div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
              {gameState.guesses.length === 0 && (
                <p className="text-gray-500 text-center py-4">No guesses yet</p>
              )}
            </div>
          </div>

          <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
            <h2 className="text-xl font-bold mb-4">🏆 Current Leaderboard</h2>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {Array.from(gameState.players.values())
                .sort((a, b) => b.points - a.points)
                .slice(0, 10)
                .map((player, index) => (
                  <div key={player.id} className="bg-gray-700 rounded p-3 flex justify-between items-center">
                    <div className="flex items-center">
                      <span className="w-6 h-6 bg-purple-600 rounded-full flex items-center justify-center text-sm font-bold mr-3">
                        {index + 1}
                      </span>
                      <span className="font-semibold">{player.username}</span>
                    </div>
                    <div className="text-right text-sm">
                      <div className="text-yellow-400 font-bold">{player.points} pts</div>
                      <div className="text-gray-400">{player.correctGuesses} correct</div>
                    </div>
                  </div>
                ))}
              {gameState.players.size === 0 && (
                <p className="text-gray-500 text-center py-4">No players yet</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}