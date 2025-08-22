// src/components/DevGuessDock.tsx
import { useState, useRef, useEffect } from "react";
import { Send, ChevronUp, Gift as GiftIcon, Sparkles, X } from "lucide-react";
import type { GiftEvent } from "../types/gifts";

type Props = {
  onGuess: (username: string, guess: string) => void;
  /** Optional: pass your hook's processGift here to test gifting */
  onGift?: (ev: GiftEvent) => void;
};

export default function DevGuessDock({ onGuess, onGift }: Props) {
  const [open, setOpen] = useState(false);

  // Guess controls
  const [username, setUsername] = useState("Tester");
  const [guess, setGuess] = useState("");
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Gift controls
  const [giftName, setGiftName] = useState("Rose");
  const [diamonds, setDiamonds] = useState<number>(1);
  const [burstCount, setBurstCount] = useState<number>(1); // send N gifts quickly to test streaks

  // Auto-focus input when opened
  useEffect(() => {
    if (open && inputRef.current) inputRef.current.focus();
  }, [open]);

  /* ---------------- Guess submit ---------------- */
  const submitGuess = () => {
    const u = username.trim();
    const g = guess.trim();
    if (!u || !g) return;
    onGuess(u, g);
    setGuess("");
  };

  const onGuessKeyDown: React.KeyboardEventHandler<HTMLInputElement> = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      submitGuess();
    }
  };

  /* ---------------- Gift submit ---------------- */
  const sendGiftOnce = () => {
    if (!onGift) return; // optional
    const u = username.trim();
    if (!u) return;

    const now = Date.now();
    const ev: GiftEvent = {
      giftId: `${giftName}-${diamonds}-${now}`, // simple unique id for dev
      giftName: giftName || `Gift ${diamonds}`,
      diamonds: Math.max(1, Number.isFinite(diamonds) ? diamonds : 1),
      username: u,
      timestamp: now,
    };
    onGift(ev);
  };

  const submitGift = async () => {
    // send N gifts to test streak multiplier (within 2 min window in your balance)
    const n = Math.max(1, Math.min(10, Math.floor(burstCount || 1)));
    for (let i = 0; i < n; i++) {
      sendGiftOnce();
      // small spacing to keep UI readable and respect the internal throttling (250ms)
      // you can tweak this delay lower/higher if you want to stress-test
      // Note: not awaiting here would burst instantly; we want a quick stagger.
      // eslint-disable-next-line no-await-in-loop
      await new Promise((r) => setTimeout(r, 280));
    }
  };

  /* ---------------- Presets ---------------- */
  const presets: Array<{ label: string; name: string; diamonds: number }> = [
    { label: "Rose (1)", name: "Rose", diamonds: 1 },
    { label: "Perfume (20)", name: "Perfume", diamonds: 20 },
    { label: "Castle (200)", name: "Castle", diamonds: 200 },
    { label: "Ferrari (1000)", name: "Ferrari", diamonds: 1000 },
    { label: "Lion (2999)", name: "Lion", diamonds: 2999 },
  ];

  return (
    <div className="fixed bottom-4 right-4 z-[60]">
      {/* Collapsed pill */}
      {!open && (
        <button
          onClick={() => setOpen(true)}
          className="group flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/40 text-[12px] text-gray-300 hover:text-white hover:bg-black/70 transition shadow-lg border border-white/10"
          title="Open Dev Dock"
          aria-label="Open Dev Dock"
        >
          <ChevronUp className="w-4 h-4 opacity-70 group-hover:opacity-100" />
          <span className="opacity-60 group-hover:opacity-100">dev tools</span>
        </button>
      )}

      {/* Expanded panel */}
      {open && (
        <div className="w-[min(92vw,360px)] bg-black/80 backdrop-blur-md rounded-xl shadow-2xl border border-white/10 p-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] uppercase tracking-wider text-gray-400">
              Dev Tools
            </span>
            <button
              onClick={() => setOpen(false)}
              className="text-xs px-2 py-1 rounded bg-white/5 hover:bg-white/10 text-gray-300 flex items-center gap-1"
            >
              <X className="w-3 h-3" /> Close
            </button>
          </div>

          {/* Shared username */}
          <div className="mb-3">
            <label className="block text-[11px] font-medium text-gray-400 mb-1">
              Username
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-gray-800/70 border border-white/10 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm text-white"
              placeholder="username"
            />
          </div>

          {/* Guess section */}
          <div className="space-y-2 mb-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-400" />
              <span className="text-[11px] uppercase tracking-wider text-gray-400">
                Guess
              </span>
            </div>
            <div className="flex items-center gap-2">
              <input
                ref={inputRef}
                type="text"
                value={guess}
                onChange={(e) => setGuess(e.target.value)}
                onKeyDown={onGuessKeyDown}
                className="flex-1 px-3 py-2 rounded-lg bg-gray-800/70 border border-white/10 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm text-white"
                placeholder="type a guess and press Enter"
              />
              <button
                onClick={submitGuess}
                disabled={!username.trim() || !guess.trim()}
                className="px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:bg-gray-700 disabled:cursor-not-allowed"
                title="Send guess"
              >
                <Send className="w-4 h-4 text-white" />
              </button>
            </div>
          </div>

          {/* Gift section */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <GiftIcon className="w-4 h-4 text-pink-400" />
              <span className="text-[11px] uppercase tracking-wider text-gray-400">
                Gift (dev)
              </span>
              {!onGift && (
                <span className="ml-auto text-[10px] text-yellow-400">
                  (wire onGift to test)
                </span>
              )}
            </div>

            {/* Presets */}
            <div className="flex flex-wrap gap-2">
              {presets.map((p) => (
                <button
                  key={p.label}
                  onClick={() => {
                    setGiftName(p.name);
                    setDiamonds(p.diamonds);
                  }}
                  className="px-2.5 py-1 rounded-md bg-white/5 hover:bg-white/10 text-[12px] text-gray-300 border border-white/10"
                >
                  {p.label}
                </button>
              ))}
            </div>

            {/* Inputs */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-gray-400 mb-1">
                  Gift name
                </label>
                <input
                  type="text"
                  value={giftName}
                  onChange={(e) => setGiftName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-gray-800/70 border border-white/10 focus:outline-none focus:ring-2 focus:ring-pink-500 text-sm text-white"
                  placeholder="Rose / Lion / Custom"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-gray-400 mb-1">
                  Diamonds
                </label>
                <input
                  type="number"
                  min={1}
                  value={diamonds}
                  onChange={(e) => setDiamonds(parseInt(e.target.value || "1", 10))}
                  className="w-full px-3 py-2 rounded-lg bg-gray-800/70 border border-white/10 focus:outline-none focus:ring-2 focus:ring-pink-500 text-sm text-white"
                  placeholder="1"
                />
              </div>
            </div>

            {/* Burst (streak tester) */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-gray-400 mb-1">
                  Burst count
                </label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={burstCount}
                  onChange={(e) => setBurstCount(parseInt(e.target.value || "1", 10))}
                  className="w-full px-3 py-2 rounded-lg bg-gray-800/70 border border-white/10 focus:outline-none focus:ring-2 focus:ring-pink-500 text-sm text-white"
                  placeholder="1"
                />
              </div>
              <div className="flex items-end">
                <button
                  onClick={submitGift}
                  disabled={!onGift || !username.trim() || diamonds < 1}
                  className="w-full px-3 py-2 rounded-lg bg-pink-600 hover:bg-pink-700 disabled:bg-gray-700 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  title="Send gift"
                >
                  <GiftIcon className="w-4 h-4 text-white" />
                  Send Gift{burstCount > 1 ? ` x${burstCount}` : ""}
                </button>
              </div>
            </div>

            <div className="mt-1 text-[10px] text-gray-400">
              Tips: Use presets for common gifts. Increase <b>Burst count</b> to
              test streak multipliers and throttling.
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
