'use client';

import { useAppCopy } from '@/lib/appCopy';
import { useStore } from '@/lib/store';
import { UtensilsCrossed, Droplets, Gamepad2, Moon, Smile, Zap } from 'lucide-react';
import { Button } from './ui/button';

type HUDMode = 'full' | 'simple';

interface HUDProps {
  mode?: HUDMode;
}

export function HUD({ mode = 'full' }: HUDProps) {
  const vitals = useStore(state => state.vitals);
  const feed = useStore(state => state.feed);
  const clean = useStore(state => state.clean);
  const play = useStore(state => state.play);
  const sleep = useStore(state => state.sleep);
  const { hud: t } = useAppCopy();

  const statBars = [
    {
      key: 'hunger',
      label: t.fullness,
      value: 100 - vitals.hunger,
      icon: <UtensilsCrossed aria-hidden="true" className="w-4 h-4" />,
      color: 'from-orange-500 to-red-500',
    },
    {
      key: 'hygiene',
      label: t.hygiene,
      value: vitals.hygiene,
      icon: <Droplets aria-hidden="true" className="w-4 h-4" />,
      color: 'from-blue-500 to-cyan-500',
    },
    {
      key: 'mood',
      label: t.mood,
      value: vitals.mood,
      icon: <Smile aria-hidden="true" className="w-4 h-4" />,
      color: 'from-pink-500 to-purple-500',
    },
    {
      key: 'energy',
      label: t.energy,
      value: vitals.energy,
      icon: <Zap className="w-4 h-4" />,
      color: 'from-yellow-500 to-amber-500',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        {statBars.slice(0, mode === 'simple' ? 3 : 4).map((stat) => (
          <StatBar
            key={stat.key}
            label={stat.label}
            status={t}
            value={stat.value}
            icon={stat.icon}
            color={stat.color}
          />
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2 min-[380px]:grid-cols-4">
        <Button
          onClick={feed}
          title={t.feedHint}
          className="min-h-14 flex-col gap-1 px-1.5 text-center whitespace-normal leading-tight sm:flex-row bg-gradient-to-r from-orange-600 to-red-600 hover:from-orange-500 hover:to-red-500 text-white border-0 shadow-lg"
        >
          <UtensilsCrossed aria-hidden="true" className="w-4 h-4" />
          {t.feed}
        </Button>
        <Button
          onClick={clean}
          title={t.cleanHint}
          className="min-h-14 flex-col gap-1 px-1.5 text-center whitespace-normal leading-tight sm:flex-row bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white border-0 shadow-lg"
        >
          <Droplets aria-hidden="true" className="w-4 h-4" />
          {t.clean}
        </Button>
        <Button
          onClick={play}
          title={t.playHint}
          className="min-h-14 flex-col gap-1 px-1.5 text-center whitespace-normal leading-tight sm:flex-row bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white border-0 shadow-lg"
        >
          <Gamepad2 aria-hidden="true" className="size-5" />
          {t.play}
        </Button>
        <Button
          onClick={sleep}
          title={t.sleepHint}
          className="min-h-14 flex-col gap-1 px-1.5 text-center whitespace-normal leading-tight sm:flex-row bg-gradient-to-r from-yellow-600 to-amber-600 hover:from-yellow-500 hover:to-amber-500 text-white border-0 shadow-lg"
        >
          <Moon aria-hidden="true" className="size-5" />
          {t.sleep}
        </Button>
      </div>
    </div>
  );
}

export function HUDAdvancedStats() {
  const ritualProgress = useStore(state => state.ritualProgress);
  const essence = useStore(state => state.essence);
  const lastRewardSource = useStore(state => state.lastRewardSource);
  const lastRewardAmount = useStore(state => state.lastRewardAmount);

  const rewardSourceLabel = lastRewardSource ?? '—';
  const rewardAmountLabel = `+${Math.max(0, Math.round(lastRewardAmount))}`;
  const mobileRewardLabel = `Essence ${rewardAmountLabel} (${rewardSourceLabel})`;

  return (
    <div className="space-y-3">
      <p className="text-[10px] text-zinc-600 leading-relaxed">
        Resonance and Nectar are earned through daily rituals. Essence is your lifetime care score — it grows with every genuine interaction and can never be bought.
      </p>
      <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-800 bg-slate-900/40 px-3 py-2">
        <div className="space-y-1">
          <div className="text-[10px] uppercase tracking-wide text-zinc-500">Resonance</div>
          <div className="text-cyan-300 font-mono text-sm">{ritualProgress.resonance}</div>
        </div>
        <div className="space-y-1 text-right">
          <div className="text-[10px] uppercase tracking-wide text-zinc-500">Nectar</div>
          <div className="text-amber-300 font-mono text-sm">{ritualProgress.nectar}</div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900/40 px-3 py-2">
        <div className="flex items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="text-[10px] uppercase tracking-wide text-zinc-500">Essence</div>
            <div className="text-emerald-300 font-mono text-sm">{essence}</div>
          </div>
          <div className="hidden text-right sm:block">
            <div className="text-[10px] uppercase tracking-wide text-zinc-500">Last reward</div>
            <div className="text-xs font-medium text-zinc-300">
              {rewardAmountLabel} ({rewardSourceLabel})
            </div>
          </div>
          <div className="text-xs text-zinc-300 sm:hidden">{mobileRewardLabel}</div>
        </div>
      </div>
    </div>
  );
}

interface StatBarProps {
  label: string;
  status: { thriving: string; steady: string; needsCare: string; critical: string };
  value: number;
  icon: React.ReactNode;
  color: string;
}

function getHealthState(value: number, status: StatBarProps['status']): { barColor: string; statusLabel: string; statusColor: string; pulse: boolean } {
  if (value >= 70) return { barColor: 'from-emerald-500 to-green-400',  statusLabel: status.thriving,  statusColor: 'text-emerald-400', pulse: false };
  if (value >= 40) return { barColor: 'from-amber-400 to-yellow-400',   statusLabel: status.steady,    statusColor: 'text-amber-400',   pulse: false };
  if (value >= 20) return { barColor: 'from-orange-500 to-amber-500',   statusLabel: status.needsCare, statusColor: 'text-orange-400',  pulse: false };
  return              { barColor: 'from-red-600 to-red-400',           statusLabel: status.critical,  statusColor: 'text-red-400',     pulse: true  };
}

function StatBar({ label, status, value, icon, color: _color }: StatBarProps) {
  const { barColor, statusLabel, statusColor, pulse } = getHealthState(value, status);
  return (
    <div>
      <div className="flex items-center justify-between mb-1 text-sm">
        <div className="flex items-center gap-2 text-zinc-300">
          {icon}
          <span>{label}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className={`text-[10px] font-medium ${statusColor}${pulse ? ' animate-pulse' : ''}`}>
            {statusLabel}
          </span>
          <span className="font-bold text-white tabular-nums">
            {Math.round(value)}%
          </span>
        </div>
      </div>
      <div className="h-3 bg-zinc-800 rounded-xl overflow-hidden border border-zinc-700">
        <div
          className={`h-full bg-gradient-to-r ${barColor} transition-all duration-500`}
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );
}
