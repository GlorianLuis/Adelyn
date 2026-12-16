import { getState } from "../decks/store";

// Sounds and music are made in the browser, so there are no audio files to load.
let audio: AudioContext | null = null;
const context = () => { audio ??= new AudioContext(); void audio.resume(); return audio; };

function note(pitch: number, after: number, length: number, volume: number, rise = 0.02) {
  const a = context(), tone = a.createOscillator(), gain = a.createGain(), at = a.currentTime + after;
  tone.frequency.value = pitch;
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.linearRampToValueAtTime(volume, at + rise);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  tone.connect(gain).connect(a.destination);
  tone.start(at);
  tone.stop(at + length);
}

const tunes = { right: [660, 880], wrong: [300, 240], done: [523, 659, 784, 1047], poke: [494, 740] };

export function react(kind: keyof typeof tunes) {
  const { sounds, haptics, quiet } = getState().settings;
  if (quiet) return;
  if (sounds) tunes[kind].forEach((pitch, i) => note(pitch, i * 0.11, 0.35, 0.12));
  if (haptics) navigator.vibrate?.(kind === "wrong" ? [30, 50, 30] : 20);
}

let timer: ReturnType<typeof setInterval> | undefined;
const chords = [[262, 330, 392], [220, 262, 330], [175, 262, 349], [196, 294, 392]];

/** Soft background chords. Browsers only allow this after a tap. */
export function playMusic(on: boolean) {
  clearInterval(timer);
  if (!on) return;
  let step = 0;
  const play = () => { if (!document.hidden) chords[step++ % chords.length].forEach((pitch) => note(pitch, 0, 6, 0.025, 1.5)); };
  play();
  timer = setInterval(play, 5000);
}
