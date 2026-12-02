import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  announceAchievement,
  getAchievementAnnouncements,
  resetAchievementAnnouncements,
} from '@/lib/achievements/announce';
import { initializeEvolution } from '@/lib/evolution';
import {
  createDefaultBattleStats,
  createDefaultMiniGameProgress,
  createDefaultVimanaState,
} from '@/lib/progression/types';
import { usePetRegistryStore } from '@/lib/registry';
import { useStore } from '@/lib/store';
import { ACHIEVEMENT_TOAST_MS, AchievementToast } from './AchievementToast';
import { AchievementUnlockWatcher } from './AchievementUnlockWatcher';

describe('AchievementToast', () => {
  beforeEach(() => resetAchievementAnnouncements());
  afterEach(() => vi.useRealTimers());

  it('keeps a polite live region mounted and shows one unlock at a time', () => {
    render(<AchievementToast />);
    const region = screen.getByRole('status');
    expect(region.getAttribute('aria-live')).toBe('polite');
    expect(region.textContent).toBe('');

    act(() => {
      announceAchievement({ id: 'a', title: 'First Sticker', description: 'You made a sticker.' });
      announceAchievement({ id: 'b', title: 'First Meme', description: 'You made a meme.' });
      announceAchievement({ id: 'a', title: 'First Sticker', description: 'dupe' });
    });
    expect(region.textContent).toContain('You earned “First Sticker”');
    expect(region.textContent).toContain('1 more to see after this one.');
    expect(getAchievementAnnouncements()).toHaveLength(2);

    fireEvent.click(screen.getByRole('button', { name: 'Nice!' }));
    expect(region.textContent).toContain('First Meme');
  });

  it('closes on its own unless the child is focused inside it', () => {
    vi.useFakeTimers();
    render(<AchievementToast />);
    act(() => announceAchievement({ id: 'a', title: 'T', description: 'D' }));
    const button = screen.getByRole('button', { name: 'Nice!' });
    act(() => button.focus());
    act(() => vi.advanceTimersByTime(ACHIEVEMENT_TOAST_MS * 2));
    expect(screen.queryByRole('button', { name: 'Nice!' })).not.toBeNull();
    act(() => button.blur());
    act(() => vi.advanceTimersByTime(ACHIEVEMENT_TOAST_MS + 1));
    expect(screen.queryByRole('button', { name: 'Nice!' })).toBeNull();
  });
});

describe('AchievementUnlockWatcher', () => {
  beforeEach(() => {
    resetAchievementAnnouncements();
    useStore.setState({
      achievements: [],
      battle: createDefaultBattleStats(),
      miniGames: createDefaultMiniGameProgress(),
      vimana: createDefaultVimanaState(),
      evolution: initializeEvolution(),
      systemState: 'active' as never,
    });
    usePetRegistryStore.setState({ status: 'loading', activeRecord: null });
  });

  it('does not announce achievements restored from the save, only new ones', () => {
    render(<AchievementUnlockWatcher />);
    // Restored during hydration, before the registry is ready.
    act(() => {
      useStore.setState({ achievements: [{ id: 'evolve-neuro', title: 'Neural Awakening', description: '', earnedAt: 1 }] });
      usePetRegistryStore.setState({ status: 'ready' });
    });
    expect(getAchievementAnnouncements()).toHaveLength(0);

    act(() => useStore.getState().recordBattle('win', 'Aurora Fox'));
    expect(getAchievementAnnouncements().map(entry => entry.id)).toEqual(['battle-first-win']);
  });
});
