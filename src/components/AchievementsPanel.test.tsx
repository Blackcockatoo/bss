import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { recordAchievementEvent } from '@/lib/achievements/events';

import { initializeEvolution } from '@/lib/evolution';
import {
  ACHIEVEMENT_CATALOG,
  createDefaultBattleStats,
  createDefaultMiniGameProgress,
  createDefaultVimanaState,
} from '@/lib/progression/types';
import { useStore } from '@/lib/store';
import { AchievementsPanel } from './AchievementsPanel';

function card(id: string) {
  const node = document.querySelector(`[data-achievement-id="${id}"]`);
  if (!node) throw new Error(`missing card ${id}`);
  return node as HTMLElement;
}

describe('AchievementsPanel', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useStore.setState({
      achievements: [],
      battle: createDefaultBattleStats(),
      miniGames: createDefaultMiniGameProgress(),
      vimana: createDefaultVimanaState(),
      evolution: initializeEvolution(),
    });
  });

  it('renders a card for every catalog entry with finite progress', () => {
    render(<AchievementsPanel />);
    for (const entry of ACHIEVEMENT_CATALOG) {
      expect(card(entry.id).textContent).not.toMatch(/NaN|undefined/);
    }
  });

  it('shows evolution milestones with real progress and their own filter', () => {
    useStore.setState({ evolution: { ...initializeEvolution(), state: 'NEURO' } });
    render(<AchievementsPanel />);
    const quantum = card('evolve-quantum');
    expect(quantum.dataset.achievementState).toBe('locked');
    expect(within(quantum).getByRole('progressbar').getAttribute('aria-valuemax')).toBe('1');

    const filter = screen.getByRole('button', { name: 'Growing Up' });
    fireEvent.click(filter);
    expect(filter.getAttribute('aria-pressed')).toBe('true');
    expect(document.querySelectorAll('[data-achievement-id]')).toHaveLength(3);
  });

  it('marks an earned achievement as unlocked when the store records it', () => {
    render(<AchievementsPanel />);
    expect(card('battle-first-win').dataset.achievementState).toBe('locked');
    act(() => {
      useStore.getState().recordBattle('win', 'Aurora Fox');
    });
    expect(card('battle-first-win').dataset.achievementState).toBe('unlocked');
  });

  it('shows an Expressions achievement as earned as soon as the ledger reaches it', () => {
    render(<AchievementsPanel />);
    expect(card('expressions-first-comic').dataset.achievementState).toBe('locked');
    act(() => {
      recordAchievementEvent({ type: 'expressions.comic' });
    });
    expect(card('expressions-first-comic').dataset.achievementState).toBe('unlocked');
    expect(card('playground-goals').textContent).toContain('0 / 5');
    act(() => {
      recordAchievementEvent({ type: 'playground.goal' });
      recordAchievementEvent({ type: 'playground.goal' });
    });
    expect(card('playground-goals').textContent).toContain('2 / 5');
    expect(card('playground-first-goal').dataset.achievementState).toBe('unlocked');
  });
});

describe('AchievementsPanel on the schools profile', () => {
  it('lists no care, playground or Expressions achievements and no filters for them', async () => {
    vi.resetModules();
    vi.doMock('@/lib/env/features', async importOriginal => ({
      ...(await importOriginal<typeof import('@/lib/env/features')>()),
      IS_SCHOOLS_PROFILE: true,
    }));
    const { AchievementsPanel: SchoolsPanel } = await import('./AchievementsPanel');
    render(<SchoolsPanel />);
    const ids = Array.from(document.querySelectorAll('[data-achievement-id]')).map(node => node.getAttribute('data-achievement-id'));
    expect(ids.length).toBeGreaterThan(0);
    expect(ids.some(id => /^(care|playground|expressions)-/.test(id ?? ''))).toBe(false);
    for (const name of ['Care', 'Playground', 'Expressions']) {
      expect(screen.queryByRole('button', { name })).toBeNull();
    }
    vi.doUnmock('@/lib/env/features');
  });
});

