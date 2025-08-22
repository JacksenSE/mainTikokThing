import React, { useState } from 'react';
import { GameState } from '../types/game';
import {StreamOverlay} from "./StreamOverlay";
import { Send, Users } from 'lucide-react';

interface SimulationPageProps {
  gameState: GameState;
  onProcessGuess: (username: string, guess: string) => void;
  onProcessVote: (username: string, bossId: string) => void;
}

export function SimulationPage({ gameState, onProcessGuess, onProcessVote }: SimulationPageProps) {
  const [chatMessage, setChatMessage] = useState('');
  const [username, setUsername] = useState('TestUser');
  const [chatLog, setChatLog] = useState<Array<{ id: string; username: string; message: string; timestamp: number }>>([]);

  // ✅ Patch in defaults so StreamOverlay always has required fields
  const mockGameState: GameState = {
    ...gameState,
    secretWordMasked: gameState.secretWordMasked ?? "???????",
    secretMeta: gameState.secretMeta ?? "7 letters • Space theme",
    recentGuesses: gameState.recentGuesses ?? [
      { user: "Player1", text: "rocket" },
      { user: "Player2", text: "galaxy" },
    ],
  };

  const handleSendMessage = () => {
    if (!chatMessage.trim() || !username.trim()) return;

    const newMessage = {
      id: Date.now().toString(),
      username,
      message: chatMessage.trim(),
      timestamp: Date.now(),
    };
    setChatLog((prev) => [...prev.slice(-20), newMessage]);

    if (gameState.phase === 'voting' && ['1', '2', '3'].includes(chatMessage.trim())) {
      const bossIndex = parseInt(chatMessage.trim()) - 1;
      if (gameState.bossOptions[bossIndex]) {
        onProcessVote(username, gameState.bossOptions[bossIndex].id);
      }
    } else if (gameState.phase === 'battle') {
      onProcessGuess(username, chatMessage.trim());
    }

    setChatMessage('');
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className="h-screen flex bg-gray-900">
      {/* Stream Overlay - Left Side */}
      <div className="flex-1 relative">
        {/* ✅ Use mockGameState instead of raw gameState */}
        <StreamOverlay gameState={mockGameState} />
      </div>

      {/* Chat Simulation - Right Side */}
      <div className="w-96 bg-gray-800 border-l border-gray-700 flex flex-col">
        <div className="p-4 border-b border-gray-700 bg-gray-750">
          <h2 className="text-xl font-bold text-white mb-4">📱 TikTok Chat Simulation</h2>

          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">
                Username
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-white"
                placeholder="Enter username"
              />
            </div>

            <div className="flex items-center gap-2 text-sm text-gray-400">
              <Users className="w-4 h-4" />
              <span>{gameState.players.size} viewers</span>
            </div>
          </div>
        </div>

        {/* Chat Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          <div className="text-sm text-gray-400 text-center py-2 border-b border-gray-700">
            💡 {gameState.phase === 'battle'
              ? 'Guess words related to the theme!'
              : gameState.phase === 'voting'
              ? 'Vote by typing 1, 2, or 3!'
              : 'Game is paused'}
          </div>

          {chatLog.map((msg) => (
            <div key={msg.id} className="flex items-start space-x-2">
              <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center text-white text-xs font-bold">
                {msg.username.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1">
                <div className="flex items-baseline space-x-2">
                  <span className="font-medium text-white text-sm">{msg.username}</span>
                  <span className="text-xs text-gray-400">
                    {new Date(msg.timestamp).toLocaleTimeString()}
                  </span>
                </div>
                <p className="text-gray-300 text-sm mt-1">{msg.message}</p>
              </div>
            </div>
          ))}

          {/* Recent guesses display */}
          {gameState.guesses.slice(-5).map((guess) => (
            <div key={guess.id} className="bg-gray-700 rounded-lg p-3 border-l-4 border-blue-500">
              <div className="flex items-center justify-between">
                <span className="font-medium text-blue-400">{guess.username}</span>
                <span className="text-xs text-gray-400">guess</span>
              </div>
              <p className="text-white">"{guess.word}"</p>
              <div className="text-xs mt-1">
                {guess.isCorrect ? (
                  <span className="text-green-400 font-bold">✅ CORRECT! +{guess.points} pts</span>
                ) : (
                  <span className="text-gray-400">
                    #{guess.rank} • {Math.round(guess.similarity * 100)}% similar
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Chat Input */}
        <div className="p-4 border-t border-gray-700 bg-gray-750">
          <div className="flex space-x-2">
            <input
              type="text"
              value={chatMessage}
              onChange={(e) => setChatMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              className="flex-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-white"
              placeholder={
                gameState.phase === 'voting'
                  ? 'Type 1, 2, or 3 to vote...'
                  : gameState.phase === 'battle'
                  ? 'Guess a word...'
                  : 'Game is paused'
              }
              disabled={gameState.phase === 'paused' || gameState.phase === 'leaderboard'}
            />
            <button
              onClick={handleSendMessage}
              disabled={!chatMessage.trim() || !username.trim() || gameState.phase === 'paused' || gameState.phase === 'leaderboard'}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed rounded-lg transition-colors flex items-center"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>

          {gameState.phase === 'voting' && gameState.bossOptions.length > 0 && (
            <div className="mt-3 grid grid-cols-3 gap-2">
              {gameState.bossOptions.map((boss, index) => (
                <button
                  key={boss.id}
                  onClick={() => {
                    setChatMessage((index + 1).toString());
                    setTimeout(() => handleSendMessage(), 100);
                  }}
                  className="text-xs p-2 bg-purple-600 hover:bg-purple-700 rounded transition-colors text-center"
                >
                  <div className="text-lg mb-1">{boss.icon}</div>
                  <div className="font-medium">{index + 1}</div>
                  <div className="opacity-75">{boss.name}</div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
