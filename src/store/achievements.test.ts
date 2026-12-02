import { describe, expect, it } from 'vitest';

import { initializeEvolution } from '../evolution/index';
import { decodeGenome } from '../genome/decoder';
import {
  ACHIEVEMENT_CATALOG,
  ACHIEVEMENT_TARGETS,
  createDefaultBattleStats,
  createDefaultMiniGameProgress,
  createDefaultVimanaState,
  isVimanaNodeDiscovered,
} from '../progression/types';
import { createMetaPetWebStore, reconcileEarnedAchievements } from './index';

const genome = {
  red60: Array.from({ length: 60 }, (_, i) => i % 7),
  blue60: Array.from({ length: 60 }, (_, i) => (i + 1) % 7),
  black60: Array.from({ length: 60 }, (_, i) => (i + 2) % 7),
};

function baseProgress() {
  return {
    battle: createDefaultBattleStats(),
    miniGames: createDefaultMiniGameProgress(),
    vimana: createDefaultVimanaState(),
    evolution: { state: 'GENETICS' as const },
  };
}

describe('achievement catalog contract', () => {
  it('gives every catalog entry a numeric target, so no progress bar can read NaN', () => {
    for (const entry of ACHIEVEMENT_CATALOG) {
      const target = (ACHIEVEMENT_TARGETS as Record<string, number>)[entry.id];
      expect(typeof target, entry.id).toBe('number');
      expect(target, entry.id).toBeGreaterThan(0);
    }
  });

  it('has unique ids', () => {
    const ids = ACHIEVEMENT_CATALOG.map(entry => entry.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('reconcileEarnedAchievements', () => {
  it('returns the same list when nothing is due', () => {
    const list: never[] = [];
    expect(reconcileEarnedAchievements(list, baseProgress())).toBe(list);
  });

  it('backfills every stage achievement up to the current stage', () => {
    const result = reconcileEarnedAchievements([], { ...baseProgress(), evolution: { state: 'QUANTUM' } }, 42);
    expect(result.map(entry => entry.id).sort()).toEqual(['evolve-neuro', 'evolve-quantum']);
    expect(result.every(entry => entry.earnedAt === 42)).toBe(true);
  });

  it('backfills mini-game achievements already proven by saved stats', () => {
    const miniGames = createDefaultMiniGameProgress({ memoryHighScore: 12, totalPlays: 31 });
    const ids = reconcileEarnedAchievements([], { ...baseProgress(), miniGames }).map(entry => entry.id);
    expect(ids).toContain('minigame-memory');
    expect(ids).toContain('minigame-arcade-devotee');
    expect(ids).not.toContain('minigame-memory-ace');
  });

  it('backfills battle and exploration milestones from saved counts', () => {
    const progress = baseProgress();
    const vimana = {
      ...progress.vimana,
      anomaliesResolved: 3,
      nodes: progress.vimana.nodes.map((node, index) =>
        index < 2 ? { ...node, discoveryStage: 'scanned' as const } : node,
      ),
    };
    expect(vimana.nodes.filter(isVimanaNodeDiscovered).length).toBeGreaterThan(1);
    const ids = reconcileEarnedAchievements([], {
      ...progress,
      battle: { ...progress.battle, wins: 2, streak: 0 },
      vimana,
    }).map(entry => entry.id);
    expect(ids).toEqual(expect.arrayContaining(['battle-first-win', 'explorer-first-step', 'explorer-anomaly-hunter']));
    // A broken streak cannot be proven from saved state, so it is not invented.
    expect(ids).not.toContain('battle-streak');
  });

  it('never grants breeding from derived state and never duplicates an earned entry', () => {
    const earned = [{ ...ACHIEVEMENT_CATALOG.find(entry => entry.id === 'battle-first-win')!, earnedAt: 1 }];
    const result = reconcileEarnedAchievements(earned, {
      ...baseProgress(),
      battle: { ...createDefaultBattleStats(), wins: 5 },
    });
    expect(result).toBe(earned);
    expect(result.filter(entry => entry.id === 'battle-first-win')).toHaveLength(1);
    expect(result.some(entry => entry.id === 'breeding-first')).toBe(false);
  });
});

describe('hydrate reconciles achievements against saved progress', () => {
  function hydrateWith(overrides: Record<string, unknown>) {
    const store = createMetaPetWebStore({ autoPauseOnVisibilityChange: false });
    store.getState().hydrate({
      vitals: store.getState().vitals,
      genome,
      traits: decodeGenome(genome),
      evolution: initializeEvolution(),
      ...overrides,
    } as never);
    return store.getState();
  }

  it('shows a stage achievement as earned for a pet that evolved before it existed', () => {
    const state = hydrateWith({ evolution: { ...initializeEvolution(), state: 'NEURO' }, achievements: [] });
    expect(state.achievements.map(entry => entry.id)).toContain('evolve-neuro');
    expect(state.evolution.state).toBe('NEURO');
  });

  it('drops duplicate saved entries and keeps the first earned time', () => {
    const first = { ...ACHIEVEMENT_CATALOG[2], earnedAt: 10 };
    const state = hydrateWith({ achievements: [first, { ...first, earnedAt: 20 }] });
    const matches = state.achievements.filter(entry => entry.id === first.id);
    expect(matches).toHaveLength(1);
    expect(matches[0].earnedAt).toBe(10);
  });

  it('does not touch the genome while reconciling', () => {
    const state = hydrateWith({ achievements: [] });
    expect(state.genome).toEqual(genome);
  });
});

describe('every mini-game achievement unlocks from real session results', () => {
  it('reaches each MINIGAME_ACHIEVEMENT_CHECKS target through recordMiniGameResult only', () => {
    const store = createMetaPetWebStore({ autoPauseOnVisibilityChange: false });
    const play = store.getState().recordMiniGameResult;
    const sessions = [
      { game: 'memory' as const, score: 20, roundsCompleted: 11 },
      { game: 'rhythm' as const, score: 15, combo: 12, accuracy: 96 },
      { game: 'sigil' as const, score: 70, correctAnswers: 100 },
      { game: 'vimana' as const, score: 1500, lines: 28, level: 5, rank: 'mythic' },
    ];
    for (const session of sessions) play(session);
    for (let i = 0; i < 26; i++) play({ game: 'companion', score: 1 });

    const earned = new Set(store.getState().achievements.map(entry => entry.id));
    const minigameIds = ACHIEVEMENT_CATALOG.filter(entry => entry.category === 'minigame').map(entry => entry.id);
    expect(minigameIds.length).toBeGreaterThan(0);
    for (const id of minigameIds) expect(earned.has(id), id).toBe(true);
    // Unlocks are recorded once each.
    expect(store.getState().achievements.length).toBe(earned.size);
  });
});
