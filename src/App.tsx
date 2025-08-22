// src/App.tsx
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Link,
  useLocation,
} from "react-router-dom";
import { useGameState } from "./hooks/useGameState";
import { StreamOverlay } from "./components/StreamOverlay";
import { AdminPanel } from "./components/AdminPanel";
import { SimulationPage } from "./components/SimulationPage";
import DevGuessDock from "./components/DevGuessDock";
import type { GameState } from "./types/game";
import { GiftEvent } from "./types/gifts";


function App() {
  const {
    gameState,
    processGuess,
    processVote,
    startBossBattle,
    pauseGame,
    processGift,
    resetGame,
    forceNextPhase,
    setBossHp,
  } = useGameState();

  return (
    <Router>
      <AppRoutes
        gameState={gameState}
        processGuess={processGuess}
        processVote={processVote}
        startBossBattle={startBossBattle}
        pauseGame={pauseGame}
        resetGame={resetGame}
        forceNextPhase={forceNextPhase}
        setBossHp={setBossHp}
        processGift={processGift}
/>
    </Router>
  );
}

type AppRoutesProps = {
  gameState: GameState;
  processGuess: (username: string, guess: string) => void | Promise<void>;
  processVote: (username: string, bossId: string) => void;
  startBossBattle: (bossId?: string) => void;
  pauseGame: () => void;
  resetGame: () => void;
  forceNextPhase: () => void;
  setBossHp: (hp: number) => void;
  processGift: (ev: GiftEvent) => void;   // ✅ add this
};
function AppRoutes({
  gameState,
  processGuess,
  processVote,
  startBossBattle,
  pauseGame,
  resetGame,
  forceNextPhase,
  setBossHp,
  processGift,   // ✅ include it here
}: AppRoutesProps) {
  const location = useLocation();

  const isOverlay = location.pathname === "/";

  return (
    <div className="relative h-screen">
      <Routes>
        {/* PURE Overlay (no nav, no extra UI) */}
        <Route path="/" element={<StreamOverlay gameState={gameState} />} />

        {/* Admin with nav */}
        <Route
          path="/admin"
          element={
            <>
              <Nav />
              <AdminPanel
                gameState={gameState}
                onStartBossBattle={startBossBattle}
                onPauseGame={pauseGame}
                onResetGame={resetGame}
                onForceNextPhase={forceNextPhase}
                onSetBossHp={setBossHp}
                onProcessGuess={processGuess}
                onProcessVote={processVote}
              />
            </>
          }
        />

        {/* Simulation with nav */}
        <Route
          path="/simulation"
          element={
            <>
              <Nav />
              <SimulationPage
                gameState={gameState}
                onProcessGuess={processGuess}
                onProcessVote={processVote}
              />
            </>
          }
        />
      </Routes>

      {/* 🔧 Dev Guess Dock: only on overlay route */}
      {isOverlay && (
  <DevGuessDock
  onGuess={(u, g) => processGuess(u, g)}
  onGift={(ev) => processGift(ev)}   // ❌ processGift not defined in props
/>
)}

      {/* 🔒 Hidden Admin Button: small, subtle dot in bottom-right (overlay only) */}
      {isOverlay && (
        <Link
          to="/admin"
          className="fixed bottom-3 right-3 z-50 w-6 h-6 rounded-full bg-black/60 hover:bg-black/80 border border-white/10 opacity-50 hover:opacity-100 transition"
          title="Admin"
          aria-label="Open admin"
        />
      )}
    </div>
  );
}

function Nav() {
  return (
    <div className="fixed top-4 right-4 z-50">
      <div className="bg-black/80 backdrop-blur-sm rounded-lg p-2 flex space-x-2">
        <Link
          to="/"
          className="px-3 py-2 rounded-lg bg-gray-700 hover:bg-blue-600 text-white"
        >
          Overlay
        </Link>
        <Link
          to="/admin"
          className="px-3 py-2 rounded-lg bg-gray-700 hover:bg-blue-600 text-white"
        >
          Admin
        </Link>
        <Link
          to="/simulation"
          className="px-3 py-2 rounded-lg bg-gray-700 hover:bg-blue-600 text-white"
        >
          Simulation
        </Link>
      </div>
    </div>
  );
}

export default App;
