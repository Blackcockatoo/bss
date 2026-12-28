"use client";

import { useState, useSyncExternalStore } from "react";
import type { Director } from "./director";
import { SOCIAL_START, socialStyle, type SocialAction } from "./social";

const actions: readonly { id: SocialAction; label: string }[] = [
  { id: "hello", label: "Say hello" }, { id: "play", label: "Invite play" },
  { id: "discover", label: "Discover together" }, { id: "quiet", label: "Quiet moment" },
  { id: "space", label: "Give space" },
];
const server = () => SOCIAL_START;
const button = "min-h-11 rounded-lg border border-slate-600 bg-slate-900/70 px-3 py-2 text-sm text-slate-100 hover:border-cyan-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300 disabled:opacity-50";

/** Discrete social state, not frame state: this panel never renders at animation frequency. */
export function SocialPlay({ director, disabled }: { director: Director; disabled: boolean }) {
  const state = useSyncExternalStore(director.subscribeSocial, director.getSocial, server);
  const [notice, setNotice] = useState<{ turn: number; text: string } | null>(null);
  const message = notice?.turn === state.turns ? notice.text : "";
  return (
    <section aria-label="Social play" className="mx-3 my-2 min-w-0 rounded-xl border border-slate-700 bg-slate-950/80 p-3 text-slate-100" data-social-play>
      <div className="flex flex-wrap items-center justify-between gap-1">
        <h2 className="text-sm font-semibold text-cyan-100">Social play</h2>
        <span className="text-xs text-slate-300">{socialStyle(director.personality)} temperament</span>
      </div>
      <p className="mt-1 text-sm text-slate-200" role="status" aria-atomic="true">
        {disabled ? "Social play is resting for now." : message || state.description}
      </p>
      {state.offer && !disabled && !message && <p className="mt-1 text-xs text-cyan-100">
        Try next: {actions.find(action => action.id === state.offer)?.label}. Or do something else.
      </p>}
      <div role="group" aria-label="Ways to interact" className="mt-2 flex flex-wrap gap-2">
        {actions.map(action => <button key={action.id} type="button" className={button + (state.offer === action.id && !disabled ? " border-cyan-300" : "")}
          disabled={disabled} onClick={() => {
            setNotice(director.socialAction(action.id) ? null : { turn: state.turns, text: "Your companion is settling. Try again when ready." });
          }}>{action.label}</button>)}
        <button type="button" className="min-h-11 rounded px-2 text-xs text-slate-300 underline underline-offset-4 focus-visible:outline focus-visible:outline-2"
          onClick={() => { director.resetSocial(); setNotice(null); }}>Reset session</button>
      </div>
      <p className="mt-2 text-xs text-slate-400">This play session is temporary and stays on this device.</p>
    </section>
  );
}
