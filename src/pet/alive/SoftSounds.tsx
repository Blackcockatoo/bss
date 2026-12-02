import { Volume2, VolumeX } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Director } from "./director";
import { makeSoftSound, SOFT_SOUNDS, type SoftSound } from "./softSoundTextures";

const sounds: SoftSound[] = ["tap", "brush", "purr"];
const buttonClass = "inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-600 px-3 text-sm text-slate-100 hover:border-cyan-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300";

export function SoftSounds({ director }: { director: Pick<Director, "play"> }) {
  const [soundOn, setSoundOn] = useState(false);
  const [status, setStatus] = useState("");
  const audio = useRef<AudioContext | null>(null);
  const playing = useRef<{ source: AudioBufferSourceNode; gain: GainNode } | null>(null);
  const buffers = useRef(new Map<SoftSound, AudioBuffer>());
  const request = useRef(0);

  const stop = useCallback(() => {
    request.current++;
    const clip = playing.current;
    const context = audio.current;
    playing.current = null;
    if (!clip || !context) return;
    const now = context.currentTime;
    clip.gain.gain.setValueAtTime(1, now);
    clip.gain.gain.linearRampToValueAtTime(0, now + 0.025);
    clip.source.stop(now + 0.025);
  }, []);

  useEffect(() => {
    const cachedBuffers = buffers.current;
    const onVisibility = () => { if (document.hidden) stop(); };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      stop();
      const context = audio.current;
      audio.current = null;
      cachedBuffers.clear();
      if (context && context.state !== "closed") void context.close().catch(() => {});
    };
  }, [stop]);

  async function play(sound: SoftSound) {
    const texture = SOFT_SOUNDS[sound];
    const reacted = director.play(texture.expression, {
      source: "touch",
      intensity: 0.55,
      record: false,
    });
    setStatus(reacted ? texture.response : "");
    if (!soundOn || document.hidden) return;

    stop();
    const latest = request.current;
    try {
      const context = audio.current ??= new AudioContext();
      if (context.state !== "running") await context.resume();
      if (latest !== request.current || document.hidden) return;
      const buffer = buffers.current.get(sound) ?? makeSoftSound(context, sound);
      buffers.current.set(sound, buffer);
      const source = context.createBufferSource();
      const gain = context.createGain();
      source.buffer = buffer;
      source.connect(gain).connect(context.destination);
      source.onended = () => {
        source.disconnect();
        gain.disconnect();
        if (playing.current?.source === source) playing.current = null;
      };
      source.start();
      playing.current = { source, gain };
    } catch {
      if (latest !== request.current) return;
      setSoundOn(false);
      setStatus("Sound is unavailable. You can still try the pet reactions.");
    }
  }

  return (
    <details className="mx-3 mb-2 rounded-xl border border-slate-700 bg-slate-950/70 px-3"
      onToggle={event => { if (!event.currentTarget.open) stop(); }}>
      <summary className="flex min-h-11 cursor-pointer items-center gap-2 font-semibold text-cyan-100">
        <Volume2 className="size-4" aria-hidden="true" /> Soft Sounds
      </summary>
      <div className="flex flex-wrap gap-2 pb-2" role="group" aria-label="Soft Sounds">
        <button type="button" className={buttonClass} aria-pressed={soundOn} onClick={() => {
          if (soundOn) stop();
          setSoundOn(!soundOn);
          setStatus("");
        }}>
          {soundOn ? <Volume2 className="size-4" aria-hidden="true" /> : <VolumeX className="size-4" aria-hidden="true" />}
          Sound <span aria-hidden="true">{soundOn ? "on" : "off"}</span>
        </button>
        {sounds.map(sound => (
          <button type="button" key={sound} className={buttonClass} onClick={() => void play(sound)}>
            {SOFT_SOUNDS[sound].label}
          </button>
        ))}
      </div>
      <p role="status" className="text-sm text-slate-200 empty:hidden pb-2">{status}</p>
    </details>
  );
}
