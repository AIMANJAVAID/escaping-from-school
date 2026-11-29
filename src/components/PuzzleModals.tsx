import React, { useState } from 'react';
import { CheckCircle2, FileText, KeyRound, X, Zap } from 'lucide-react';
import { audioEngine } from '../game/audio';
import type { ActivePuzzle } from '../game/types';

interface PuzzleModalsProps {
  puzzle: ActivePuzzle;
  securityCodes: string[];
  onClose: () => void;
  onCompleteBreaker: () => void;
  onCompleteExit: () => void;
}

const TARGET_SEQUENCE = [3, 1, 4, 2];

export const PuzzleModals: React.FC<PuzzleModalsProps> = ({
  puzzle,
  securityCodes,
  onClose,
  onCompleteBreaker,
  onCompleteExit,
}) => {
  const [activated, setActivated] = useState<number[]>([]);
  const [breakerError, setBreakerError] = useState(false);

  const [typedCode, setTypedCode] = useState('');
  const [unlockedStages, setUnlockedStages] = useState<number>(0);
  const [keypadError, setKeypadError] = useState(false);

  if (!puzzle) return null;

  if (puzzle.type === 'lore_note') {
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/80 p-4">
        <div className="w-full max-w-lg bg-[#14110e] border border-amber-900/60 rounded-lg p-6 shadow-2xl space-y-4">
          <div className="flex items-start justify-between border-b border-amber-900/40 pb-3">
            <div>
              <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-amber-500">
                <FileText className="w-4 h-4" />
                <span>Recovered Archive Document</span>
              </div>
              <h2 className="font-display text-xl font-bold text-amber-100 mt-1">
                {puzzle.title}
              </h2>
              <p className="text-xs text-zinc-400 font-mono-num">
                {puzzle.subtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded hover:bg-zinc-800 text-zinc-400 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-sm text-amber-50/90 leading-relaxed font-serif italic bg-black/30 p-4 rounded border border-amber-950/60">
            “{puzzle.body}”
          </p>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 rounded bg-amber-700 hover:bg-amber-600 text-white text-xs font-semibold uppercase tracking-wider cursor-pointer"
            >
              Pocket Document & Continue
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (puzzle.type === 'breaker') {
    const handleFlip = (num: number) => {
      if (activated.includes(num)) return;
      const expected = TARGET_SEQUENCE[activated.length];
      if (num === expected) {
        const next = [...activated, num];
        setActivated(next);
        setBreakerError(false);
        audioEngine.playPickup(false);
        if (next.length === TARGET_SEQUENCE.length) {
          setTimeout(() => onCompleteBreaker(), 350);
        }
      } else {
        audioEngine.playDoorOpen(true);
        setBreakerError(true);
        setActivated([]);
      }
    };

    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/80 p-4">
        <div className="w-full max-w-md bg-[#0b0e14] border border-zinc-700 rounded-lg p-6 shadow-2xl space-y-5">
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-amber-400">
                <Zap className="w-4 h-4" />
                <span>Basement Power Junction</span>
              </div>
              <h2 className="font-display text-xl font-bold text-zinc-100 mt-1">
                Main Circuit Breaker
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded hover:bg-zinc-800 text-zinc-400 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="bg-zinc-900 border border-zinc-800 rounded p-3 text-xs text-zinc-300 space-y-1">
            <div className="text-zinc-400 uppercase tracking-wider text-[10px]">
              Scratched Maintenance Tag
            </div>
            <div className="font-mono-num text-amber-300 font-bold text-sm">
              ACTIVATE BREAKERS IN ORDER: 3 → 1 → 4 → 2
            </div>
          </div>

          {breakerError && (
            <div className="text-xs text-red-400 bg-red-950/50 border border-red-800 rounded px-3 py-2">
              Short circuit! Sequence reset — follow 3 → 1 → 4 → 2.
            </div>
          )}

          <div className="grid grid-cols-4 gap-3">
            {[1, 2, 3, 4].map((num) => {
              const isOn = activated.includes(num);
              return (
                <button
                  key={num}
                  type="button"
                  onClick={() => handleFlip(num)}
                  className={`flex flex-col items-center justify-between h-28 p-3 rounded border transition-colors cursor-pointer ${
                    isOn
                      ? 'bg-emerald-950/70 border-emerald-500 text-emerald-300'
                      : 'bg-zinc-900 hover:bg-zinc-800 border-zinc-700 text-zinc-200'
                  }`}
                >
                  <span
                    className={`w-3 h-3 rounded-full ${
                      isOn ? 'bg-emerald-400' : 'bg-red-600'
                    }`}
                  />
                  <span className="font-mono-num text-lg font-bold">#{num}</span>
                  <span className="text-[10px] uppercase tracking-wider">
                    {isOn ? 'ON' : 'OFF'}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex justify-between items-center text-xs text-zinc-400">
            <span>Progress: {activated.length}/4 Breakers Engaged</span>
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 cursor-pointer"
            >
              Back Away
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Main Exit Security Keypad
  const requiredCodes = ['739', '516', '842'];
  const currentTarget = requiredCodes[unlockedStages] || '';

  const handleDigit = (d: string) => {
    if (typedCode.length >= 3) return;
    audioEngine.playFlashlightClick();
    setKeypadError(false);
    const next = typedCode + d;
    setTypedCode(next);
    if (next.length === 3) {
      if (next === currentTarget) {
        audioEngine.playPickup(true);
        const nextStage = unlockedStages + 1;
        setUnlockedStages(nextStage);
        setTypedCode('');
        if (nextStage >= 3) {
          setTimeout(() => onCompleteExit(), 400);
        }
      } else {
        audioEngine.playDoorOpen(true);
        setKeypadError(true);
        setTimeout(() => setTypedCode(''), 400);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/80 p-4">
      <div className="w-full max-w-md bg-[#0b0e14] border border-zinc-700 rounded-lg p-6 shadow-2xl space-y-4">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-emerald-400">
              <KeyRound className="w-4 h-4" />
              <span>Main Exit Security Override</span>
            </div>
            <h2 className="font-display text-xl font-bold text-zinc-100 mt-1">
              Enter All 3 Security Codes
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded hover:bg-zinc-800 text-zinc-400 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center font-mono-num text-xs">
          {['ALPHA', 'BETA', 'GAMMA'].map((label, idx) => {
            const done = unlockedStages > idx;
            const code = requiredCodes[idx];
            const hasChip = securityCodes.includes(code);
            return (
              <div
                key={label}
                className={`p-2 rounded border ${
                  done
                    ? 'bg-emerald-950/70 border-emerald-500 text-emerald-300'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-300'
                }`}
              >
                <div className="text-[10px] text-zinc-400">{label}</div>
                <div className="font-bold text-sm mt-0.5 flex items-center justify-center gap-1">
                  {done && <CheckCircle2 className="w-3.5 h-3.5" />}
                  {hasChip ? code : '???'}
                </div>
              </div>
            );
          })}
        </div>

        <div className="bg-black border border-zinc-700 rounded p-3 text-center">
          <div className="text-[10px] uppercase tracking-widest text-zinc-500 mb-1">
            Entering Stage {Math.min(3, unlockedStages + 1)} of 3
          </div>
          <div
            className={`font-mono-num text-2xl font-bold tracking-[0.45em] ${
              keypadError ? 'text-red-500' : 'text-emerald-400'
            }`}
          >
            {typedCode.padEnd(3, '_')}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'CLR', '0', 'ESC'].map(
            (btn) => (
              <button
                key={btn}
                type="button"
                onClick={() => {
                  if (btn === 'CLR') setTypedCode('');
                  else if (btn === 'ESC') onClose();
                  else handleDigit(btn);
                }}
                className="py-3 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 font-mono-num text-sm font-bold text-zinc-100 cursor-pointer"
              >
                {btn}
              </button>
            ),
          )}
        </div>
      </div>
    </div>
  );
};
