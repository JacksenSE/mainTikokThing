import { useState } from 'react';
import { GameState } from '../types/game';
import { BOSSES } from '../data/bosses';
import { MINI_EVENTS } from '../data/mini_events';
import { Play, Pause, RotateCcw, SkipBack as Skip, Users, Trophy, Clock, Zap, Volume2, VolumeX, Music, Settings } from 'lucide-react';
import { audioManager } from '../utils/audio';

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
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [musicVolume, setMusicVolume] = useState(0.3);
  const [sfxVolume, setSfxVolume] = useState(0.6);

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

  // 🆕 Force trigger mini event
  const triggerEvent = (eventId: string) => {
    // This would need to be implemented in the game state hook
    console.log('Triggering event:', eventId);
  };

  // 🆕 Spawn test ally
  const spawnTestAlly = () => {
    // This would trigger a gift effect that spawns an ally
    console.log('Spawning test ally');
  };

  // 🆕 Audio controls
  const handleMusicVolumeChange = (volume: number) => {
    setMusicVolume(volume);
    audioManager.setMusicVolume(volume);
  };

  const handleSFXVolumeChange = (volume: number) => {
    setSfxVolume(volume);
    audioManager.setSFXVolume(volume);
  };

  const getPhaseColor = (phase: string) => {
    switch (phase) {
      case 'battle': return 'text-red-500';
      case 'leaderboard': return 'text-yellow-500';
      case 'voting': return 'text-purple-500';
      case 'paused': return 'text-gray-500';
      case 'intermission': return 'text-green-500';
      default: return 'text-gray-500';
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white p-6">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold mb-8 text-center">🎮 Enhanced Game Admin Panel</h1>

        {/* Game Status */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 mb-8">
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
            {gameState.currentBoss?.isEnraged && (
              <p className="text-red-400 text-sm mt-1 animate-pulse">🔥 ENRAGED!</p>
            )}
          </div>

          <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Boss Count</p>
                <p className="text-2xl font-bold text-purple-400">{gameState.bossCount}</p>
              </div>
              <div className="text-sm text-gray-400">
                {gameState.bossCount % 10 === 9 ? 'Next: MEGA BOSS!' : `${10 - (gameState.bossCount % 10)} to mega`}
              </div>
            </div>
          </div>
        </div>

        {/* Enhanced Features Status */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
            <h3 className="text-sm font-semibold text-yellow-300 mb-2">🎪 Active Event</h3>
            {gameState.currentEvent ? (
              <div>
                <p className="text-white font-medium">{gameState.currentEvent.name}</p>
                <p className="text-xs text-gray-400">{gameState.currentEvent.description}</p>
              </div>
            ) : (
              <p className="text-gray-500">No active event</p>
            )}
          </div>

          <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
            <h3 className="text-sm font-semibold text-blue-300 mb-2">⚔️ Active Allies</h3>
            <p className="text-2xl font-bold text-blue-400">{gameState.allies.length}</p>
            {gameState.allies.length > 0 && (
              <div className="text-xs text-gray-400 mt-1">
                {gameState.allies.map(ally => ally.icon).join(' ')}
              </div>
            )}
          </div>

          <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
            <h3 className="text-sm font-semibold text-pink-300 mb-2">💎 Top Gifter</h3>
            {gameState.giftLeaderboard[0] ? (
              <div>
                <p className="text-white font-medium">{gameState.giftLeaderboard[0].username}</p>
                <p className="text-pink-400">💎 {gameState.giftLeaderboard[0].totalDiamonds}</p>
              </div>
            ) : (
              <p className="text-gray-500">No gifts yet</p>
            )}
          </div>

          <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
            <h3 className="text-sm font-semibold text-green-300 mb-2">🎵 Audio Status</h3>
            <div className="flex items-center gap-2">
              <Music className="w-4 h-4 text-green-400" />
              <span className="text-sm text-white">
                {gameState.currentMusic ? 'Playing' : 'Stopped'}
              </span>
            </div>
            <p className="text-xs text-gray-400">Theme: {gameState.backgroundTheme}</p>
          </div>
        </div>

        {/* Main Controls */}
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
                      {boss.isMegaBoss ? ' ⭐ MEGA' : ''}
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
                    onKeyDown={(e) => e.key === 'Enter' && handleTestGuess()}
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

        {/* 🆕 Advanced Controls */}
        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700 mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold">⚡ Advanced Controls</h2>
            <button
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="flex items-center px-3 py-1 bg-gray-700 hover:bg-gray-600 rounded-lg transition-colors text-sm"
            >
              <Settings className="w-4 h-4 mr-2" />
              {showAdvanced ? 'Hide' : 'Show'}
            </button>
          </div>

          {showAdvanced && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Mini Events */}
              <div>
                <h3 className="text-lg font-semibold text-yellow-300 mb-3">🎪 Mini Events</h3>
                <div className="space-y-2">
                  {MINI_EVENTS.map(event => (
                    <button
                      key={event.id}
                      onClick={() => triggerEvent(event.id)}
                      className="w-full px-3 py-2 bg-yellow-600 hover:bg-yellow-700 rounded-lg transition-colors text-sm text-left"
                    >
                      <div className="font-medium">{event.name}</div>
                      <div className="text-xs opacity-75">{event.duration}s duration</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Audio Controls */}
              <div>
                <h3 className="text-lg font-semibold text-green-300 mb-3">🎵 Audio Controls</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Music Volume
                    </label>
                    <div className="flex items-center gap-3">
                      <VolumeX className="w-4 h-4 text-gray-400" />
                      <input
                        type="range"
                        min="0"
                        max="1"
                        step="0.1"
                        value={musicVolume}
                        onChange={(e) => handleMusicVolumeChange(Number(e.target.value))}
                        className="flex-1"
                      />
                      <Volume2 className="w-4 h-4 text-gray-400" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      SFX Volume
                    </label>
                    <div className="flex items-center gap-3">
                      <VolumeX className="w-4 h-4 text-gray-400" />
                      <input
                        type="range"
                        min="0"
                        max="1"
                        step="0.1"
                        value={sfxVolume}
                        onChange={(e) => handleSFXVolumeChange(Number(e.target.value))}
                        className="flex-1"
                      />
                      <Volume2 className="w-4 h-4 text-gray-400" />
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => audioManager.toggleMusic()}
                      className="flex-1 px-3 py-2 bg-green-600 hover:bg-green-700 rounded-lg transition-colors text-sm"
                    >
                      Toggle Music
                    </button>
                    <button
                      onClick={() => audioManager.toggleSFX()}
                      className="flex-1 px-3 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors text-sm"
                    >
                      Toggle SFX
                    </button>
                  </div>
                </div>
              </div>

              {/* Debug Actions */}
              <div>
                <h3 className="text-lg font-semibold text-red-300 mb-3">🔧 Debug Actions</h3>
                <div className="space-y-2">
                  <button
                    onClick={spawnTestAlly}
                    className="w-full px-3 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors text-sm"
                  >
                    Spawn Test Ally
                  </button>
                  <button
                    onClick={() => audioManager.speak('Test announcement!')}
                    className="w-full px-3 py-2 bg-purple-600 hover:bg-purple-700 rounded-lg transition-colors text-sm"
                  >
                    Test Voice Announcer
                  </button>
                  <button
                    onClick={() => {
                      // Trigger gift storm effect
                      console.log('Triggering gift storm');
                    }}
                    className="w-full px-3 py-2 bg-pink-600 hover:bg-pink-700 rounded-lg transition-colors text-sm"
                  >
                    Trigger Gift Storm
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Current Game Info */}
        {gameState.currentBoss && (
          <div className="bg-gray-800 rounded-lg p-6 border border-gray-700 mb-6">
            <h2 className="text-xl font-bold mb-4">📊 Current Battle Info</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div>
                <h3 className="font-semibold text-gray-300 mb-2">Boss Details</h3>
                <div className="space-y-1 text-sm">
                  <p><span className="text-gray-400">Name:</span> {gameState.currentBoss.name}</p>
                  <p><span className="text-gray-400">Theme:</span> {gameState.currentBoss.theme}</p>
                  <p><span className="text-gray-400">HP:</span> {gameState.currentBoss.currentHp}/{gameState.currentBoss.maxHp}</p>
                  <p><span className="text-gray-400">Damage:</span> {gameState.totalDamageDealt}</p>
                  {gameState.currentBoss.isMegaBoss && (
                    <p className="text-purple-400">⭐ MEGA BOSS</p>
                  )}
                  {gameState.currentBoss.isEnraged && (
                    <p className="text-red-400 animate-pulse">🔥 ENRAGED</p>
                  )}
                </div>
              </div>

              <div>
                <h3 className="font-semibold text-gray-300 mb-2">Secret Word</h3>
                <div className="bg-black/40 rounded px-3 py-2 font-mono text-lg">
                  {gameState.secretWord || 'Not set'}
                </div>
                {gameState.currentBoss.criticalWords && (
                  <div className="mt-2">
                    <p className="text-xs text-red-300">Critical Words:</p>
                    <p className="text-xs text-gray-400">
                      {gameState.currentBoss.criticalWords.join(', ')}
                    </p>
                  </div>
                )}
              </div>

              <div>
                <h3 className="font-semibold text-gray-300 mb-2">Stats</h3>
                <div className="space-y-1 text-sm">
                  <p><span className="text-gray-400">Players:</span> {gameState.players.size}</p>
                  <p><span className="text-gray-400">Guesses:</span> {gameState.guesses.length}</p>
                  <p><span className="text-gray-400">Correct:</span> {gameState.guesses.filter(g => g.isCorrect).length}</p>
                  <p><span className="text-gray-400">Critical:</span> {gameState.guesses.filter(g => g.isCritical).length}</p>
                </div>
              </div>

              <div>
                <h3 className="font-semibold text-gray-300 mb-2">Boss Abilities</h3>
                <div className="space-y-1 text-xs">
                  {gameState.currentBoss.abilities.map(ability => (
                    <div key={ability.id} className="bg-gray-700 rounded p-2">
                      <p className="font-medium text-white">{ability.name}</p>
                      <p className="text-gray-400">{ability.description}</p>
                    </div>
                  ))}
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
                      {guess.isCritical && (
                        <span className="ml-2 text-red-400 animate-pulse">💥 CRIT!</span>
                      )}
                      {guess.comboMultiplier && guess.comboMultiplier > 1 && (
                        <span className="ml-2 text-yellow-400">x{guess.comboMultiplier.toFixed(1)}</span>
                      )}
                    </div>
                    <div className="text-right text-sm">
                      {guess.isCorrect ? (
                        <div>
                          <span className="text-green-400 font-bold">✓ CORRECT</span>
                          <div className="text-red-400">{guess.damage} DMG</div>
                          <div className="text-yellow-400">+{guess.points} pts</div>
                        </div>
                      ) : (
                        <span className="text-gray-400">#{guess.rank} ({Math.round(guess.similarity * 100)}%)</span>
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
                      <div>
                        <span 
                          className="font-semibold"
                          style={{ color: getRankColor(player.rank) }}
                        >
                          {player.username}
                        </span>
                        <div className="text-xs text-gray-400">
                          {player.rank} • Streak: {player.currentStreak}
                        </div>
                      </div>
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