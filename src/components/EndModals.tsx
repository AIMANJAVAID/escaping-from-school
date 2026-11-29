import React, { useState } from 'react';
import {
  Award,
  CheckCircle2,
  Clock,
  LogOut,
  Play,
  RotateCcw,
  Settings as SettingsIcon,
  Shield,
  Skull,
  Trophy,
  X,
} from 'lucide-react';
import { MISSIONS } from '../game/levelData';
import {
  ACHIEVEMENTS,
  getDifficultyMultiplier,
  loadLeaderboard,
  loadUnlockedAchievements,
  saveLeaderboardEntry,
} from '../game/storage';
import type { GameSettings, HudSnapshot, LeaderboardEntry } from '../game/types';

export const InstructionsModal: React.FC<{ onClose: () => void }> = ({
  onClose,
}) => (
  <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/85 p-4">
    <div className="w-full max-w-2xl bg-[#0b0e14] border border-zinc-700 rounded-lg p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
      <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
        <h2 className="font-display text-xl font-bold text-zinc-100">
          Survival Guide — Blackwood High
        </h2>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded hover:bg-zinc-800 text-zinc-400 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="grid md:grid-cols-2 gap-4 text-xs text-zinc-300 leading-relaxed">
        <div className="bg-zinc-900/70 border border-zinc-800 rounded p-4 space-y-2">
          <div className="text-amber-400 font-semibold uppercase tracking-wider">
            Controls
          </div>
          <ul className="space-y-1 font-mono-num">
            <li><strong className="text-white">W A S D</strong> — Walk</li>
            <li><strong className="text-white">Mouse / Arrows</strong> — Look around</li>
            <li><strong className="text-white">Left Click / V</strong> — Swing / Fire Weapon</li>
            <li><strong className="text-white">1 - 4 / Scroll</strong> — Switch Weapons</li>
            <li><strong className="text-white">Shift / C</strong> — Sprint / Crouch</li>
            <li><strong className="text-white">Space</strong> — Jump</li>
            <li><strong className="text-white">F / E</strong> — Flashlight / Interact or Hide</li>
            <li><strong className="text-white">Esc / M</strong> — Pause / Mute Audio</li>
          </ul>
        </div>

        <div className="bg-zinc-900/70 border border-zinc-800 rounded p-4 space-y-2">
          <div className="text-red-400 font-semibold uppercase tracking-wider">
            Hunting Roles &amp; Threats
          </div>
          <ul className="space-y-1.5">
            <li><strong className="text-lime-400">Zombie Students &amp; Skeletons:</strong> Hunt with the <strong>Fire Axe [1]</strong>, <strong>9mm Pistol [2]</strong> (South Foyer Desk), or <strong>Shotgun [3]</strong> (Supply Storage).</li>
            <li><strong className="text-cyan-300">Ghost Teacher:</strong> Immune to bullets &amp; melee! Hunt &amp; banish her ONLY with the <strong>Hellfire Incinerator [4]</strong> (Special Fire Gun in the Library).</li>
            <li><strong className="text-red-400">Shadow Stalker:</strong> Hunts the Basement. Heavy Shotgun blasts stagger it; Hellfire rounds burn it fast.</li>
          </ul>
        </div>
      </div>

      <div className="bg-zinc-900/70 border border-zinc-800 rounded p-4 text-xs text-zinc-300 space-y-1.5">
        <div className="text-emerald-400 font-semibold uppercase tracking-wider">
          Escape Sequence
        </div>
        <p>
          1. Pick up the <strong>Classroom 101 Key</strong> in the Main Corridor →
          2. Unlock Classroom 101 for the <strong>Library Key</strong> →
          3. Search the Library for <strong>Code Alpha</strong> &amp; <strong>Basement Key</strong> →
          4. Descend to the Basement &amp; restore the <strong>Circuit Breaker</strong> →
          5. Enter the powered Science Lab for <strong>Code Beta</strong> &amp; <strong>Principal’s Key</strong> →
          6. Unlock the Principal’s Office for <strong>Code Gamma</strong> &amp; <strong>Master Exit Keycard</strong> →
          7. Enter all 3 codes at the South Foyer Exit Gate before sunrise!
        </p>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={onClose}
          className="px-5 py-2 rounded bg-red-700 hover:bg-red-600 text-white text-xs font-semibold uppercase tracking-wider cursor-pointer"
        >
          Understood
        </button>
      </div>
    </div>
  </div>
);

export const SettingsModal: React.FC<{
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  onClose: () => void;
}> = ({ settings, onChange, onClose }) => (
  <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/85 p-4">
    <div className="w-full max-w-md bg-[#0b0e14] border border-zinc-700 rounded-lg p-6 shadow-2xl space-y-5">
      <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
        <div className="flex items-center gap-2">
          <SettingsIcon className="w-4 h-4 text-amber-400" />
          <h2 className="font-display text-lg font-bold text-zinc-100">
            Audio &amp; Control Settings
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

      <div className="space-y-4 text-xs text-zinc-300">
        <div>
          <div className="flex justify-between mb-1">
            <span>Master Audio Volume</span>
            <span className="font-mono-num text-amber-400">
              {Math.round(settings.masterVolume * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={settings.masterVolume}
            onChange={(e) =>
              onChange({ ...settings, masterVolume: Number(e.target.value) })
            }
            className="w-full accent-red-600"
          />
        </div>

        <div>
          <div className="flex justify-between mb-1">
            <span>Mouse Look Sensitivity</span>
            <span className="font-mono-num text-amber-400">
              {settings.mouseSensitivity.toFixed(1)}×
            </span>
          </div>
          <input
            type="range"
            min={0.4}
            max={2.2}
            step={0.1}
            value={settings.mouseSensitivity}
            onChange={(e) =>
              onChange({ ...settings, mouseSensitivity: Number(e.target.value) })
            }
            className="w-full accent-red-600"
          />
        </div>

        <div>
          <div className="flex justify-between mb-1">
            <span>Camera Field of View (FOV)</span>
            <span className="font-mono-num text-amber-400">{settings.fov}°</span>
          </div>
          <input
            type="range"
            min={60}
            max={95}
            step={2}
            value={settings.fov}
            onChange={(e) =>
              onChange({ ...settings, fov: Number(e.target.value) })
            }
            className="w-full accent-red-600"
          />
        </div>

        <label className="flex items-center justify-between pt-1 cursor-pointer">
          <span>Mute All Sound Effects</span>
          <input
            type="checkbox"
            checked={settings.muted}
            onChange={(e) => onChange({ ...settings, muted: e.target.checked })}
            className="w-4 h-4 accent-red-600"
          />
        </label>

        <label className="flex items-center justify-between cursor-pointer">
          <span>Show Objective Direction Compass</span>
          <input
            type="checkbox"
            checked={settings.showCompass}
            onChange={(e) =>
              onChange({ ...settings, showCompass: e.target.checked })
            }
            className="w-4 h-4 accent-red-600"
          />
        </label>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={onClose}
          className="px-5 py-2 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-100 text-xs font-semibold uppercase tracking-wider cursor-pointer"
        >
          Done
        </button>
      </div>
    </div>
  </div>
);

export const LeaderboardModal: React.FC<{ onClose: () => void }> = ({
  onClose,
}) => {
  const entries = loadLeaderboard();
  const unlocked = loadUnlockedAchievements();

  const fmt = (sec: number) =>
    `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/85 p-4">
      <div className="w-full max-w-3xl bg-[#0b0e14] border border-zinc-700 rounded-lg p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-400" />
            <h2 className="font-display text-xl font-bold text-zinc-100">
              Local Escape Leaderboard &amp; Badges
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

        {/* Local Leaderboard */}
        <div className="space-y-2">
          <div className="text-xs uppercase tracking-wider text-zinc-400 font-semibold">
            Recorded Escapes (Saved Locally)
          </div>
          {entries.length === 0 ? (
            <div className="bg-zinc-900/70 border border-zinc-800 rounded p-4 text-xs text-zinc-400 text-center">
              No completed escapes recorded yet. Survive the night and save your
              first run!
            </div>
          ) : (
            <div className="border border-zinc-800 rounded overflow-hidden">
              <table className="w-full text-xs text-left">
                <thead className="bg-zinc-900 text-zinc-400 uppercase font-mono-num">
                  <tr>
                    <th className="py-2 px-3">#</th>
                    <th className="py-2 px-3">Survivor</th>
                    <th className="py-2 px-3">Mode</th>
                    <th className="py-2 px-3">Time</th>
                    <th className="py-2 px-3">Relics</th>
                    <th className="py-2 px-3 text-right">Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800 font-mono-num">
                  {entries.map((row, idx) => (
                    <tr key={row.id} className="bg-[#0e121a]">
                      <td className="py-2 px-3 text-amber-400 font-bold">
                        {idx + 1}
                      </td>
                      <td className="py-2 px-3 font-sans text-zinc-100 font-medium">
                        {row.playerName}
                      </td>
                      <td className="py-2 px-3 uppercase text-zinc-300">
                        {row.difficulty}
                      </td>
                      <td className="py-2 px-3 text-emerald-400">
                        {fmt(row.escapeSeconds)}
                      </td>
                      <td className="py-2 px-3 text-zinc-300">
                        {row.relicsFound}/5
                      </td>
                      <td className="py-2 px-3 text-right text-amber-300 font-bold">
                        {row.score.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Achievements */}
        <div className="space-y-2">
          <div className="text-xs uppercase tracking-wider text-zinc-400 font-semibold">
            Achievement Badges ({unlocked.length}/{ACHIEVEMENTS.length})
          </div>
          <div className="grid sm:grid-cols-2 gap-2.5">
            {ACHIEVEMENTS.map((a) => {
              const has = unlocked.includes(a.id);
              return (
                <div
                  key={a.id}
                  className={`p-3 rounded border flex items-start gap-3 ${
                    has
                      ? 'bg-amber-950/35 border-amber-600/60 text-zinc-100'
                      : 'bg-zinc-900/50 border-zinc-800 text-zinc-500'
                  }`}
                >
                  <Award
                    className={`w-5 h-5 shrink-0 mt-0.5 ${
                      has ? 'text-amber-400' : 'text-zinc-600'
                    }`}
                  />
                  <div>
                    <div className="text-xs font-bold">{a.title}</div>
                    <div className="text-[11px] leading-snug opacity-85">
                      {a.description}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export const PauseModal: React.FC<{
  hud: HudSnapshot;
  onResume: () => void;
  onOpenSettings: () => void;
  onRestart: () => void;
  onExitTitle: () => void;
}> = ({ hud, onResume, onOpenSettings, onRestart, onExitTitle }) => (
  <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/80 p-4">
    <div className="w-full max-w-2xl bg-[#0b0e14] border border-zinc-700 rounded-lg p-6 shadow-2xl grid md:grid-cols-2 gap-6">
      <div className="space-y-4">
        <div>
          <div className="text-xs uppercase tracking-widest text-red-400">
            Simulation Paused
          </div>
          <h2 className="font-display text-2xl font-bold text-zinc-100 mt-1">
            Midnight Halls
          </h2>
          <p className="text-xs text-zinc-400 font-mono-num mt-0.5">
            Checkpoint: {hud.checkpointName} · Score: {hud.score} · Hunted:{' '}
            {hud.enemiesHunted}
          </p>
        </div>

        <div className="space-y-2.5 pt-2">
          <button
            type="button"
            onClick={onResume}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded bg-red-700 hover:bg-red-600 text-white text-xs font-semibold uppercase tracking-wider cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" /> Resume Game
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-xs font-semibold uppercase tracking-wider cursor-pointer"
          >
            <SettingsIcon className="w-4 h-4" /> Settings
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-xs font-semibold uppercase tracking-wider cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" /> Restart Run
          </button>
          <button
            type="button"
            onClick={onExitTitle}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded bg-zinc-950 hover:bg-zinc-900 border border-zinc-800 text-zinc-400 text-xs font-semibold uppercase tracking-wider cursor-pointer"
          >
            <LogOut className="w-4 h-4" /> Return to Title
          </button>
        </div>
      </div>

      {/* Mission Checklist & Inventory */}
      <div className="bg-zinc-900/60 border border-zinc-800 rounded p-4 space-y-3 max-h-80 overflow-y-auto">
        <div className="text-xs uppercase tracking-wider text-amber-400 font-semibold">
          Escape Objectives ({hud.missionsCompleted.length}/8)
        </div>
        <ul className="space-y-1.5 text-xs">
          {MISSIONS.map((m) => {
            const done = hud.missionsCompleted.includes(m.id);
            return (
              <li
                key={m.id}
                className={`flex items-start gap-2 ${
                  done ? 'text-emerald-400 line-through opacity-75' : 'text-zinc-300'
                }`}
              >
                <CheckCircle2
                  className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                    done ? 'text-emerald-400' : 'text-zinc-600'
                  }`}
                />
                <span>
                  {m.order}. {m.title}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  </div>
);

export const CaughtModal: React.FC<{
  hud: HudSnapshot;
  onRespawn: () => void;
  onRestart: () => void;
  onGiveUp: () => void;
}> = ({ hud, onRespawn, onRestart, onGiveUp }) => (
  <div className="fixed inset-0 z-30 flex items-center justify-center bg-red-950/85 p-4">
    <div className="w-full max-w-md bg-[#0b0709] border border-red-800 rounded-lg p-6 shadow-2xl text-center space-y-5">
      <Skull className="w-12 h-12 text-red-500 mx-auto" />
      <div>
        <h2 className="font-display text-2xl font-bold text-red-400">
          YOU WERE CAUGHT
        </h2>
        <p className="text-xs text-zinc-300 mt-2">
          The darkness inside Blackwood High overwhelmed you. Resume from your
          last checkpoint or start over.
        </p>
      </div>

      <div className="bg-black/50 border border-zinc-800 rounded p-3 text-xs font-mono-num text-zinc-300 space-y-1">
        <div>
          Last Checkpoint:{' '}
          <strong className="text-amber-400">{hud.checkpointName}</strong>
        </div>
        <div>Respawn Penalty: -250 pts · Times Caught: {hud.timesCaught}</div>
      </div>

      <div className="space-y-2.5">
        <button
          type="button"
          onClick={onRespawn}
          className="w-full py-3 rounded bg-red-700 hover:bg-red-600 text-white text-xs font-semibold uppercase tracking-wider cursor-pointer"
        >
          Respawn at Checkpoint (-250 pts)
        </button>
        <button
          type="button"
          onClick={onRestart}
          className="w-full py-2.5 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-xs font-semibold uppercase tracking-wider cursor-pointer"
        >
          Restart Full Run
        </button>
        <button
          type="button"
          onClick={onGiveUp}
          className="w-full py-2 rounded text-zinc-400 hover:text-zinc-200 text-xs uppercase tracking-wider cursor-pointer"
        >
          Accept Defeat (Game Over)
        </button>
      </div>
    </div>
  </div>
);

export const GameOverModal: React.FC<{
  hud: HudSnapshot;
  onRestart: () => void;
  onExitTitle: () => void;
}> = ({ hud, onRestart, onExitTitle }) => (
  <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/90 p-4">
    <div className="w-full max-w-md bg-[#0b090c] border border-red-900 rounded-lg p-7 shadow-2xl text-center space-y-5">
      <Skull className="w-12 h-12 text-red-600 mx-auto" />
      <div>
        <h2 className="font-display text-3xl font-bold text-red-500">
          GAME OVER
        </h2>
        <p className="text-xs text-zinc-400 mt-2">
          {hud.timeRemaining <= 0
            ? 'Sunrise broke over Blackwood High before you reached the exit.'
            : 'Blackwood High claimed another soul in the midnight dark.'}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2 text-xs font-mono-num bg-zinc-900/80 border border-zinc-800 rounded p-3">
        <div>
          <div className="text-zinc-500">MISSIONS</div>
          <div className="text-zinc-100 font-bold">
            {hud.missionsCompleted.length}/8
          </div>
        </div>
        <div>
          <div className="text-zinc-500">FINAL SCORE</div>
          <div className="text-amber-400 font-bold">{hud.score}</div>
        </div>
      </div>

      <div className="flex gap-3">
        <button
          type="button"
          onClick={onRestart}
          className="flex-1 py-3 rounded bg-red-700 hover:bg-red-600 text-white text-xs font-semibold uppercase tracking-wider cursor-pointer"
        >
          Try Again
        </button>
        <button
          type="button"
          onClick={onExitTitle}
          className="flex-1 py-3 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-xs font-semibold uppercase tracking-wider cursor-pointer"
        >
          Main Menu
        </button>
      </div>
    </div>
  </div>
);

export const VictoryModal: React.FC<{
  hud: HudSnapshot;
  onPlayAgain: () => void;
  onExitTitle: () => void;
}> = ({ hud, onPlayAgain, onExitTitle }) => {
  const [name, setName] = useState('Survivor');
  const [saved, setSaved] = useState(false);

  const fmt = (sec: number) =>
    `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (saved) return;
    saveLeaderboardEntry({
      playerName: name.trim() || 'Survivor',
      score: hud.score,
      difficulty: hud.difficulty,
      escapeSeconds: hud.elapsedSeconds,
      damageTaken: hud.damageHits,
      relicsFound: hud.relicsCount,
    });
    setSaved(true);
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/88 p-4">
      <div className="w-full max-w-lg bg-[#0b1015] border border-emerald-700/70 rounded-lg p-6 shadow-2xl space-y-5 max-h-[92vh] overflow-y-auto">
        <div className="text-center space-y-2">
          <Trophy className="w-11 h-11 text-amber-400 mx-auto" />
          <div className="text-xs uppercase tracking-[0.25em] text-emerald-400 font-semibold">
            Escaped Before Sunrise
          </div>
          <h2 className="font-display text-3xl font-bold text-zinc-100">
            YOU SURVIVED BLACKWOOD HIGH
          </h2>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center font-mono-num text-xs bg-zinc-900/80 border border-zinc-800 rounded p-3">
          <div>
            <div className="text-zinc-500 flex items-center justify-center gap-1">
              <Clock className="w-3 h-3" /> TIME
            </div>
            <div className="text-emerald-400 font-bold text-sm mt-0.5">
              {fmt(hud.elapsedSeconds)}
            </div>
          </div>
          <div>
            <div className="text-zinc-500 flex items-center justify-center gap-1">
              <Shield className="w-3 h-3" /> HITS
            </div>
            <div className="text-zinc-100 font-bold text-sm mt-0.5">
              {hud.damageHits}
            </div>
          </div>
          <div>
            <div className="text-zinc-500">HUNTED</div>
            <div className="text-red-400 font-bold text-sm mt-0.5">
              {hud.enemiesHunted}
            </div>
          </div>
          <div>
            <div className="text-zinc-500">RELICS</div>
            <div className="text-yellow-400 font-bold text-sm mt-0.5">
              {hud.relicsCount}/5
            </div>
          </div>
          <div>
            <div className="text-zinc-500">MULT</div>
            <div className="text-amber-300 font-bold text-sm mt-0.5">
              {getDifficultyMultiplier(hud.difficulty)}×
            </div>
          </div>
        </div>

        <div className="bg-emerald-950/35 border border-emerald-800/60 rounded p-4 text-center">
          <div className="text-xs uppercase tracking-widest text-emerald-300">
            Final Competitive Score
          </div>
          <div className="font-mono-num text-4xl font-extrabold text-amber-400 mt-1">
            {hud.score.toLocaleString()}
          </div>
          {hud.damageHits === 0 && (
            <div className="text-[11px] text-emerald-300 mt-1">
              Includes +1,000 No-Damage Escape Bonus!
            </div>
          )}
        </div>

        {hud.newlyUnlockedAchievements.length > 0 && (
          <div className="space-y-1.5">
            <div className="text-xs uppercase tracking-wider text-amber-400 font-semibold">
              Badges Unlocked This Run
            </div>
            <div className="flex flex-wrap gap-1.5">
              {hud.newlyUnlockedAchievements.map((id) => {
                const badge = ACHIEVEMENTS.find((a) => a.id === id);
                if (!badge) return null;
                return (
                  <span
                    key={id}
                    className="inline-flex items-center gap-1.5 text-xs bg-amber-950/60 border border-amber-600/60 text-amber-200 px-2.5 py-1 rounded"
                  >
                    <Award className="w-3.5 h-3.5 text-amber-400" />
                    {badge.title}
                  </span>
                );
              })}
            </div>
          </div>
        )}

        <form onSubmit={handleSave} className="flex gap-2">
          <input
            type="text"
            maxLength={18}
            value={name}
            disabled={saved}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter Survivor Name"
            className="flex-1 bg-zinc-900 border border-zinc-700 rounded px-3 py-2 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500"
          />
          <button
            type="submit"
            disabled={saved}
            className={`px-4 py-2 rounded text-xs font-semibold uppercase tracking-wider cursor-pointer ${
              saved
                ? 'bg-emerald-900 text-emerald-300'
                : 'bg-emerald-600 hover:bg-emerald-500 text-white'
            }`}
          >
            {saved ? 'Saved!' : 'Save Record'}
          </button>
        </form>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={onPlayAgain}
            className="flex-1 py-3 rounded bg-red-700 hover:bg-red-600 text-white text-xs font-semibold uppercase tracking-wider cursor-pointer"
          >
            Play Again
          </button>
          <button
            type="button"
            onClick={onExitTitle}
            className="flex-1 py-3 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-xs font-semibold uppercase tracking-wider cursor-pointer"
          >
            Main Menu
          </button>
        </div>
      </div>
    </div>
  );
};
