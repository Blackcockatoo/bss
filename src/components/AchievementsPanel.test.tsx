import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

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
});
