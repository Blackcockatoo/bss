import { canonicalControls, visualGenome } from "./mathematics";

export function handshakeScore(first: string, second: string, transcript: string) {
  const voices = [first, second].sort().map((fingerprint) => canonicalControls(visualGenome(fingerprint)));
  const shared = canonicalControls(visualGenome(transcript));
  const root = 146.83 * 2 ** (shared.colour / 12);
  const motif = voices.flatMap((voice, index) => {
    const offset = index * 0.21;
    const pitch = root * 2 ** ((voice.colour - 3) / 12);
    return [
      { frequency: pitch, start: offset, duration: 0.55, level: 0.033 },
      { frequency: pitch * (1.5 + (voice.frequency - 2) / 48), start: offset + 0.12, duration: 0.54, level: 0.022 },
    ];
  });
  const resolution = [1, 1.25, 1.5].map((ratio, index) => ({
    frequency: root * ratio, start: 0.74 + index * 0.035, duration: 0.73, level: 0.023,
  }));
  return [...motif, ...resolution];
}
