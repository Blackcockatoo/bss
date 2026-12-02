'use client';

import Image from "next/image";
import { VisualCue } from "@/components/VisualCue";
import { useState, useRef, useEffect, useCallback } from 'react';
import { companionSignature } from "@/lib/moss60/living/creature";
import { sampleMath, seedForMath } from "@/lib/moss60/living/core";
import { useStore } from '@/lib/store';
import { GeometryArcadeLauncher } from './living-genome/GeometryArcadeLauncher';
import { LivingCompanion } from './living-genome/LivingScene';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { usePetRegistryStore } from '@/lib/registry';
import { Button } from './ui/button';
import { Swords, ShieldHalf, ChevronLeft, Zap } from 'lucide-react';
import {
  OPPONENTS,
  MIRROR_WARDEN,
  RELAY_MOVES,
  WARDEN_ATTACKS,
  OPPONENT_LORE,
  OPPONENT_TYPES,
  TYPE_COLORS,
  derivePlayerType,
  derivePlayerStats,
  getOpponentStats,
  getPlayerMoves,
  getOpponentMoveset,
  executeTurn,
  getTypeEffectiveness,
  getArenaChapter,
  type BattleMove,
  type ConsciousnessType,
  type StatusCondition,
} from '@/lib/battle';

import type { SceneCue } from "@/pet/alive/sceneCue";
import type { PetMovementPreset } from './SriYantraPetEngine';

type Phase = 'idle' | 'opponentSelect' | 'battling' | 'result';

const battleExpressions: Record<(typeof RELAY_MOVES)[number]["name"], SceneCue> = {
  Strike: { expression: "brave", description: "Your pet surges toward the Warden’s core." },
  Guard: { expression: "focus", description: "Your pet braces beside you and gathers a charge." },
  Shift: { expression: "blue-streak", description: "Your pet darts sideways." },
  Sync: { expression: "resonance", description: "Your pet meets your timing with a paired pulse." },
};

const STATUS_COLORS: Record<StatusCondition, string> = {
  Phased:       'text-indigo-300 bg-indigo-900/50',
  Crystallized: 'text-violet-300 bg-violet-900/50',
  Resonant:     'text-emerald-300 bg-emerald-900/50',
  Voided:       'text-gray-300 bg-gray-900/50',
};

function TypeBadge({ type }: { type: ConsciousnessType }) {
  return (
    <span
      className="px-2 py-0.5 rounded-full text-xs font-bold uppercase tracking-wide"
      style={{ backgroundColor: TYPE_COLORS[type] + '33', color: TYPE_COLORS[type], border: `1px solid ${TYPE_COLORS[type]}66` }}
    >
      {type}
    </span>
  );
}

function BattlePortrait({ name, className }: { name: string; className: string }) {
  const slug = name.toLowerCase().replaceAll(" ", "-");
  return <Image unoptimized src={`/metapet-scenes/battle/${slug}.webp`} alt="" width={320} height={320} className={className} />;
}

function HpBar({ hp, maxHp }: { hp: number; maxHp: number }) {
  const pct = maxHp > 0 ? Math.min(100, Math.max(0, (hp / maxHp) * 100)) : 0;
  const barColor = pct > 50 ? '#34d399' : pct > 25 ? '#fbbf24' : '#f87171';
  return (
    <div className="flex items-center gap-2 w-full">
      <div role="progressbar" aria-label="Health" aria-valuenow={Math.max(0, hp)} aria-valuemin={0} aria-valuemax={maxHp} className="flex-1 h-3 rounded-full bg-zinc-800 overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${pct}%`, backgroundColor: barColor }}
        />
      </div>
      <span className="text-xs font-mono text-zinc-300 w-16 text-right shrink-0">
        {Math.max(0, hp)}/{maxHp}
      </span>
    </div>
  );
}

interface BattleArenaProps {
  /** Called once, right after a win is recorded — e.g. to resolve a Guardian Signal anomaly. */
  onWin?: (opponent: string) => void;
  /** When provided, renders a "Return" affordance back to the caller (e.g. the Vimana map). */
  onExit?: () => void;
  relay?: boolean;
}

export function BattleArena({ onWin, onExit, relay = false }: BattleArenaProps = {}) {
  const battle  = useStore(s => s.battle);
  const vitals  = useStore(s => s.vitals);
  const recordBattle = useStore(s => s.recordBattle);

  const battleSeed = useRef<number | null>(null);
  const [phase, setPhase]           = useState<Phase>('idle');
  const [opponent, setOpponent]     = useState('');
  const [playerHp, setPlayerHp]     = useState(0);
  const [playerMaxHp, setPlayerMaxHp] = useState(0);
  const [opponentHp, setOpponentHp] = useState(0);
  const [opponentMaxHp, setOpponentMaxHp] = useState(0);
  const [playerStatus, setPlayerStatus]   = useState<StatusCondition | null>(null);
  const [opponentStatus, setOpponentStatus] = useState<StatusCondition | null>(null);
  const [playerMoves, setPlayerMoves]   = useState<BattleMove[]>([]);
  const [opponentMoves, setOpponentMoves] = useState<BattleMove[]>([]);
  const [playerType, setPlayerType] = useState<ConsciousnessType>('Echo');
  const [opponentType, setOpponentType] = useState<ConsciousnessType>('Echo');
  const [playerAtk, setPlayerAtk]   = useState(10);
  const [playerDef, setPlayerDef]   = useState(10);
  const [playerSpd, setPlayerSpd]   = useState(10);
  const [opponentAtk, setOpponentAtk] = useState(10);
  const [opponentDef, setOpponentDef] = useState(10);
  const [opponentSpd, setOpponentSpd] = useState(10);
  const [battleLog, setBattleLog]   = useState<string[]>([]);
  const [resultMsg, setResultMsg]   = useState('');
  const [resolving, setResolving]   = useState(false);
  const reduceMotion = useReducedMotion();
  const companionName = usePetRegistryStore(s => s.activeRecord?.name) ?? 'Your Pet';
  const turnLock = useRef(false);
  const [cue, setCue] = useState<SceneCue | null>(null);
  const [movement, setMovement] = useState<PetMovementPreset>('shuffle');
  const reactionTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const turnTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [damage, setDamage] = useState({ player: 0, opponent: 0 });
  const [turn, setTurn] = useState(0);
  const [syncReady, setSyncReady] = useState(false);
  const incoming = relay ? WARDEN_ATTACKS[turn % WARDEN_ATTACKS.length] : undefined;
  const [selectedMove, setSelectedMove] = useState<number | null>(null);
  useEffect(() => () => { if (turnTimer.current) clearTimeout(turnTimer.current); if (reactionTimer.current) clearTimeout(reactionTimer.current); }, []);
  const chapter = getArenaChapter(battle.wins);

  const sceneRef = useRef<HTMLDivElement>(null);
  const logRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [battleLog]);

  function startBattle(opponentName: string) {
    const genome = useStore.getState().genome;
    battleSeed.current = genome ? seedForMath(`${companionSignature(genome).seed}|${opponentName}|${battle.wins + battle.losses}`) : null;
    const pType = relay ? 'Echo' : derivePlayerType(battle.energyShield);
    const pStats = relay ? { maxHp: 80, attack: 15, defense: 20, speed: 10 } : derivePlayerStats(vitals, battle.energyShield, battle.streak);
    const oStats = relay ? { maxHp: 115, attack: 12, defense: 16, speed: 12, type: "Prism" as const } : getOpponentStats(opponentName, battle.wins);

    if (turnTimer.current) clearTimeout(turnTimer.current);
    if (reactionTimer.current) clearTimeout(reactionTimer.current);
    turnLock.current = false;
    setMovement("shuffle");
    setResolving(false);
    setSelectedMove(null);
    setCue(relay ? { expression: "ready", description: "Your pet takes its place beside you." } : null);
    setTurn(0);
    setSyncReady(false);
    setOpponent(opponentName);
    setPlayerType(pType);
    setOpponentType(oStats.type);
    setPlayerHp(pStats.maxHp);
    setPlayerMaxHp(pStats.maxHp);
    setOpponentHp(oStats.maxHp);
    setOpponentMaxHp(oStats.maxHp);
    setPlayerAtk(pStats.attack);
    setPlayerDef(pStats.defense);
    setPlayerSpd(pStats.speed);
    setOpponentAtk(oStats.attack);
    setOpponentDef(oStats.defense);
    setOpponentSpd(oStats.speed);
    setPlayerStatus(null);
    setOpponentStatus(null);
    setPlayerMoves(relay ? RELAY_MOVES.map(({ name, power }) => ({ name, power, type: pType, accuracy: 100, pp: 1 })) : getPlayerMoves(pType));
    setOpponentMoves(getOpponentMoveset(opponentName));
    const lore = OPPONENT_LORE[opponentName];
    setBattleLog([
      `${chapter}`,
      lore ? `${lore.title}: ${lore.legend}` : `A wild ${opponentName} appeared!`,
      `Go, ${companionName}! [${pType}]`,
    ]);
    setPhase('battling');
  }

  const handleMoveSelect = useCallback((moveIndex: number) => {
    if (turnLock.current || phase !== 'battling') return;

    const chosenMove = playerMoves[moveIndex];
    if (!chosenMove || chosenMove.pp <= 0) return;
    const relayAction = relay ? RELAY_MOVES[moveIndex]?.name : undefined;
    if (relayAction === 'Sync' && !syncReady) return;
    const repeatedStrike = relayAction === 'Strike' && selectedMove === moveIndex;
    turnLock.current = true;
    setSelectedMove(moveIndex);

    // Decrement player PP
    if (!relay) {
      const updatedMoves = playerMoves.map((m, i) =>
        i === moveIndex ? { ...m, pp: m.pp - 1 } : m,
      );
      setPlayerMoves(updatedMoves);
    }

    const seed = battleSeed.current;
    let draw = turn * 12;
    const random = seed === null ? Math.random : () => sampleMath(seed, draw++);
    // Opponent picks a random move with PP > 0
    const availableOpp = opponentMoves.filter(m => m.pp > 0);
    const oppMove = incoming ?? (availableOpp.length > 0
      ? availableOpp[Math.floor(random() * availableOpp.length)]
      : opponentMoves[0]); // fallback (struggle)

    // Decrement opponent PP
    if (!relay) setOpponentMoves(prev =>
      prev.map(m => m.name === oppMove.name ? { ...m, pp: Math.max(0, m.pp - 1) } : m),
    );

    setResolving(true);
    if (relayAction) setCue({ ...battleExpressions[relayAction] });

    const outcome = executeTurn({
      random,
      playerName: companionName,
      playerHp,
      playerAtk,
      playerDef,
      playerSpd,
      playerType,
      playerStatus,
      playerMove: repeatedStrike ? { ...chosenMove, power: 10 } : chosenMove,
      relayAction,
      opponentName: opponent,
      opponentHp,
      opponentAtk,
      opponentDef,
      opponentSpd,
      opponentType,
      opponentStatus,
      opponentMove: oppMove,
    });

    // Reuse the sprite's authored poses. The engine result remains the only
    // authority: these local cues never spend PP or resolve another turn.
    const attackMovement: PetMovementPreset = chosenMove.power >= 80 ? 'dab' : 'walk';
    const responseMovement: PetMovementPreset = outcome.playerHpAfter < playerHp ? 'shuffle' : 'lotus';
    if (!reduceMotion) {
      const playerFirst = playerSpd >= opponentSpd;
      setMovement(playerFirst ? attackMovement : responseMovement);
      reactionTimer.current = setTimeout(() => {
        setMovement(playerFirst || outcome.playerHpAfter <= 0 ? responseMovement : attackMovement);
      }, 325);
    }
    setDamage({ player: Math.max(0, playerHp - outcome.playerHpAfter), opponent: Math.max(0, opponentHp - outcome.opponentHpAfter) });
    // Persist completed outcomes before cosmetic delays, including navigation away.
    if (outcome.battleOver && outcome.winner) {
      recordBattle(outcome.winner === 'player' ? 'win' : 'loss', opponent);
      if (outcome.winner === 'player') onWin?.(opponent);
    }
    // The existing engine resolves once. Presentation never computes outcomes.
    const completeTurn = () => {
      setBattleLog(prev => [...prev, '─────────', ...(repeatedStrike ? ['The Warden mirrored your repeated Strike.'] : []), ...outcome.messages]);
      setTurn(previous => previous + 1);
      if (relayAction === 'Guard' || relayAction === 'Sync') setSyncReady(relayAction === 'Guard');
      setPlayerHp(outcome.playerHpAfter);
      setOpponentHp(outcome.opponentHpAfter);
      setPlayerStatus(outcome.playerStatusAfter);
      setOpponentStatus(outcome.opponentStatusAfter);

      if (outcome.battleOver && outcome.winner) {
        const won = outcome.winner === 'player';
        setResultMsg(won
          ? `Victory! ${opponent} yielded to your resonance!`
          : `Defeated! ${opponent} was too strong — rest and return.`);
        if (relay) setCue(won
          ? { expression: "high-five", description: "Your pet turns back to you for a victory high five." }
          : { expression: "peace", description: "Your pet shakes it off and stays beside you." });
        setPhase('result');
      }

      if (relay && !outcome.battleOver) {
        if (relayAction === "Guard") setCue({ expression: "shimmer", description: "Your pet’s aura brightens. Sync is ready." });
        else if (relayAction === "Shift" && oppMove.name === "Mirror Beam") setCue({ expression: "cheer", description: "Your pet glances back. You both cleared the beam." });
        else if (outcome.playerHpAfter < playerHp) setCue({ expression: "wobbly", description: "Your pet recoils, then finds its balance." });
      }
      if (reactionTimer.current) clearTimeout(reactionTimer.current);
      setMovement(outcome.battleOver ? (outcome.winner === 'player' ? 'dance' : 'lotus') : 'shuffle');
      turnLock.current = false;
      setResolving(false);
    };
    if (reduceMotion) completeTurn();
    else turnTimer.current = setTimeout(completeTurn, 650);
  }, [phase, reduceMotion, companionName, playerMoves, opponentMoves, playerHp, playerAtk, playerDef, playerSpd, playerType, playerStatus, opponent, opponentHp, opponentAtk, opponentDef, opponentSpd, opponentType, opponentStatus, recordBattle, onWin, relay, syncReady, incoming, selectedMove, turn]);

  if (relay && phase === 'idle') {
    return <div className="living-world space-y-3">
      <div className="living-arena battle-scene relay-arena">
        <div className="battle-scene-copy space-y-2">
          <h3 className="text-lg font-bold text-white">Mirror Warden</h3>
          <p className="text-sm text-slate-200">Read the Warden’s signal, then choose your move.</p>
          <Button className="h-auto whitespace-normal" onClick={() => startBattle(MIRROR_WARDEN)}>Challenge the Warden</Button>
        </div>
        <BattlePortrait name={MIRROR_WARDEN} className="battle-stage-portrait mx-auto" />
      </div>
      <Button variant="ghost" onClick={onExit}>Return to cockpit</Button>
    </div>;
  }

  // ── Idle ──────────────────────────────────────────────────────────────────
  if (phase === 'idle') {
    const pType = derivePlayerType(battle.energyShield);
    return (
      <div ref={sceneRef} className="living-world space-y-4">
        {onExit && (
          <button
            onClick={onExit}
            className="flex items-center gap-1 text-xs text-zinc-400 hover:text-white transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            Return to field
          </button>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Swords className="w-5 h-5 text-pink-300" />
              Consciousness Arena
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">Turn-based duels — type match-ups, moves and status conditions.</p>
            <p className="text-[11px] text-indigo-300/80 mt-1">{chapter}</p>
          </div>
          <div className="text-xs text-zinc-400 text-right space-y-0.5">
            <p>W <span className="text-emerald-300 font-semibold">{battle.wins}</span> / L <span className="text-rose-300 font-semibold">{battle.losses}</span></p>
            <p>Streak <span className="text-amber-300 font-semibold">{battle.streak}</span></p>
          </div>
        </div>

        <div className="living-arena battle-scene">
          <LivingCompanion geometry movement="wave" />
          <div className="battle-scene-copy">
            <Button onClick={() => setPhase('opponentSelect')} className="h-auto gap-2 whitespace-normal">
              <Swords aria-hidden="true" className="size-4 shrink-0" />
              Enter Arena
            </Button>
          </div>
        </div>
        <GeometryArcadeLauncher scene={sceneRef} />
        <div className="rounded-2xl border border-slate-700 bg-slate-900/60 p-4 space-y-3">
          <div className="flex items-center gap-3">
            <ShieldHalf className="w-5 h-5 text-cyan-300 shrink-0" />
            <div>
              <p className="text-sm text-zinc-300">
                Energy Shield: <strong className="text-cyan-200">{Math.round(battle.energyShield)}%</strong>
              </p>
              <p className="text-xs text-zinc-400">Your type this battle: <TypeBadge type={pType} /></p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── Opponent Select ───────────────────────────────────────────────────────
  if (phase === 'opponentSelect') {
    return (
      <div className="living-world space-y-4">
        <div className="flex items-center gap-3">
          <button onClick={() => setPhase('idle')} aria-label="Back to arena" className="inline-flex min-w-11 items-center justify-center rounded-lg text-zinc-400 hover:text-white transition-colors">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h2 className="text-lg font-bold text-white">Choose Your Opponent</h2>
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {OPPONENTS.map(name => {
            const t = OPPONENT_TYPES[name] ?? 'Echo';
            const lore = OPPONENT_LORE[name];
            return (
              <button
                key={name}
                onClick={() => startBattle(name)}
                className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-950 text-left transition-colors hover:border-cyan-300/70"
              >
                <div className="w-full overflow-hidden border-b border-slate-700/60" style={{ background: `radial-gradient(ellipse at center, ${TYPE_COLORS[t]}32, transparent 78%)` }}>
                  <BattlePortrait name={name} className="mx-auto aspect-square w-full max-w-40 object-contain p-2 motion-safe:transition-transform motion-safe:group-hover:scale-105" />
                </div>
                <div className="w-full space-y-1.5 p-3">
                  <p className="break-words text-sm font-semibold text-white">{name}</p>
                  <TypeBadge type={t} />
                  {lore && <p className="text-xs leading-snug text-slate-300">
                    <strong className="font-medium text-slate-100">{lore.title}.</strong> {lore.legend}
                  </p>}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // ── Battle ────────────────────────────────────────────────────────────────
  if (phase === 'battling') {
    return (
      <div className="living-world space-y-3" aria-busy={resolving}>
        <p className="text-xs text-cyan-200" role="status">{resolving ? `${playerMoves[selectedMove ?? 0]?.name} · resolving turn…` : `${playerSpd >= opponentSpd ? companionName : opponent} moves first · Choose a move`}</p>
        <div className="grid gap-3 sm:grid-cols-2">
        {/* Opponent row */}
        <div className="rounded-xl border border-slate-700 bg-slate-900/60 p-3 space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="min-w-0 break-words text-sm font-bold text-white">{opponent}</span>
              <TypeBadge type={opponentType} />
            </div>
            {opponentStatus && (
              <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${STATUS_COLORS[opponentStatus]}`}>
                {opponentStatus}
              </span>
            )}
          </div>
          <HpBar hp={opponentHp} maxHp={opponentMaxHp} />
        </div>

        {/* Player row */}
        <div className="rounded-xl border border-slate-700 bg-slate-900/60 p-3 space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="min-w-0 break-words text-sm font-bold text-white">{companionName}</span>
              <TypeBadge type={playerType} />
            </div>
            {playerStatus && (
              <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${STATUS_COLORS[playerStatus]}`}>
                {playerStatus}
              </span>
            )}
          </div>
          <HpBar hp={playerHp} maxHp={playerMaxHp} />
        </div>

        </div>
        <div className={relay ? "living-arena battle-scene relay-arena" : "living-arena battle-scene"} data-warning={incoming?.name === "Mirror Beam" && !resolving} data-resolving={resolving} data-player-first={playerSpd >= opponentSpd} data-player-damaged={damage.player > 0} data-opponent-damaged={damage.opponent > 0}>
          <LivingCompanion geometry={!relay} movement={reduceMotion ? "idle" : movement} cue={relay ? cue : undefined} />
          {resolving && <div className="living-damage" aria-hidden="true"><span>{damage.player > 0 ? `−${damage.player} HP` : ''}</span><span>{damage.opponent > 0 ? `−${damage.opponent} HP` : ''}</span></div>}
          <figure className="living-rival" aria-label={`${opponent} ${opponentType} signal`}>
            <BattlePortrait name={opponent} className="battle-stage-portrait" />
            <figcaption>{opponent}</figcaption>
          </figure>
        </div>
        {incoming && !resolving && <p role="status" className="rounded-lg border border-rose-300/50 bg-rose-950/70 px-3 py-2 font-semibold text-rose-100">{incoming.name === 'Mirror Beam' ? 'Beam incoming · Shift to evade' : 'Wide pulse incoming · Guard to charge Sync'}</p>}
        {relay && !resolving && <p className="text-sm text-slate-200">
          Attack {turn % WARDEN_ATTACKS.length + 1} of {WARDEN_ATTACKS.length} in the repeating pattern: {WARDEN_ATTACKS.map(attack => attack.name).join(" → ")}.
        </p>}
        {relay && <p role="status" className="text-sm text-cyan-100">{cue?.description}</p>}
        {relay && !resolving && <Button variant="ghost" onClick={() => setCue(incoming?.name === "Mirror Beam"
          ? { expression: "focus", description: "Your pet tracks the narrow beam. Shift can clear its path." }
          : { expression: "ready", description: "Your pet braces for the wide pulse. Guard can charge Sync." })}>Read the Warden together</Button>}
        <p className="text-xs text-slate-300" aria-live="polite">{battleLog.filter(line => line !== '─────────').slice(-1)[0]}</p>
        <details><summary>Battle history &amp; type guide</summary>
          <p className="text-xs text-slate-300 pb-2">Type affects damage. Move uses (PP) are spent once per turn. Status effects and effectiveness appear in the history.</p>
        {/* Battle log */}
        <div
          ref={logRef}
          className="rounded-xl border border-slate-800 bg-zinc-950/80 p-3 h-28 overflow-y-auto space-y-0.5 font-mono"
        >
          {battleLog.map((line, i) => (
            <p key={i} className={`text-xs ${line === '─────────' ? 'text-zinc-700' : 'text-zinc-300'}`}>
              {line === '─────────' ? line : `> ${line}`}
            </p>
          ))}
        </div>

        </details>

        {/* Move buttons */}
        <div className="grid grid-cols-2 gap-2">
          {playerMoves.map((move, i) => (
            <button
              key={i}
              aria-pressed={selectedMove === i}
              title={move.pp <= 0 ? "No uses remaining" : `${move.accuracy}% accuracy`}
              onClick={() => handleMoveSelect(i)}
              disabled={resolving || move.pp <= 0 || (relay && move.name === 'Sync' && !syncReady)}
              className="living-move rounded-xl border border-slate-700 bg-slate-900/60 p-3 text-left hover:bg-slate-800/60 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
            >
              <div className="mb-1 flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-white">{move.name}</span>
                <Zap className="w-3 h-3 shrink-0" style={{ color: TYPE_COLORS[move.type] }} />
              </div>
              {relay ? <p className="text-xs text-slate-300">{RELAY_MOVES[i]?.description}</p> : <>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span
                  className="text-xs px-1.5 py-0.5 rounded font-bold"
                  style={{ backgroundColor: TYPE_COLORS[move.type] + '22', color: TYPE_COLORS[move.type] }}
                >
                  {move.type}
                </span>
                <span className="text-xs text-zinc-300">{move.power} power · {getTypeEffectiveness(move.type, opponentType)}×</span>
                <span className="text-xs text-zinc-300 ml-auto">PP {move.pp}</span>
              </div>
              <p className="mt-2 text-xs text-slate-300">{move.pp <= 0 ? 'No uses remaining' : `${move.accuracy}% accuracy${move.statusEffect ? ` · ${Math.round((move.statusChance ?? 0) * 100)}% ${move.statusEffect}` : ''}`}</p></>}
            </button>
          ))}
        </div>

        <button
          disabled={resolving}
          onClick={() => relay ? onExit?.() : setPhase('idle')}
          className="text-xs text-zinc-400 hover:text-zinc-400 transition-colors w-full text-center"
        >
          Forfeit
        </button>
      </div>
    );
  }

  // ── Result ────────────────────────────────────────────────────────────────
  return (
    <div ref={sceneRef} className="living-world space-y-4 text-center py-4">
      <div className={`text-2xl font-bold ${resultMsg.startsWith('Victory') ? 'text-emerald-300' : 'text-rose-300'}`}>
        {resultMsg.startsWith('Victory') ? <><VisualCue symbol="🏆" /> Victory!</> : <><VisualCue symbol="💀" /> Defeated</>}
      </div>
      <div className={relay ? "living-arena battle-scene relay-arena" : "living-arena battle-scene"} data-celebrate={resultMsg.startsWith("Victory")}><LivingCompanion geometry={!relay} movement={reduceMotion ? "idle" : movement} cue={relay ? cue : undefined} /><p className="battle-scene-copy text-sm text-cyan-100">{resultMsg.startsWith('Victory') ? 'Challenge complete.' : 'Rest, care and try again.'}</p></div>
      <p className="text-sm text-zinc-400" role="status">{resultMsg}</p>
      {relay && <p className="text-sm text-cyan-100" role="status">{cue?.description}</p>}
      {relay && resultMsg.startsWith("Victory") && <Button variant="ghost" onClick={() => setCue({
        expression: "high-five", description: "Your pet gives you another victory high five.",
      })}>Victory high five</Button>}
      {!relay && <GeometryArcadeLauncher scene={sceneRef} />}
      <div className="flex flex-wrap justify-center gap-3 pt-2">
        <Button onClick={() => startBattle(opponent)} variant="outline" className="gap-2">
          <Swords className="w-4 h-4" />
          Rematch
        </Button>
        {!relay && <Button onClick={() => setPhase('opponentSelect')} className="gap-2">New Opponent</Button>}
      </div>
      {!relay && <button
        onClick={() => setPhase('idle')}
        className="text-xs text-zinc-600 hover:text-zinc-400 transition-colors block mx-auto"
      >
        Back to Arena
      </button>}
      {onExit && (
        <button
          onClick={onExit}
          className="text-xs text-cyan-400 hover:text-cyan-300 transition-colors block mx-auto"
        >
          Return to field
        </button>
      )}
    </div>
  );
}
