import { getState } from "../decks/store";

// Sounds are made in the browser, so there are no audio files to load.
let audio: AudioContext | null = null;
const context = () => { audio ??= new AudioContext(); void audio.resume(); return audio; };

function note(pitch: number, after: number, length: number, volume: number, to?: AudioNode) {
  const a = context(), tone = a.createOscillator(), gain = a.createGain(), at = a.currentTime + after;
  tone.frequency.value = pitch;
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.linearRampToValueAtTime(volume, at + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  tone.connect(gain).connect(to ?? a.destination);
  tone.start(at);
  tone.stop(at + length);
}

/** Gets sound ready during a tap, so it can play later on its own. */
export const wakeSound = () => { context(); };

/** One short round of beeps, when a focus session changes between study and break. */
export function chime() {
  const { sounds, haptics, quiet } = getState().settings;
  if (quiet) return;
  if (haptics) navigator.vibrate?.([200, 100, 200]);
  if (sounds) for (let i = 0; i < 6; i++) note(i % 3 === 2 ? 1318 : 1046, i * 0.22 + (i > 2 ? 0.4 : 0), 0.18, 0.3);
}

const RING = 20, EVERY = 1.25;
/**
 * The timer's beep: three short ones, over and over for 20 seconds. They're all planned
 * on the sound clock at once, because a hidden tab is too slow to play them one by one.
 * Returns a way to stop it, or nothing when sound is off.
 */
export function ring(onEnd: () => void) {
  const { sounds, haptics, quiet } = getState().settings;
  if (haptics && !quiet) navigator.vibrate?.([200, 100, 200, 100, 200]);
  if (!sounds || quiet) return undefined;
  const a = context(), out = a.createGain();
  out.connect(a.destination);
  for (let at = 0; at < RING; at += EVERY) for (const i of [0, 1, 2]) note(1046, at + i * 0.2, 0.15, 0.3, out);
  const timer = setTimeout(onEnd, RING * 1000);
  return () => { clearTimeout(timer); out.disconnect(); };
}

const tunes = { right: [660, 880], wrong: [300, 240], done: [523, 659, 784, 1047], poke: [494, 740] };

export function react(kind: keyof typeof tunes) {
  const { sounds, haptics, quiet } = getState().settings;
  if (quiet) return;
  if (sounds) tunes[kind].forEach((pitch, i) => note(pitch, i * 0.11, 0.35, 0.12));
  if (haptics) navigator.vibrate?.(kind === "wrong" ? [30, 50, 30] : 20);
}
