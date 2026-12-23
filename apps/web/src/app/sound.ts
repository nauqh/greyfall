import { useEffect, useRef } from "react";

// Every file is in public/audio, sorted by where it is heard and named for what it does; public/audio/CREDITS.md gives each one's source and license.
const sfx = (name: string): string => `/audio/${name}.ogg`;
const set = (name: string, n: number): string[] => Array.from({ length: n }, (_, i) => sfx(`${name}-${i + 1}`));
export const CLICK = "/audio/ui/click.flac";
export const COINS = set("items/coins", 2);
export const LEATHER = sfx("items/leather");
export const LATCH = sfx("items/latch");
export const UNSHEATHE = sfx("items/unsheathe");
export const WHET = sfx("items/whet");
export const ONWARD = sfx("world/onward");
export const ARRIVE = sfx("world/arrive");
export const PAGE = sfx("ui/page");
export const SACK = sfx("ui/sack");
// One per step of the combo, the third the finisher's heavier stroke.
export const SWING = set("combat/swing", 3);
export const HIT = set("combat/hit", 2);
export const BLOCK = sfx("combat/block");
export const HURT = sfx("combat/hurt");
export const GUARD = sfx("combat/guard");
export const GUARD_BREAK = sfx("combat/guard-break");
export const FALL = sfx("combat/fall");
export const BONES = set("combat/bones", 3);
export const CLASH = set("world/clash", 2);
export const STEP = sfx("world/step");
export const DASH = sfx("world/dash");
export const HERALD = sfx("ui/herald");
export const GLASS = set("items/glass", 3);
export const ERROR = sfx("ui/error");
export const CONFIRM = sfx("ui/confirm");
export const CRACKLE = sfx("world/crackle");
export const LIT = sfx("world/lit");
export const TROLL_GROWL = sfx("troll/growl");
export const TROLL_FALL = sfx("troll/fall");
export const TROLL_LAND = sfx("troll/land");
export const TROLL_ROAR = sfx("troll/roar");
export const TROLL_TELL: Partial<Record<string, string>> = { slam: sfx("troll/tell-slam"), late: sfx("troll/tell-slam"), sweep: sfx("troll/tell-sweep"), charge: sfx("troll/tell-charge"), toss: sfx("troll/tell-toss") };
export const TROLL_SLAM = sfx("troll/slam");
export const TROLL_CHARGE = sfx("troll/charge");
export const TROLL_ROCK = sfx("troll/rock");
export const TROLL_DAZED = sfx("troll/dazed");
export const TROLL_STEP = sfx("troll/step");
export const HUM = { low: set("voice/low", 8), high: set("voice/high", 12) };
export const BOSS_MUSIC = sfx("music/boss");
export const LANDING_MUSIC = "/audio/music/ocean.mp3";

export type Channel = "music" | "sfx";
const channel = (src: string): Channel => (src.includes("/music/") ? "music" : "sfx");
const LEVELS = "greyfall.sound";
// The defaults play the mix as made, the music shown under the effects as it is heard (some 8 dB, measured in LUFS),
// both with room to go up.
export const DEFAULT_LEVELS: Readonly<Record<Channel, number>> = { music: 0.3, sfx: 0.5 };
const level: Record<Channel, number> = { ...DEFAULT_LEVELS };
try {
  Object.assign(level, JSON.parse(localStorage.getItem(LEVELS) ?? "{}"));
} catch {}

// Mouse presses unlock audio on pointerdown, but touch and pen need pointerup.
const unlockEvents = ["keydown", "pointerdown", "pointerup"] as const;

// Each channel through its own Web Audio gain, which unlike an element's volume can go past full.
let ctx: AudioContext | undefined;
const buses: Partial<Record<Channel, GainNode>> = {};
const busGain = (ch: Channel): number => level[ch] / DEFAULT_LEVELS[ch];
function route(a: HTMLAudioElement, ch: Channel): void {
  try {
    if (!ctx) {
      const c = (ctx = new AudioContext());
      // Made before any touch it starts suspended, and everything routed through it is silent till it resumes.
      const wake = (): void => void c.resume();
      for (const event of unlockEvents) window.addEventListener(event, wake, true);
    }
    let bus = buses[ch];
    if (!bus) {
      bus = buses[ch] = ctx.createGain();
      bus.gain.value = busGain(ch);
      bus.connect(ctx.destination);
    }
    ctx.createMediaElementSource(a).connect(bus);
  } catch {}
}

/** The music and sound effect levels, 0 to 1, as the player set them. */
export const levels = (): Record<Channel, number> => ({ ...level });

export function setLevel(ch: Channel, v: number): void {
  level[ch] = v;
  try {
    localStorage.setItem(LEVELS, JSON.stringify(level));
  } catch {}
  const bus = buses[ch];
  if (bus) bus.gain.value = busGain(ch);
}

const sounds = new Map<string, HTMLAudioElement>();
let pressed = -Infinity;

/** Plays `src`, or one of a set at random so repeats do not drone; `rate` quickens it and raises its pitch together. */
export function play(src: string | readonly string[], volume = 1, rate = 1): void {
  const one = typeof src === "string" ? src : src[Math.floor(Math.random() * src.length)]!;
  let a = sounds.get(one);
  if (!a) {
    sounds.set(one, (a = new Audio(one)));
    route(a, channel(one));
  }
  a.volume = volume;
  a.preservesPitch = false;
  a.playbackRate = rate;
  a.currentTime = 0;
  void a.play().catch(() => {});
}

/** Plays `src` round and round, rising from silence over `riseMs`; the returned stop fades it out over `fadeMs`. */
export function loop(src: string, volume = 1, fadeMs = 500, riseMs = 0): () => void {
  const a = new Audio(src);
  route(a, channel(src));
  a.loop = true;
  let base = riseMs ? 0 : volume;
  let stopped = false;
  let timer: ReturnType<typeof setInterval> | undefined;
  const mix = (): void => void (a.volume = base);
  const ramp = (to: number, ms: number, done?: () => void): void => {
    clearInterval(timer);
    const step = (to - base) / Math.max(1, ms / 50);
    timer = setInterval(() => {
      base = step > 0 ? Math.min(to, base + step) : Math.max(to, base + step);
      mix();
      if (base === to) (clearInterval(timer), done?.());
    }, 50);
  };
  mix();
  // A browser holds sound back until the page is touched: failing that, the first key or click starts it.
  const start = (): void =>
    void a.play().then(() => {
      unhook();
      if (stopped) a.pause();
      else if (riseMs) ramp(volume, riseMs);
    }, () => {});
  const unhook = (): void => {
    for (const event of unlockEvents) window.removeEventListener(event, start, true);
  };
  for (const event of unlockEvents) window.addEventListener(event, start, true);
  start();
  return () => {
    stopped = true;
    unhook();
    ramp(0, fadeMs, () => a.pause());
  };
}

/** One wave: noise that opens up to its height and draws back, over `ms` and a tail. Made here, there being no file of water. */
export function swell(ms: number, volume = 0.22): void {
  // No context yet means nothing has sounded, so the page is still untouched and silent.
  if (!ctx || ctx.state !== "running") return;
  const [t, s] = [ctx.currentTime, ms / 1000];
  const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const from = new AudioBufferSourceNode(ctx, { buffer: noise, loop: true });
  const tone = new BiquadFilterNode(ctx, { type: "lowpass", frequency: 180, Q: 0.4 });
  tone.frequency.exponentialRampToValueAtTime(1500, t + s * 0.6);
  tone.frequency.exponentialRampToValueAtTime(220, t + s * 1.5);
  const loud = new GainNode(ctx, { gain: 0.0001 });
  loud.gain.exponentialRampToValueAtTime(volume * busGain("sfx") + 0.0001, t + s * 0.6);
  loud.gain.exponentialRampToValueAtTime(0.0001, t + s * 1.5);
  from.connect(tone).connect(loud).connect(ctx.destination);
  from.start(t);
  from.stop(t + s * 1.5);
}

/** Marks a press, so a menu row it moves to does not tick over the click. */
export function press(): void {
  pressed = performance.now();
}

/** Ticks when a menu's highlighted row moves by hover or keys: not on opening, closing or a click. */
export function useTick(pick: number | null): void {
  const last = useRef(pick);
  useEffect(() => {
    const was = last.current;
    last.current = pick;
    if (was !== null && pick !== null && was !== pick && performance.now() - pressed > 250) play(CLICK);
  }, [pick]);
}
