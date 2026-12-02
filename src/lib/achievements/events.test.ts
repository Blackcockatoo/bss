import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getAchievementAnnouncements, resetAchievementAnnouncements } from './announce';
import {
  ACHIEVEMENT_LEDGER_EVENT,
  ACHIEVEMENT_LEDGER_KEY,
  parseAchievementLedger,
  reachedEventAchievements,
  readAchievementLedger,
  recordAchievementEvent,
} from './events';
import { ACHIEVEMENT_CATALOG, EVENT_ACHIEVEMENTS } from '@/lib/progression/types';
import { createMetaPetWebStore } from '@/lib/store';

describe('recordAchievementEvent', () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetAchievementAnnouncements();
  });

  it('unlocks a first-time achievement once, announces it once, and stores only counters and times', () => {
    const heard = vi.fn();
    window.addEventListener(ACHIEVEMENT_LEDGER_EVENT, heard);
    expect(recordAchievementEvent({ type: 'expressions.sticker' }, 1000)).toEqual(['expressions-first-sticker']);
    expect(recordAchievementEvent({ type: 'expressions.sticker' }, 2000)).toEqual([]);
    window.removeEventListener(ACHIEVEMENT_LEDGER_EVENT, heard);

    expect(heard).toHaveBeenCalledTimes(2);
    expect(getAchievementAnnouncements().map(entry => entry.id)).toEqual(['expressions-first-sticker']);
    const stored = JSON.parse(window.localStorage.getItem(ACHIEVEMENT_LEDGER_KEY) ?? '{}');
    expect(stored).toEqual({
      version: 1,
      counts: { 'expressions.sticker': 2 },
      reachedAt: { 'expressions-first-sticker': 1000 },
    });
  });

  it('counts playground goals towards both goal achievements', () => {
    const unlocked = Array.from({ length: 5 }, () => recordAchievementEvent({ type: 'playground.goal' })).flat();
    expect(unlocked).toEqual(['playground-first-goal', 'playground-goals']);
    expect(readAchievementLedger().counts['playground.goal']).toBe(5);
  });

  it('maps each care action to its own achievement', () => {
    for (const action of ['feed', 'play', 'clean', 'sleep'] as const) {
      expect(recordAchievementEvent({ type: 'care', action })).toEqual([`care-first-${action}`]);
    }
  });

  it('every event achievement is in the catalog and reachable from its counter', () => {
    const catalogIds = new Set(ACHIEVEMENT_CATALOG.map(entry => entry.id));
    for (const entry of EVENT_ACHIEVEMENTS) expect(catalogIds.has(entry.id), entry.id).toBe(true);
  });

  it('ignores malformed or foreign ledger data instead of trusting it', () => {
    const parsed = parseAchievementLedger(JSON.stringify({
      version: 1,
      counts: { 'expressions.sticker': 3, 'evil.key': 5, 'care.feed': -2, 'care.play': 1.5 },
      reachedAt: { 'expressions-first-sticker': 5, 'battle-first-win': 9, 'care-first-feed': 'soon' },
      caption: 'should never be here',
    }));
    expect(parsed).toEqual({ version: 1, counts: { 'expressions.sticker': 3 }, reachedAt: { 'expressions-first-sticker': 5 } });
    expect(parseAchievementLedger('not json')).toEqual({ version: 1, counts: {}, reachedAt: {} });
    expect(parseAchievementLedger(JSON.stringify({ version: 2 }))).toEqual({ version: 1, counts: {}, reachedAt: {} });
  });

  it('lists reached achievements for the bridge', () => {
    recordAchievementEvent({ type: 'expressions.comic' }, 77);
    expect(reachedEventAchievements(readAchievementLedger())).toEqual([{ id: 'expressions-first-comic', earnedAt: 77 }]);
  });
});

describe('recordEarnedAchievements (pet store)', () => {
  const genomeLike = { red60: [1], blue60: [2], black60: [3] };

  it('adds only event achievements and leaves the rest of the pet untouched', () => {
    const store = createMetaPetWebStore({ autoPauseOnVisibilityChange: false });
    store.setState({ genome: genomeLike as never });
    const before = store.getState();
    store.getState().recordEarnedAchievements([
      { id: 'expressions-first-meme', earnedAt: 5 },
      { id: 'battle-first-win', earnedAt: 5 },
      { id: 'made-up', earnedAt: 5 },
      { id: 'expressions-first-meme', earnedAt: 6 },
    ]);
    const after = store.getState();
    expect(after.achievements.map(entry => [entry.id, entry.earnedAt])).toEqual([['expressions-first-meme', 5]]);
    expect(after.genome).toBe(before.genome);
    expect(after.traits).toBe(before.traits);
    expect(after.evolution).toBe(before.evolution);
    expect(after.vitals).toBe(before.vitals);
    expect(after.petType).toBe(before.petType);
    expect(after.essence).toBe(before.essence);
  });

  it('does nothing for a sealed pet', () => {
    const store = createMetaPetWebStore({ autoPauseOnVisibilityChange: false });
    store.setState({ systemState: 'sealed' });
    store.getState().recordEarnedAchievements([{ id: 'care-first-feed', earnedAt: 1 }]);
    expect(store.getState().achievements).toEqual([]);
  });
});

describe('schools profile', () => {
  it('records nothing when the build is the schools profile', async () => {
    vi.resetModules();
    vi.doMock('@/lib/env/features', async importOriginal => ({
      ...(await importOriginal<typeof import('@/lib/env/features')>()),
      IS_SCHOOLS_PROFILE: true,
    }));
    window.localStorage.clear();
    const schools = await import('./events');
    expect(schools.recordAchievementEvent({ type: 'expressions.sticker' })).toEqual([]);
    expect(window.localStorage.getItem(schools.ACHIEVEMENT_LEDGER_KEY)).toBeNull();
    vi.doUnmock('@/lib/env/features');
  });
});
