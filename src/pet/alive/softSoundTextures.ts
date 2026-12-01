export const SOFT_SOUNDS = {
  tap: { label: "Shell taps", expression: "curious", duration: 0.55, response: "Your pet perks up." },
  brush: { label: "Soft brush", expression: "peace", duration: 1.05, response: "Your pet relaxes." },
  purr: { label: "Little purr", expression: "sleepy", duration: 1.8, response: "Your pet gets drowsy." },
} as const;

export type SoftSound = keyof typeof SOFT_SOUNDS;
const TAU = 2 * Math.PI;

/** Synthesise a short, stereo texture locally. The envelope keeps the ends quiet. */
export function makeSoftSound(context: AudioContext, sound: SoftSound) {
  const { duration } = SOFT_SOUNDS[sound];
  const sampleRate = context.sampleRate;
  const buffer = context.createBuffer(2, Math.ceil(duration * sampleRate), sampleRate);
  const left = buffer.getChannelData(0);
  const right = buffer.getChannelData(1);
  const noiseMix = 1 - Math.exp(-TAU * 430 / sampleRate);
  let noise = 0;

  for (let i = 0; i < buffer.length; i++) {
    const time = i / sampleRate;
    const fade = Math.min(1, time / 0.025, (duration - time) / 0.08);
    let sample: number;
    let pan: number;
    if (sound === "tap") {
      const second = time >= 0.26;
      const age = second ? time - 0.26 : time;
      const pitch = second ? 370 : 310;
      sample = 0.11 * Math.min(1, age / 0.008) * Math.exp(-age * 26) *
        (Math.sin(TAU * pitch * age) + 0.24 * Math.sin(TAU * pitch * 2.3 * age));
      pan = second ? 0.58 : 0.42;
    } else if (sound === "brush") {
      noise += noiseMix * (2 * Math.random() - 1 - noise);
      const sweep = Math.sin(Math.PI * time / duration) ** 2;
      sample = 0.22 * noise * sweep * (0.72 + 0.28 * Math.sin(TAU * 3 * time));
      pan = 0.24 + 0.52 * time / duration;
    } else {
      const ripple = 0.64 + 0.36 * Math.sin(TAU * 23 * time);
      sample = 0.062 * Math.sin(Math.PI * time / duration) * ripple *
        (Math.sin(TAU * 96 * time) + 0.34 * Math.sin(TAU * 192 * time));
      pan = 0.5;
    }
    left[i] = sample * fade * Math.sqrt(1 - pan);
    right[i] = sample * fade * Math.sqrt(pan);
  }
  return buffer;
}
