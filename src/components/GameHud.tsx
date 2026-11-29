import React from 'react';
import {
  Battery,
  Compass,
  Crosshair,
  EyeOff,
  Flame,
  Flashlight,
  Heart,
  Key,
  Pause,
  ShieldAlert,
  Skull,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import type { HudSnapshot } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  muted: boolean;
  onToggleMute: () => void;
  onPause: () => void;
}

function formatClock(secondsRemaining: number): string {
  // 480s -> 12:00 AM to 06:00 AM countdown display
  const m = Math.floor(secondsRemaining / 60);
  const s = secondsRemaining % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  muted,
  onToggleMute,
  onPause,
}) => {
  const keyItems = hud.inventory.filter(
    (i) => i.category === 'key' || i.category === 'keycard',
  );
  const activeWeapon =
    hud.weapons.find((w) => w.id === hud.activeWeaponId) ?? hud.weapons[0];

  return (
    <div className="fixed inset-0 z-10 pointer-events-none select-none overflow-hidden">
      {/* Subtle Horror Vignette */}
      <div className="absolute inset-0 horror-vignette" />

      {/* Locker Vents Overlay when hiding */}
      {hud.isHiding && (
        <div className="absolute inset-0 locker-slats opacity-85" />
      )}

      {/* Damage Blood Vignette */}
      {hud.damageFlash > 0 && (
        <div
          className="absolute inset-0 damage-vignette"
          style={{ opacity: Math.min(1, hud.damageFlash) }}
        />
      )}

      {/* Sudden Jump-Scare Silhouette Flash */}
      {hud.jumpscareActive && (
        <div className="absolute inset-0 flex items-center justify-center bg-red-950/35">
          <svg
            viewBox="0 0 200 200"
            className="w-72 h-72 opacity-80"
            aria-hidden="true"
          >
            <path
              d="M100 18 C65 18 46 48 48 90 C50 130 70 168 100 176 C130 168 150 130 152 90 C154 48 135 18 100 18 Z"
              fill="#050507"
            />
            <circle cx="76" cy="84" r="9" fill="#ff1e2d" />
            <circle cx="124" cy="84" r="9" fill="#ff1e2d" />
            <path
              d="M72 130 Q100 155 128 130 Q100 138 72 130 Z"
              fill="#220406"
            />
          </svg>
        </div>
      )}

      {/* TOP-LEFT: Mission Progress & Sunrise Clock */}
      <div className="absolute top-4 left-4 max-w-xs space-y-2">
        <div className="bg-[#080a0f]/85 border border-zinc-800/90 rounded px-3.5 py-2.5">
          <div className="flex items-center justify-between gap-4 text-[11px] font-mono-num uppercase tracking-wider text-zinc-400 mb-1">
            <span className="text-amber-400 font-semibold">
              Objective {Math.min(8, hud.missionsCompleted.length + 1)}/8
            </span>
            <span
              className={
                hud.timeRemaining < 90 ? 'text-red-400 font-bold' : 'text-zinc-300'
              }
            >
              SUNRISE {formatClock(hud.timeRemaining)}
            </span>
          </div>
          <div className="text-xs font-semibold text-zinc-100">
            {hud.currentMissionTitle}
          </div>
          <div className="text-[11px] text-zinc-400 leading-snug mt-0.5">
            {hud.currentMissionDesc}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-num">
          <span className="bg-[#080a0f]/85 border border-zinc-800 rounded px-2.5 py-1 text-zinc-300">
            SCORE <strong className="text-amber-400">{hud.score}</strong>
          </span>
          <span className="bg-[#080a0f]/85 border border-zinc-800 rounded px-2.5 py-1 text-zinc-300 flex items-center gap-1">
            <Skull className="w-3 h-3 text-red-400" />
            HUNTED <strong className="text-red-400">{hud.enemiesHunted}</strong>
          </span>
          <span
            className={`border rounded px-2.5 py-1 flex items-center gap-1 ${
              hud.powerRestored
                ? 'bg-emerald-950/75 border-emerald-700 text-emerald-300'
                : 'bg-[#080a0f]/85 border-zinc-800 text-zinc-400'
            }`}
          >
            <Zap className="w-3 h-3" />
            {hud.powerRestored ? 'POWER ON' : 'POWER OFF'}
          </span>
        </div>
      </div>

      {/* TOP-CENTER: Objective Compass & Contextual Prompt */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2">
        {hud.compassAngleDeg !== null && hud.compassDist !== null && (
          <div className="bg-[#080a0f]/85 border border-zinc-800 rounded px-3 py-1 flex items-center gap-2 text-[11px] font-mono-num text-zinc-300">
            <Compass
              className="w-3.5 h-3.5 text-amber-400 transition-transform duration-100"
              style={{ transform: `rotate(${hud.compassAngleDeg}deg)` }}
            />
            <span>OBJ {hud.compassDist}m</span>
          </div>
        )}

        {hud.toastText && (
          <div className="bg-[#0d1118]/92 border border-amber-600/60 text-amber-200 text-xs font-medium px-4 py-1.5 rounded shadow-lg text-center max-w-md">
            {hud.toastText}
          </div>
        )}
      </div>

      {/* TOP-RIGHT: Audio & Pause Controls */}
      <div className="absolute top-4 right-4 flex items-center gap-2 pointer-events-auto">
        <button
          type="button"
          onClick={onToggleMute}
          title={muted ? 'Unmute Audio (M)' : 'Mute Audio (M)'}
          className="p-2 rounded bg-[#080a0f]/85 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 cursor-pointer"
        >
          {muted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4" />}
        </button>
        <button
          type="button"
          onClick={onPause}
          title="Pause Game (Esc)"
          className="flex items-center gap-1.5 px-3 py-2 rounded bg-[#080a0f]/85 hover:bg-zinc-800 border border-zinc-800 text-xs font-mono-num text-zinc-200 cursor-pointer"
        >
          <Pause className="w-3.5 h-3.5" />
          ESC
        </button>
      </div>

      {/* CENTER: Crosshair & Interaction Prompt */}
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        {!hud.isHiding && (
          <div className="relative flex items-center justify-center">
            <div
              className={`w-1.5 h-1.5 rounded-full transition-colors ${
                hud.promptText
                  ? 'bg-amber-400 scale-125'
                  : activeWeapon?.id === 'firegun'
                    ? 'bg-orange-400/90'
                    : 'bg-zinc-300/75'
              }`}
            />
            {hud.hitMarker !== 'none' && (
              <svg
                viewBox="0 0 32 32"
                className="absolute w-7 h-7 pointer-events-none"
                aria-hidden="true"
              >
                <g
                  stroke={
                    hud.hitMarker === 'kill'
                      ? '#ef4444'
                      : hud.hitMarker === 'immune'
                        ? '#22d3ee'
                        : '#fbbf24'
                  }
                  strokeWidth={hud.hitMarker === 'kill' ? '2.5' : '2'}
                  strokeLinecap="round"
                >
                  <line x1="6" y1="6" x2="12" y2="12" />
                  <line x1="26" y1="6" x2="20" y2="12" />
                  <line x1="6" y1="26" x2="12" y2="20" />
                  <line x1="26" y1="26" x2="20" y2="20" />
                </g>
              </svg>
            )}
          </div>
        )}

        {hud.hitMarker === 'immune' && (
          <div className="mt-4 flex items-center gap-1.5 bg-[#06121a]/92 border border-cyan-500/70 text-cyan-300 text-[11px] font-mono-num font-semibold px-3 py-1 rounded">
            <ShieldAlert className="w-3.5 h-3.5 text-cyan-400" />
            GHOST IMMUNE — USE HELLFIRE GUN [4]
          </div>
        )}

        {hud.hitMarker === 'kill' && (
          <div className="mt-4 text-[11px] font-mono-num font-bold tracking-widest uppercase text-red-400 bg-[#140709]/85 border border-red-700/70 px-2.5 py-0.5 rounded">
            THREAT HUNTED
          </div>
        )}

        {hud.promptText && (
          <div className="mt-5 bg-[#080a0f]/90 border border-zinc-700 text-zinc-100 text-xs font-medium px-3.5 py-1.5 rounded">
            {hud.promptText}
          </div>
        )}

        {hud.isHiding && (
          <div className="mt-8 flex items-center gap-2 bg-[#080a0f]/92 border border-cyan-700/70 text-cyan-200 text-xs font-semibold px-4 py-2 rounded">
            <EyeOff className="w-4 h-4" />
            HIDING IN LOCKER — Press [E] to step out
          </div>
        )}

        {!hud.pointerLocked && hud.phase === 'playing' && (
          <div className="mt-16 text-[11px] font-mono-num text-zinc-400 bg-[#080a0f]/80 border border-zinc-800 px-3 py-1 rounded">
            Click viewport to lock mouse aim (or drag / Arrow keys to look)
          </div>
        )}
      </div>

      {/* BOTTOM-LEFT: Health, Stamina & Stealth Status */}
      <div className="absolute bottom-4 left-4 w-60 bg-[#080a0f]/85 border border-zinc-800 rounded p-3 space-y-2">
        <div>
          <div className="flex items-center justify-between text-[11px] font-mono-num mb-1">
            <span className="flex items-center gap-1.5 text-red-400 font-semibold">
              <Heart className="w-3.5 h-3.5" /> HEALTH
            </span>
            <span className="text-zinc-200">{hud.health}%</span>
          </div>
          <div className="h-2 bg-zinc-900 rounded overflow-hidden">
            <div
              className="h-full bg-red-600 transition-all duration-150"
              style={{ width: `${hud.health}%` }}
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between text-[11px] font-mono-num mb-1">
            <span className="text-sky-400 font-semibold">STAMINA</span>
            <span className="text-zinc-300">{hud.stamina}%</span>
          </div>
          <div className="h-1.5 bg-zinc-900 rounded overflow-hidden">
            <div
              className="h-full bg-sky-500 transition-all duration-100"
              style={{ width: `${hud.stamina}%` }}
            />
          </div>
        </div>

        <div className="flex items-center justify-between text-[11px] font-mono-num text-zinc-400 pt-0.5">
          <span>
            STANCE:{' '}
            <strong className="text-zinc-200">
              {hud.isHiding
                ? 'HIDDEN'
                : hud.isCrouching
                  ? 'CROUCH'
                  : hud.isSprinting
                    ? 'SPRINT'
                    : 'WALK'}
            </strong>
          </span>
          <span>
            NOISE{' '}
            <strong
              className={
                hud.noiseLevel > 0.6
                  ? 'text-red-400'
                  : hud.noiseLevel > 0.3
                    ? 'text-amber-400'
                    : 'text-emerald-400'
              }
            >
              {Math.round(hud.noiseLevel * 100)}%
            </strong>
          </span>
        </div>
      </div>

      {/* BOTTOM-RIGHT: Flashlight Battery & Compact Inventory */}
      <div className="absolute bottom-4 right-4 w-72 bg-[#080a0f]/85 border border-zinc-800 rounded p-3 space-y-2">
        <div>
          <div className="flex items-center justify-between text-[11px] font-mono-num mb-1">
            <span className="flex items-center gap-1.5 text-amber-400 font-semibold">
              <Flashlight className="w-3.5 h-3.5" />
              FLASHLIGHT [F] · {hud.flashlightOn ? 'ON' : 'OFF'}
            </span>
            <span className="flex items-center gap-1 text-zinc-200">
              <Battery className="w-3.5 h-3.5 text-amber-400" />
              {hud.battery}%
            </span>
          </div>
          <div className="h-1.5 bg-zinc-900 rounded overflow-hidden">
            <div
              className={`h-full transition-all duration-150 ${
                hud.battery < 20 ? 'bg-red-500' : 'bg-amber-400'
              }`}
              style={{ width: `${hud.battery}%` }}
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-1.5 text-[10px] font-mono-num text-center">
          <div className="bg-zinc-900/90 border border-zinc-800 rounded py-1 text-zinc-300">
            CODES <strong className="text-emerald-400">{hud.securityCodes.length}/3</strong>
          </div>
          <div className="bg-zinc-900/90 border border-zinc-800 rounded py-1 text-zinc-300">
            CLUES <strong className="text-amber-300">{hud.cluesCount}/3</strong>
          </div>
          <div className="bg-zinc-900/90 border border-zinc-800 rounded py-1 text-zinc-300">
            RELICS <strong className="text-yellow-400">{hud.relicsCount}/5</strong>
          </div>
        </div>

        {keyItems.length > 0 && (
          <div className="flex flex-wrap gap-1 pt-0.5">
            {keyItems.map((k) => (
              <span
                key={k.id}
                className="inline-flex items-center gap-1 text-[10px] bg-zinc-900 border border-zinc-700 text-amber-200 px-1.5 py-0.5 rounded"
              >
                <Key className="w-2.5 h-2.5 text-amber-400" />
                {k.name.replace(' Key', '').replace(' Master', '')}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* BOTTOM-CENTER: Weapon Arsenal & Hunt Roles */}
      {!hud.isHiding && hud.weapons.length > 0 && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5">
          {activeWeapon && (
            <div className="bg-[#080a0f]/88 border border-zinc-800 rounded px-3 py-1 flex items-center gap-2 text-[10px] font-mono-num text-zinc-300">
              {activeWeapon.id === 'firegun' ? (
                <Flame className="w-3 h-3 text-orange-400" />
              ) : (
                <Crosshair className="w-3 h-3 text-amber-400" />
              )}
              <span className="text-zinc-100 font-semibold">
                {activeWeapon.name}
              </span>
              <span className="text-zinc-500">·</span>
              <span
                className={
                  activeWeapon.id === 'firegun'
                    ? 'text-orange-300'
                    : 'text-amber-300/90'
                }
              >
                {activeWeapon.huntRole}
              </span>
              <span className="text-zinc-500 hidden sm:inline">
                · [Click / V] Fire
              </span>
            </div>
          )}

          <div className="flex items-center gap-1.5 bg-[#080a0f]/88 border border-zinc-800 rounded p-1.5">
            {hud.weapons.map((w) => {
              const isActive = w.id === hud.activeWeaponId;
              const isFire = w.id === 'firegun';
              return (
                <div
                  key={w.id}
                  className={`min-w-[82px] px-2.5 py-1.5 rounded border text-left transition-colors ${
                    !w.unlocked
                      ? 'bg-zinc-950/60 border-zinc-900 text-zinc-600'
                      : isActive
                        ? isFire
                          ? 'bg-orange-950/75 border-orange-500 text-orange-100'
                          : 'bg-red-950/70 border-red-500 text-zinc-100'
                        : 'bg-zinc-900/85 border-zinc-800 text-zinc-400'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] font-mono-num">
                    <span
                      className={
                        isActive
                          ? isFire
                            ? 'text-orange-300 font-bold'
                            : 'text-amber-400 font-bold'
                          : 'text-zinc-500'
                      }
                    >
                      [{w.slot}]
                    </span>
                    <span className="font-bold">
                      {!w.unlocked
                        ? 'LOCKED'
                        : w.ammo < 0
                          ? '∞'
                          : `${w.ammo}/${w.maxAmmo}`}
                    </span>
                  </div>
                  <div className="text-[11px] font-semibold truncate mt-0.5">
                    {w.name}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
