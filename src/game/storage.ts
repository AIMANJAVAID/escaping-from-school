import type {
  AchievementDef,
  Difficulty,
  GameSettings,
  LeaderboardEntry,
} from './types';

const SETTINGS_KEY = 'blackwood_settings_v1';
const ACHIEVEMENTS_KEY = 'blackwood_achievements_v1';
const LEADERBOARD_KEY = 'blackwood_leaderboard_v1';
const STATS_KEY = 'blackwood_stats_v1';

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_bell',
    title: 'First Bell',
    description: 'Unlock Classroom 101 and uncover the first diary entry.',
    icon: 'key',
  },
  {
    id: 'power_on',
    title: 'Surge in the Dark',
    description: 'Restore electricity at the underground basement breaker.',
    icon: 'zap',
  },
  {
    id: 'truth_seeker',
    title: 'Truth Seeker',
    description: 'Collect all 3 confidential lore documents.',
    icon: 'book',
  },
  {
    id: 'relic_hunter',
    title: 'Relic Hunter',
    description: 'Discover all 5 hidden golden owls across Blackwood High.',
    icon: 'sparkles',
  },
  {
    id: 'untouchable',
    title: 'Untouchable',
    description: 'Escape the school without taking a single hit.',
    icon: 'shield',
  },
  {
    id: 'speedrunner',
    title: 'Beat the Sunrise',
    description: 'Escape Blackwood High in under 4 minutes.',
    icon: 'clock',
  },
  {
    id: 'nightmare_survivor',
    title: 'Nightmare Survivor',
    description: 'Escape the school on Nightmare difficulty.',
    icon: 'skull',
  },
  {
    id: 'master_blackwood',
    title: 'Valedictorian of Fear',
    description: 'Achieve a final escape score of 4,000 points or higher.',
    icon: 'trophy',
  },
  {
    id: 'zombie_hunter',
    title: 'Hallway Hunter',
    description: 'Hunt and eliminate 3 undead creatures using firearms or melee.',
    icon: 'crosshair',
  },
  {
    id: 'ghost_exorcist',
    title: 'Spectral Exorcist',
    description: 'Banish the Ghost Teacher using the Special Fire Gun.',
    icon: 'flame',
  },
];

export const DEFAULT_SETTINGS: GameSettings = {
  masterVolume: 0.75,
  muted: false,
  mouseSensitivity: 1.0,
  showCompass: true,
  fov: 72,
};

export interface PersistentStats {
  highScore: number;
  bestEscapeSeconds: number | null;
  totalEscapes: number;
}

export function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadUnlockedAchievements(): string[] {
  try {
    const raw = localStorage.getItem(ACHIEVEMENTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function unlockAchievement(id: string): boolean {
  const current = loadUnlockedAchievements();
  if (current.includes(id)) return false;
  current.push(id);
  try {
    localStorage.setItem(ACHIEVEMENTS_KEY, JSON.stringify(current));
  } catch {
    // Ignore
  }
  return true;
}

export function loadLeaderboard(): LeaderboardEntry[] {
  try {
    const raw = localStorage.getItem(LEADERBOARD_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLeaderboardEntry(
  entry: Omit<LeaderboardEntry, 'id' | 'dateIso'>,
): LeaderboardEntry[] {
  const list = loadLeaderboard();
  const next: LeaderboardEntry = {
    ...entry,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    dateIso: new Date().toISOString(),
  };
  const updated = [...list, next]
    .sort((a, b) => b.score - a.score || a.escapeSeconds - b.escapeSeconds)
    .slice(0, 15);
  try {
    localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(updated));
  } catch {
    // Ignore
  }
  return updated;
}

export function loadStats(): PersistentStats {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (!raw) return { highScore: 0, bestEscapeSeconds: null, totalEscapes: 0 };
    return {
      highScore: 0,
      bestEscapeSeconds: null,
      totalEscapes: 0,
      ...JSON.parse(raw),
    };
  } catch {
    return { highScore: 0, bestEscapeSeconds: null, totalEscapes: 0 };
  }
}

export function recordEscapeStats(
  score: number,
  escapeSeconds: number,
): PersistentStats {
  const current = loadStats();
  const updated: PersistentStats = {
    highScore: Math.max(current.highScore, score),
    bestEscapeSeconds:
      current.bestEscapeSeconds === null
        ? escapeSeconds
        : Math.min(current.bestEscapeSeconds, escapeSeconds),
    totalEscapes: current.totalEscapes + 1,
  };
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(updated));
  } catch {
    // Ignore
  }
  return updated;
}

export function getDifficultyMultiplier(diff: Difficulty): number {
  if (diff === 'easy') return 1.0;
  if (diff === 'nightmare') return 2.25;
  return 1.5;
}
