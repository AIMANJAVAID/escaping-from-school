import { useCallback, useEffect, useRef, useState } from 'react';
import { Analytics } from '@vercel/analytics/react';
import {
  CaughtModal,
  GameOverModal,
  InstructionsModal,
  LeaderboardModal,
  PauseModal,
  SettingsModal,
  VictoryModal,
} from './components/EndModals';
import { GameHud } from './components/GameHud';
import { PuzzleModals } from './components/PuzzleModals';
import { TitleScreen } from './components/TitleScreen';
import { HorrorGameEngine } from './game/GameEngine';
import {
  loadSettings,
  loadStats,
  recordEscapeStats,
  saveSettings,
  type PersistentStats,
} from './game/storage';
import type { Difficulty, GameSettings, HudSnapshot } from './game/types';

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<HorrorGameEngine | null>(null);

  const [difficulty, setDifficulty] = useState<Difficulty>('normal');
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [stats, setStats] = useState<PersistentStats>(() => loadStats());
  const [hud, setHud] = useState<HudSnapshot | null>(null);

  const [showInstructions, setShowInstructions] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const engine = new HorrorGameEngine(
      el,
      loadSettings(),
      (snapshot) => {
        setHud(snapshot);
      },
      (victorySnap) => {
        const updated = recordEscapeStats(
          victorySnap.score,
          victorySnap.elapsedSeconds,
        );
        setStats(updated);
      },
    );
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const handleUpdateSettings = useCallback((next: GameSettings) => {
    setSettings(next);
    saveSettings(next);
    engineRef.current?.updateSettings(next);
  }, []);

  const handleToggleMute = useCallback(() => {
    setSettings((prev) => {
      const next = { ...prev, muted: !prev.muted };
      saveSettings(next);
      engineRef.current?.updateSettings(next);
      return next;
    });
  }, []);

  const handleStartGame = useCallback(() => {
    setShowInstructions(false);
    setShowSettings(false);
    setShowLeaderboard(false);
    engineRef.current?.startNewGame(difficulty);
  }, [difficulty]);

  const phase = hud?.phase ?? 'title';

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#050608]">
      {/* Isolated WebGL Canvas Container */}
      <div ref={mountRef} className="fixed inset-0 z-0" />

      {/* Title Screen */}
      {phase === 'title' && (
        <TitleScreen
          difficulty={difficulty}
          onSelectDifficulty={setDifficulty}
          onStart={handleStartGame}
          onOpenInstructions={() => setShowInstructions(true)}
          onOpenSettings={() => setShowSettings(true)}
          onOpenLeaderboard={() => setShowLeaderboard(true)}
          highScore={stats.highScore}
          bestEscapeSeconds={stats.bestEscapeSeconds}
        />
      )}

      {/* Active Gameplay HUD */}
      {hud &&
        (phase === 'playing' || phase === 'paused' || phase === 'puzzle') && (
          <GameHud
            hud={hud}
            muted={settings.muted}
            onToggleMute={handleToggleMute}
            onPause={() => engineRef.current?.pauseGame()}
          />
        )}

      {/* Interactive Puzzles & Lore Notes */}
      {hud && phase === 'puzzle' && (
        <PuzzleModals
          puzzle={hud.activePuzzle}
          securityCodes={hud.securityCodes}
          onClose={() => engineRef.current?.closePuzzle()}
          onCompleteBreaker={() => engineRef.current?.completeBreakerPuzzle()}
          onCompleteExit={() => engineRef.current?.completeExitKeypad()}
        />
      )}

      {/* Pause Modal */}
      {hud && phase === 'paused' && !showSettings && (
        <PauseModal
          hud={hud}
          onResume={() => engineRef.current?.resumeGame()}
          onOpenSettings={() => setShowSettings(true)}
          onRestart={() => engineRef.current?.startNewGame(difficulty)}
          onExitTitle={() => engineRef.current?.returnToTitle()}
        />
      )}

      {/* Caught / Checkpoint Respawn Modal */}
      {hud && phase === 'caught' && (
        <CaughtModal
          hud={hud}
          onRespawn={() => engineRef.current?.respawnAtCheckpoint()}
          onRestart={() => engineRef.current?.startNewGame(difficulty)}
          onGiveUp={() => engineRef.current?.triggerGameOver()}
        />
      )}

      {/* Game Over Modal */}
      {hud && phase === 'gameover' && (
        <GameOverModal
          hud={hud}
          onRestart={() => engineRef.current?.startNewGame(difficulty)}
          onExitTitle={() => engineRef.current?.returnToTitle()}
        />
      )}

      {/* Victory & Escape Summary */}
      {hud && phase === 'victory' && (
        <VictoryModal
          hud={hud}
          onPlayAgain={() => engineRef.current?.startNewGame(difficulty)}
          onExitTitle={() => engineRef.current?.returnToTitle()}
        />
      )}

      {/* Shared Utility Modals */}
      {showInstructions && (
        <InstructionsModal onClose={() => setShowInstructions(false)} />
      )}
      {showSettings && (
        <SettingsModal
          settings={settings}
          onChange={handleUpdateSettings}
          onClose={() => setShowSettings(false)}
        />
      )}
      {showLeaderboard && (
        <LeaderboardModal onClose={() => setShowLeaderboard(false)} />
      )}
      <Analytics />
    </div>
  );
}
