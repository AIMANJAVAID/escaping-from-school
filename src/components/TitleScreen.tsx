import React, { useEffect } from 'react';
import {
  BookOpen,
  Play,
  Settings as SettingsIcon,
  ShieldAlert,
  Skull,
  Trophy,
} from 'lucide-react';
import type { Difficulty } from '../game/types';

interface TitleScreenProps {
  difficulty: Difficulty;
  onSelectDifficulty: (d: Difficulty) => void;
  onStart: () => void;
  onOpenInstructions: () => void;
  onOpenSettings: () => void;
  onOpenLeaderboard: () => void;
  highScore: number;
  bestEscapeSeconds: number | null;
}

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  difficulty,
  onSelectDifficulty,
  onStart,
  onOpenInstructions,
  onOpenSettings,
  onOpenLeaderboard,
  highScore,
  bestEscapeSeconds,
}) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Enter') {
        onStart();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onStart]);

  const diffOptions: Array<{
    id: Difficulty;
    label: string;
    desc: string;
    mult: string;
  }> = [
    {
      id: 'easy',
      label: 'Easy',
      desc: '4 creatures · Abundant battery & forgiving damage',
      mult: '1.0×',
    },
    {
      id: 'normal',
      label: 'Normal',
      desc: '6 creatures · Balanced survival & basement stalker',
      mult: '1.5×',
    },
    {
      id: 'nightmare',
      label: 'Nightmare',
      desc: '8 relentless creatures · Scarce battery & lethal chases',
      mult: '2.25×',
    },
  ];

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-6 md:p-10 bg-gradient-to-r from-[#050609]/92 via-[#07090e]/70 to-transparent">
      {/* Top Bar: Best Record Badge */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3 text-xs tracking-[0.22em] uppercase text-zinc-400">
          <span className="inline-block w-2 h-2 bg-red-600" />
          <span>Blackwood County · Est. 1924</span>
        </div>

        <div className="flex items-center gap-4 text-xs font-mono-num text-zinc-300 bg-[#0b0e14]/90 border border-zinc-800 px-3.5 py-2 rounded">
          <span>
            HIGH SCORE:{' '}
            <strong className="text-amber-400">{highScore.toLocaleString()}</strong>
          </span>
          {bestEscapeSeconds !== null && (
            <span className="border-l border-zinc-700 pl-3">
              BEST ESCAPE:{' '}
              <strong className="text-emerald-400">
                {formatTime(bestEscapeSeconds)}
              </strong>
            </span>
          )}
        </div>
      </div>

      {/* Main Left-Aligned Lockup Over Calm Negative Space */}
      <div className="max-w-xl my-auto space-y-6">
        {/* Bespoke Inline SVG Title Crest */}
        <div className="space-y-3">
          <svg
            viewBox="0 0 460 118"
            className="w-full max-w-[440px] h-auto overflow-visible"
            aria-label="Midnight Halls: Blackwood High"
          >
            <g fill="none" stroke="#991b1b" strokeWidth="1.5" opacity="0.85">
              <path d="M2 14 H140 M180 14 H458" />
              <circle cx="160" cy="14" r="6" stroke="#dc2626" />
              <path d="M160 4 V24 M150 14 H170" stroke="#dc2626" />
            </g>
            <text
              x="2"
              y="62"
              fill="#f4f4f5"
              fontFamily="Cinzel, Georgia, serif"
              fontSize="44"
              fontWeight="800"
              letterSpacing="4"
            >
              MIDNIGHT HALLS
            </text>
            <text
              x="4"
              y="92"
              fill="#dc2626"
              fontFamily="Cinzel, Georgia, serif"
              fontSize="18"
              fontWeight="700"
              letterSpacing="7"
            >
              BLACKWOOD HIGH ESCAPE
            </text>
            <path d="M2 106 H260" stroke="#3f3f46" strokeWidth="1" />
          </svg>
          <p className="text-sm md:text-base text-zinc-300 leading-relaxed max-w-md">
            Trapped inside an abandoned midnight school haunted by what remained
            after the 1998 lockdown. Restore the basement power, recover the
            three security codes, and escape before sunrise.
          </p>
        </div>

        {/* Difficulty Selection */}
        <div className="space-y-2">
          <div className="text-[11px] uppercase tracking-[0.2em] text-zinc-400 font-semibold">
            Select Difficulty
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            {diffOptions.map((opt) => {
              const active = difficulty === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSelectDifficulty(opt.id)}
                  className={`text-left p-3 rounded border transition-colors cursor-pointer ${
                    active
                      ? 'bg-red-950/75 border-red-500 text-zinc-100'
                      : 'bg-[#0b0e14]/85 border-zinc-800 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-display text-sm font-bold tracking-wide">
                      {opt.label}
                    </span>
                    <span className="font-mono-num text-[11px] text-amber-400">
                      {opt.mult}
                    </span>
                  </div>
                  <p className="text-[11px] leading-snug opacity-85">{opt.desc}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Primary & Secondary Actions */}
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={onStart}
            className="flex items-center gap-2.5 px-7 py-3.5 rounded bg-red-700 hover:bg-red-600 text-white font-display font-bold tracking-widest uppercase text-sm transition-colors cursor-pointer shadow-lg shadow-red-950/60"
          >
            <Play className="w-4 h-4 fill-current" />
            Enter the School
          </button>

          <button
            type="button"
            onClick={onOpenInstructions}
            className="flex items-center gap-2 px-4 py-3.5 rounded bg-[#0c1017]/90 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-amber-400" />
            How to Survive
          </button>

          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="flex items-center gap-2 px-4 py-3.5 rounded bg-[#0c1017]/90 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer"
          >
            <Trophy className="w-4 h-4 text-amber-400" />
            Records & Badges
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="flex items-center gap-2 px-4 py-3.5 rounded bg-[#0c1017]/90 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer"
          >
            <SettingsIcon className="w-4 h-4 text-zinc-400" />
            Settings
          </button>
        </div>

        {/* Threat Roster Preview */}
        <div className="flex items-center gap-5 pt-2 text-[11px] text-zinc-400">
          <span className="flex items-center gap-1.5">
            <Skull className="w-3.5 h-3.5 text-lime-500" /> Zombie Students
          </span>
          <span className="flex items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5 text-cyan-400" /> Ghost Teacher
          </span>
          <span className="flex items-center gap-1.5">
            <Skull className="w-3.5 h-3.5 text-amber-500" /> Guard Skeletons
          </span>
          <span className="flex items-center gap-1.5">
            <Skull className="w-3.5 h-3.5 text-red-500" /> Shadow Stalker
          </span>
        </div>
      </div>

      {/* Single Flat Control-Hint Line */}
      <div className="text-xs font-mono-num text-zinc-400 tracking-wide">
        WASD Move · Mouse Look · Click / V Fire Weapon · 1-4 Switch Arsenal ·
        Shift Sprint · C Crouch · F Flashlight · E Interact / Hide · Esc Pause
      </div>
    </div>
  );
};
