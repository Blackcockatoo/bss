'use client';

import { useMemo, useState, useSyncExternalStore } from 'react';
import {
  Baby,
  CheckCircle2,
  Heart,
  Palette,
  Target,
  Gamepad2,
  Lock,
  Map,
  Sparkles,
  Swords,
  Trophy,
  type LucideIcon,
} from 'lucide-react';

import { EVOLUTION_ORDER, type EvolutionData } from '@/evolution/types';
import {
  getServerAchievementLedger,
  readAchievementLedger,
  subscribeAchievementLedger,
  type AchievementLedger,
} from '@/lib/achievements/events';
import { IS_SCHOOLS_PROFILE } from '@/lib/env/features';
import { useStore } from '@/lib/store';
import {
  ACHIEVEMENT_CATALOG,
  ACHIEVEMENT_TARGETS,
  EVENT_ACHIEVEMENTS,
  EVENT_ACHIEVEMENT_IDS,
  EVOLUTION_STAGE_ACHIEVEMENTS,
  getTotalMasteryStars,
  isVimanaNodeDiscovered,
  type Achievement,
  type BattleStats,
  type MiniGameProgress,
  type VimanaState,
} from '@/lib/progression/types';

type AchievementId = keyof typeof ACHIEVEMENT_TARGETS;
type AchievementCategory =
  | 'care'
  | 'playground'
  | 'creative'
  | 'exploration'
  | 'battle'
  | 'minigame'
  | 'evolution'
  | 'breeding';

const EVENT_COUNTER_BY_ID = new globalThis.Map(EVENT_ACHIEVEMENTS.map((entry) => [entry.id as string, entry.counter]));
/** Care, playground and Expressions are consumer features: never listed on school builds. */
const CONSUMER_ONLY_CATEGORIES: ReadonlySet<AchievementCategory> = new Set(['care', 'playground', 'creative']);
const VISIBLE_CATALOG = IS_SCHOOLS_PROFILE
  ? ACHIEVEMENT_CATALOG.filter((entry) => !EVENT_ACHIEVEMENT_IDS.has(entry.id))
  : ACHIEVEMENT_CATALOG;

interface AchievementView extends Achievement {
  unlocked: boolean;
  unlockedAt?: number;
  progress: number;
  maxProgress: number;
}

interface AchievementProgressSource {
  achievements: Achievement[];
  battle: BattleStats;
  miniGames: MiniGameProgress;
  vimana: VimanaState;
  evolution: Pick<EvolutionData, 'state'>;
  ledger: AchievementLedger;
}

const CATEGORY_ICONS: Record<AchievementCategory, LucideIcon> = {
  care: Heart,
  playground: Target,
  creative: Palette,
  exploration: Map,
  battle: Swords,
  minigame: Gamepad2,
  evolution: Sparkles,
  breeding: Baby,
};

const CATEGORY_LABELS: Record<AchievementCategory, string> = {
  care: 'Care',
  playground: 'Playground',
  creative: 'Expressions',
  exploration: 'Exploration',
  battle: 'Battle',
  minigame: 'Mini-Games',
  evolution: 'Growing Up',
  breeding: 'Breeding',
};

function getAchievementProgress(
  id: AchievementId,
  source: AchievementProgressSource,
  unlocked: boolean,
): number {
  const counter = EVENT_COUNTER_BY_ID.get(id);
  if (counter) {
    return unlocked || typeof source.ledger.reachedAt[id] === 'number'
      ? Number.POSITIVE_INFINITY
      : source.ledger.counts[counter] ?? 0;
  }
  switch (id) {
    case 'explorer-first-step':
      return source.vimana.nodes.filter(isVimanaNodeDiscovered).length > 1 ? 1 : 0;
    case 'explorer-anomaly-hunter':
      return source.vimana.anomaliesResolved ?? 0;
    case 'battle-first-win':
      return source.battle.wins > 0 ? 1 : 0;
    case 'battle-streak':
      return source.battle.streak;
    case 'minigame-memory':
    case 'minigame-memory-ace':
      return source.miniGames.memoryHighScore;
    case 'minigame-rhythm':
    case 'minigame-rhythm-ace':
      return source.miniGames.rhythmHighScore;
    case 'minigame-vimana-score':
      return source.miniGames.vimanaHighScore;
    case 'minigame-vimana-lines':
      return source.miniGames.vimanaMaxLines;
    case 'minigame-vimana-level':
      return source.miniGames.vimanaMaxLevel;
    case 'minigame-focus-streak':
      return source.miniGames.focusStreak;
    case 'minigame-shuffle-adept':
      return source.miniGames.shuffleBestRound;
    case 'minigame-pulse-flow':
      return source.miniGames.pulseBestCombo;
    case 'minigame-pulse-perfect':
      return source.miniGames.pulseBestAccuracy;
    case 'minigame-sigil-scholar':
      return source.miniGames.sigilHighScore;
    case 'minigame-sigil-sage':
      return source.miniGames.sigilTotalCorrect;
    case 'minigame-arcade-devotee':
      return source.miniGames.totalPlays;
    case 'minigame-companion-playmate':
      return source.miniGames.companionWins;
    case 'minigame-mythic-clear':
      return source.miniGames.mythicClears;
    case 'minigame-star-collector':
    case 'minigame-grandmaster':
      return getTotalMasteryStars(source.miniGames);
    case 'breeding-first':
      return unlocked ? 1 : 0;
    case 'evolve-neuro':
    case 'evolve-quantum':
    case 'evolve-speciation':
      return EVOLUTION_ORDER.indexOf(source.evolution.state) >=
        EVOLUTION_ORDER.indexOf(EVOLUTION_STAGE_ACHIEVEMENTS[id])
        ? 1
        : 0;
    default:
      return 0;
  }
}

function buildAchievementView(
  definition: Achievement,
  source: AchievementProgressSource,
): AchievementView {
  const unlockedEntry = source.achievements.find((entry) => entry.id === definition.id);
  // Event achievements reached on a route without the pet (Expressions) show
  // as earned straight away; the bridge copies them into the pet record.
  const ledgerReachedAt = source.ledger.reachedAt[definition.id];
  const unlocked = Boolean(unlockedEntry) || typeof ledgerReachedAt === 'number';
  const id = definition.id as AchievementId;
  // Every catalog entry has a target; the fallback only guards against a
  // future entry added without one (it would otherwise render "NaN / NaN").
  const maxProgress: number = ACHIEVEMENT_TARGETS[id] ?? 1;
  const rawProgress = getAchievementProgress(id, source, unlocked);

  return {
    ...definition,
    unlocked,
    unlockedAt: unlockedEntry?.earnedAt ?? ledgerReachedAt,
    progress: Math.min(maxProgress, unlocked ? Math.max(rawProgress, maxProgress) : rawProgress),
    maxProgress,
  };
}

export function AchievementsPanel() {
  const [selectedCategory, setSelectedCategory] = useState<AchievementCategory | 'all'>('all');

  const achievements = useStore((state) => state.achievements);
  const battle = useStore((state) => state.battle);
  const miniGames = useStore((state) => state.miniGames);
  const vimana = useStore((state) => state.vimana);
  const evolutionState = useStore((state) => state.evolution.state);
  const ledger = useSyncExternalStore(
    subscribeAchievementLedger,
    readAchievementLedger,
    getServerAchievementLedger,
  );

  const achievementViews = useMemo(
    () =>
      VISIBLE_CATALOG.map((achievement) =>
        buildAchievementView(achievement, {
          achievements,
          battle,
          miniGames,
          vimana,
          evolution: { state: evolutionState },
          ledger,
        }),
      ),
    [achievements, battle, miniGames, vimana, evolutionState, ledger],
  );

  const filteredAchievements =
    selectedCategory === 'all'
      ? achievementViews
      : achievementViews.filter((achievement) => achievement.category === selectedCategory);

  const unlockedCount = achievementViews.filter((achievement) => achievement.unlocked).length;
  const completion = achievementViews.length === 0 ? 0 : Math.round((unlockedCount / achievementViews.length) * 100);
  const categories: Array<AchievementCategory | 'all'> = (
    [
      'all',
      'care',
      'playground',
      'creative',
      'exploration',
      'battle',
      'minigame',
      'evolution',
      'breeding',
    ] as const
  ).filter((category) => !(IS_SCHOOLS_PROFILE && category !== 'all' && CONSUMER_ONLY_CATEGORIES.has(category)));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-bold text-white">
            <Trophy className="h-5 w-5 text-yellow-400" />
            Achievements
          </h2>
          <p className="text-xs text-zinc-400">Every badge here comes from something you and your pet really did.</p>
        </div>
        <div className="text-right">
          <p className="text-2xl font-bold text-yellow-400">{unlockedCount}</p>
          <p className="text-xs text-zinc-400">Unlocked</p>
        </div>
      </div>

      <div className="rounded-lg border border-zinc-700 bg-zinc-800/60 p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-zinc-400">Completion</p>
            <p className="text-lg font-semibold text-white">
              {unlockedCount} / {achievementViews.length}
            </p>
          </div>
          <div className="text-right">
            <p className="text-lg font-semibold text-emerald-400">{completion}%</p>
            <p className="text-xs text-zinc-400">Collected</p>
          </div>
        </div>
        <div
          className="mt-3 h-2 overflow-hidden rounded-full bg-zinc-900"
          role="progressbar"
          aria-label="Achievements unlocked"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={completion}
        >
          <div
            className="h-full bg-gradient-to-r from-yellow-500 to-amber-500 transition-all duration-500"
            style={{ width: `${completion}%` }}
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Show achievements by type">
        {categories.map((category) => {
          const Icon =
            category === 'all'
              ? Trophy
              : CATEGORY_ICONS[category];
          const label = category === 'all' ? 'All' : CATEGORY_LABELS[category];

          return (
            <button
              key={category}
              type="button"
              aria-pressed={selectedCategory === category}
              onClick={() => setSelectedCategory(category)}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                selectedCategory === category
                  ? 'bg-zinc-700 text-white'
                  : 'bg-zinc-800/40 text-zinc-400 hover:bg-zinc-800'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          );
        })}
      </div>

      <div className="space-y-3">
        {filteredAchievements.map((achievement) => {
          const CategoryIcon =
            achievement.category && CATEGORY_ICONS[achievement.category]
              ? CATEGORY_ICONS[achievement.category]
              : Trophy;
          const progressPercent =
            achievement.maxProgress === 0
              ? 100
              : Math.min(100, (achievement.progress / achievement.maxProgress) * 100);

          return (
            <div
              key={achievement.id}
              data-achievement-id={achievement.id}
              data-achievement-state={achievement.unlocked ? 'unlocked' : 'locked'}
              className={`rounded-lg border-2 p-4 transition-all ${
                achievement.unlocked
                  ? 'border-emerald-500/40 bg-zinc-800/80'
                  : 'border-zinc-700 bg-zinc-900/40'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <CategoryIcon className="h-4 w-4 shrink-0 text-cyan-300" />
                    <h3 className="font-semibold text-white">{achievement.title}</h3>
                  </div>
                  <p className="mt-1 text-xs text-zinc-400">{achievement.description}</p>
                </div>
                <div className="flex items-center gap-1 rounded-full border border-zinc-700 px-2 py-1 text-[11px] text-zinc-300">
                  {achievement.unlocked ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                      Unlocked
                    </>
                  ) : (
                    <>
                      <Lock className="h-3.5 w-3.5 text-zinc-400" />
                      Locked
                    </>
                  )}
                </div>
              </div>

              {achievement.unlocked ? (
                <p className="mt-3 text-xs text-emerald-300">
                  Earned{' '}
                  {achievement.unlockedAt
                    ? new Date(achievement.unlockedAt).toLocaleString()
                    : 'in this session'}
                </p>
              ) : (
                <div className="mt-3 space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-zinc-400">
                      {achievement.progress} / {achievement.maxProgress}
                    </span>
                    <span className="font-medium text-zinc-400">{Math.floor(progressPercent)}%</span>
                  </div>
                  <div
                    className="h-1.5 overflow-hidden rounded-full bg-zinc-800"
                    role="progressbar"
                    aria-label={`${achievement.title} progress`}
                    aria-valuemin={0}
                    aria-valuemax={achievement.maxProgress}
                    aria-valuenow={achievement.progress}
                  >
                    <div
                      className="h-full bg-gradient-to-r from-cyan-500 to-blue-500 transition-all duration-500"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {filteredAchievements.length === 0 && (
        <div className="py-12 text-center text-zinc-400">
          <Trophy className="mx-auto mb-3 h-12 w-12 opacity-30" />
          <p>No achievements in this category.</p>
        </div>
      )}
    </div>
  );
}
