"use client";

import { clearJourney, journeyStorage } from "../../shared/journey";
import { CloudSync } from "./CloudSync";
import { AREAS, BEASTS, cavernDepth, EPILOGUE, GIFTS, NO_LEVELS, SPIRIT, heading, heroLevel, taskOn, type AreaId, type Levels, type Voice } from "@greyfall/engine";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

import type { AtlasApi, AtlasHooks, BandView, BoardView, BossView, Departure, DevState, MenuView, SackView, Say, Vitals } from "../../game/AtlasScene";
import { Veil, useVeilExit } from "../../game/Veil";
import { foldDone } from "../Fold";
import { sackItem } from "../../game/goods";
import { readyTrial, trialOf, type Trial } from "../../game/trials";
import { Chooser } from "../boss/Chooser";
import { AVATARS, packUrl } from "../../game/art";
import { GameCanvas } from "../../game/GameCanvas";
import { usePad } from "../../game/pad";
import { Board } from "./Board";
import { DevPanel, type DevScreen } from "./DevPanel";
import { LevelUp, STATS } from "./LevelUp";
import { RestPanel } from "./RestPanel";
import { KeyHints, SidePanel } from "./SidePanel";
import { Reckoning, type ReckoningRow } from "./Reckoning";
import "../settings/settings.css";
import { Creation } from "./Creation";
import { Prologue } from "./ProloguePlayer";
import { Pack } from "./Pack";
import { Shop } from "./Shop";
import { QuestMap } from "./QuestMap";
import { trackedQuest, useQuestNotes } from "./Quests";
import { StatIcon } from "./statIcons";
import { LandBanner, PROVING_FIRE, TravelMap, TravelPane, ingleWay, restAt, type Fire } from "./TravelMap";
import { ARRIVE, CLICK, ERROR, HUM, loop, play, SACK } from "../sound";


/** The HUD shown or hidden with the V key, remembered on this browser. */
export function useHud(off = false): [boolean, () => void] {
  const [shown, setShown] = useState(true);
  useEffect(() => {
    try {
      if (localStorage.getItem("greyfall.hud") === "hidden") setShown(false);
    } catch {}
  }, []);
  const toggle = (): void =>
    setShown((s) => {
      try {
        localStorage.setItem("greyfall.hud", s ? "hidden" : "shown");
      } catch {}
      return !s;
    });
  useEffect(() => {
    if (off) return;
    const key = (e: KeyboardEvent): void => {
      if (e.key.toLowerCase() === "v" && !(e.target instanceof HTMLInputElement)) toggle();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [off]);
  return [shown, toggle];
}

/** A one-way drop is warned of once, on this browser; the warning is a convenience, so a blocked store just warns again. */
function warned(name: string): boolean {
  try {
    return localStorage.getItem(`greyfall.dropped.${name}`) === "1";
  } catch {
    return false;
  }
}

function markWarned(name: string): void {
  try {
    localStorage.setItem(`greyfall.dropped.${name}`, "1");
  } catch {}
}


/** Where a fight called up in the journey goes back to; unset for one begun at /boss. */
const FROM_INGLE = "greyfall.fromIngle";
const trialPath = (trial: Trial): string => (trial === "hub" ? "/boss" : `/boss?fight=${trial}`);

/** One area's own map, the camera kept inside it; its exits cross to the next without leaving the page. */
export function AreaView({ area: first, devRoute = false, trial: firstTrial }: { area: AreaId; devRoute?: boolean; trial?: Trial }) {
  const router = useRouter();
  const exit = useVeilExit();
  const base = devRoute ? "/atlas/dev" : "/atlas";
  const [area, setArea] = useState(first);
  /** The boss playtest: which fight, or its hub, is on; and whether its boss has just fallen. */
  const [trial, setTrial] = useState(firstTrial);
  const [won, setWon] = useState(false);
  /** The foes a standing stone calls up, while its chooser is open. */
  const [choosing, setChoosing] = useState<readonly Trial[] | null>(null);
  // The name up out of the dark: the area's as you arrive, a quarter's as you walk into it.
  // `gold`: the scene's own word (a bonfire lit, a boss fallen, a thing gained), not a place.
  const [reveal, setReveal] = useState<{ text: string; gold?: boolean } | null>(null);
  /** A scene under the black bars, with the name of a boss met in it. */
  const [cinema, setCinema] = useState<{ name?: string } | null>(null);
  const [reckoning, setReckoning] = useState<ReckoningRow | null>(null);
  useEffect(() => {
    if (reveal && !reveal.gold) play(ARRIVE, 0.7);
  }, [reveal]);
  const [travel, setTravel] = useState<(Departure & { phase: "cover" | "hold" | "uncover" }) | null>(null);
  const [warn, setWarn] = useState<Departure | null>(null);
  // New game asked for, waiting on its yes; `create` is the dev panel's new hero.
  const [wipe, setWipe] = useState<{ create: boolean } | null>(null);
  const [say, setSay] = useState<Say | null>(null);
  const typing = useRef<(() => boolean) | null>(null);
  const [near, setNear] = useState<string | null>(null);
  const [nearMore, setNearMore] = useState(false);
  const [flasks, setFlasks] = useState<{ n: number; most: number } | null>(null);
  const [vitals, setVitals] = useState<Vitals | null>(null);
  const [gold, setGold] = useState<number | null>(null);
  const [boss, setBoss] = useState<BossView | null>(null);
  const [band, setBand] = useState<BandView | null>(null);
  const [menu, setMenu] = useState<MenuView | null>(null);
  const [board, setBoard] = useState<BoardView | null>(null);
  const [sack, setSack] = useState<SackView | null>(null);
  // Died: the words, then the dark, then waking at the bonfire in this area.
  const [died, setDied] = useState<AreaId | null>(null);
  // Sat at a bonfire after a rest: its name, the option picked, the level up or travel screen if one is open, the points
  // held on the level up till Accept, and when a level was last bought.
  const [fire, setFire] = useState<{
    name: string;
    pick: number;
    screen?: "level" | "travel";
    held?: Levels;
    bought?: { stat: keyof Levels; at: number };
  } | null>(null);
  // The map, set aside for the bonfire's travel list and opened only from the dev panel, over the area paused behind it.
  const [atlas, setAtlas] = useState(false);
  // The class, gift and name, once per game, first of all over a Landing paused behind it.
  const [picking, setPicking] = useState(false);
  // The opening cutscene, on the creation screen's black once the captain is made.
  const [prologue, setPrologue] = useState(false);
  // The closing cutscene once the Warlord falls; the world is walked on after it.
  const [ending, setEnding] = useState(false);
  // The camera's flight in after the prologue, the HUD away until it lands.
  const [intro, setIntro] = useState(false);
  // Just landed from that flight: the HUD comes up a piece at a time, after the area's name.
  const [arrive, setArrive] = useState(false);
  // The scene is up and its veil lifted: until then a skipped prologue holds its page over it.
  const [sceneUp, setSceneUp] = useState(false);
  // The field menu (the sack and the quests) open over the paused world; on the dev route, the questline board instead.
  const [packOpen, setPackOpen] = useState(false);
  const [questOpen, setQuestOpen] = useState(false);
  // The quest picked to track, kept on this browser; the compass follows the first open one until one is picked, "" none.
  const [trackSaved, setTrackSaved] = useState<string | null>(() => {
    try {
      return journeyStorage().getItem("greyfall.tracked");
    } catch {
      return null;
    }
  });
  const drawer = packOpen || questOpen;
  const [devState, setDevState] = useState<DevState | null>(null);
  // The dev route plays as the game does until the backquote turns the free camera on.
  const devView = devRoute && !!devState?.free;
  // The cursor shows while the mouse moves and hides 1.5s after it rests; toggled on the element, not through a render.
  const stage = useRef<HTMLElement>(null);
  useEffect(() => {
    let rest = 0;
    const moved = (): void => {
      stage.current?.classList.remove("noMouse");
      clearTimeout(rest);
      rest = window.setTimeout(() => stage.current?.classList.add("noMouse"), 1500);
    };
    window.addEventListener("mousemove", moved);
    return () => (clearTimeout(rest), window.removeEventListener("mousemove", moved));
  }, []);
  const api = useRef<AtlasApi | null>(null);
  // Read fresh each render: the HUD redraws often enough to catch a quest done. Told to the scene again on each crossing.
  const tracked = vitals && !trial ? trackedQuest(trackSaved) : null;
  const heads = tracked ? heading(tracked) : null;
  // Under the minimap only the task it is on shows; one just done stays a moment, struck through, then goes.
  const on = tracked ? taskOn(tracked.tasks) : -1;
  const wasOn = useRef<{ quest?: string; on: number }>({ on: -1 });
  const [crossed, setCrossed] = useState<{ quest: string; task: number } | null>(null);
  useEffect(() => {
    const was = wasOn.current;
    if (tracked && was.quest === tracked.quest.id && was.on >= 0 && on > was.on) setCrossed({ quest: tracked.quest.id, task: was.on });
    wasOn.current = { quest: tracked?.quest.id, on };
  }, [tracked?.quest.id, on]);
  useEffect(() => api.current?.track(heads), [heads, area, !!vitals]);
  const [note, noted] = useQuestNotes(!!vitals && !trial);
  // The needle's turn kept unwrapped, so crossing north turns it the short way round, not back through south.
  const needle = useRef(0);
  if (vitals?.way !== undefined) needle.current += ((((vitals.way - needle.current) % 360) + 540) % 360) - 180;
  const chart = vitals?.chart;
  const back = chart?.marks.find((m) => m.kind === "back");
  const dx = chart && back ? (back.col + 0.5 - chart.col) * chart.px : 0;
  const dy = chart && back ? (back.row + 0.5 - chart.row) * chart.px : 0;
  const distance = Math.hypot(dx, dy);
  const bearing = Math.atan2(dy, dx) * 180 / Math.PI + 90;
  // The captain's cursor turns the short way round too.
  const facing = useRef(0);
  if (chart) facing.current += ((((chart.heading - facing.current) % 360) + 540) % 360) - 180;
  // The goal shows on the minimap once it lies inside the dial, short of the rim; until then the rim's arrow points it.
  const goalDistance = chart?.goal ? Math.hypot(chart.goal.col + 0.5 - chart.col, chart.goal.row + 0.5 - chart.row) * chart.px : Infinity;
  const goalNear = goalDistance < 70;
  const now = useRef({ area: first, trial: firstTrial, cameFrom: undefined as AreaId | undefined, quiet: false, travelling: false, prologue: false, screen: undefined as "level" | "travel" | undefined });
  // Before the first paint: a new game from the title lands on the sheet it morphed into, never on the loader.
  useLayoutEffect(() => {
    try {
      now.current.prologue = !devRoute && first === "landing" && journeyStorage().getItem("greyfall.prologue") !== "1";
    } catch {}
    setPicking(now.current.prologue || new URLSearchParams(window.location.search).has("create"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // The theme, under the prologue only: it fades out as the tide drains and the Landing comes up.
  const theme = useRef<(() => void) | null>(null);
  useEffect(() => {
    // Not till the creation screen is gone: then up out of silence, as the first words come.
    if (!prologue || picking || theme.current) return;
    // theme.mp3 is mastered loud and dense (-12.4 LUFS); matching ocean.mp3's average (0.34) still sat too loud, so 0.2.
    theme.current = loop("/audio/music/theme.mp3", 0.2, 1800, 3900);
  }, [prologue, picking]);
  const fadeTheme = (): void => {
    theme.current?.();
    theme.current = null;
  };

  const depart = (d: Departure): void => {
    now.current.travelling = true;
    setTravel({ ...d, phase: "cover" });
    // The next map is built while the dark draws in, once its fade is on the compositor.
    setTimeout(() => api.current?.warm(d.to), 100);
  };
  // Waking after a death: the dark comes down, and the captain wakes at the bonfire.
  const wake = (to: AreaId): void => depart({ to, name: "", kind: "rest", dir: "down", x: 0.5, y: 0.5 });
  // Covered: the scene rebuilds as the next area behind the cover, and the address follows quietly.
  const covered = (d: Departure): void => {
    const from = now.current.area;
    const rest = d.kind === "rest";
    // Back into the area just left, or woken at a bonfire, the name is not announced again.
    now.current.quiet = rest || d.to === now.current.cameFrom || d.to === from;
    now.current.cameFrom = rest ? undefined : from;
    now.current.area = d.to;
    setArea(d.to);
    setReveal(null);
    setDied(null);
    setSay(null);
    setMenu(null);
    setBoard(null);
    setChoosing(null);
    setNear(null);
    setTravel({ ...d, phase: "hold" });
    if (trial) {
      if (d.trial) {
        readyTrial(d.trial);
        setTrial((now.current.trial = d.trial));
      }
      setWon(false);
      window.history.replaceState(null, "", trialPath(now.current.trial!));
    } else window.history.pushState(null, "", rest ? `${base}/${d.to}` : `${base}/${d.to}?from=${from}`);
    api.current?.travel(d.to, from, d.kind, d.trial);
  };
  // Through the crossing: the name of where they are.
  const landed = (): void => {
    setTravel(null);
    now.current.travelling = false;
    announce();
  };
  const leaveFire = (): void => {
    api.current?.sit(false);
    setFire(null);
  };
  // Each closed panel held a moment as it plays out; its keys are off, as their state is already gone.
  const [firePanel, fireOut] = useLinger(fire, 250);
  const [mapPanel, mapOut] = useLinger(atlas || null, 450);
  const [shopPanel, shopOut] = useLinger(menu, 250);
  const [boardPanel, boardOut] = useLinger(board, 250);
  const [slip, noteOut] = useLinger(say?.note ? say : null, 200);
  const sat = firePanel ? api.current?.levels() : undefined;
  const level = firePanel?.screen === "level" ? sat : undefined;
  const menuBack = (pick: number) => setFire((f) => f && { ...f, pick, screen: undefined, held: undefined });
  const held = firePanel?.held ?? NO_LEVELS;
  // A point held on an attribute, or taken back; one more only while XP has earned it.
  const shift = (stat: keyof Levels, by: 1 | -1): void => {
    if (!sat || held[stat] + by < 0) return;
    if (by > 0 && heroLevel(held) - 1 >= sat.points) return play(ERROR);
    setFire((f) => f && { ...f, held: { ...held, [stat]: held[stat] + by }, bought: undefined });
  };
  // Accept: the points held bought one by one, as the scene sells them.
  const accept = (): void => {
    let last: keyof Levels | undefined;
    for (const { stat } of STATS) for (let k = 0; k < held[stat]; k++) if (api.current?.levelUp(stat)) last = stat;
    if (!last) return play(ERROR);
    setFire((f) => f && { ...f, held: undefined, bought: { stat: last, at: Date.now() } });
  };
  const warpTo = (f: Fire): void => {
    setFire(null);
    depart({ to: f.area, name: f.name, kind: "rest", dir: "down", x: 0.5, y: 0.5 });
  };
  const way = firePanel && !trial ? ingleWay(area, devRoute) : null;
  const bonfire = level
    ? [
        ...STATS.map(({ stat }) => ({ label: stat, go: accept })),
      ]
    : [
        {
          label: "Travel",
          note: "To any bonfire you have lit",
          go: () => setFire((f) => f && { ...f, pick: 0, screen: "travel" }),
        },
        { label: "Level up", note: sat ? (sat.points > 0 ? `${sat.points} ${sat.points === 1 ? "point" : "points"} to spend` : "No points to spend") : "", go: () => setFire((f) => f && { ...f, pick: 0, screen: "level", bought: undefined }) },
        ...(way ? [{ label: area === "ingle" ? "Go back" : "Enter the Ingle", note: area === "ingle" ? `To ${way.name.replace(/^The /, "the ")}` : "The fire that never went out", go: () => (restAt(way), warpTo(way)) }] : []),
        { label: "Leave", note: "Stand, and go on", go: leaveFire },
      ];
  // The name mounts two painted frames after the map is in view, so its clock never runs while the first frames are still drawing.
  const announce = (): void => {
    const area = now.current.area;
    if (now.current.trial) return void (now.current.trial === "hub" && requestAnimationFrame(() => requestAnimationFrame(() => setReveal({ text: "The Proving Ground" }))));
    const name = AREAS.find((a) => a.id === area)?.name;
    if (!now.current.quiet && name) requestAnimationFrame(() => requestAnimationFrame(() => setReveal({ text: name })));
  };
  const hooks = useRef<AtlasHooks>({
    area: first,
    trial: firstTrial,
    onExit: (d) => {
      if (now.current.travelling) return;
      if (d.kind === "fall" && !warned(d.name)) setWarn(d);
      else depart(d);
    },
    onArea: () => {},
    onRegion: (id) => {
      if (id === now.current.area || now.current.travelling) return;
      if (now.current.trial) return setArea(id);
      const announceRegion = cavernDepth(id) === undefined || cavernDepth(id) !== cavernDepth(now.current.area);
      now.current.area = id;
      setArea(id);
      if (announceRegion) {
        now.current.quiet = false;
        announce();
      }
      window.history.replaceState(null, "", `${base}/${id}`);
    },
    onTier: () => {},
    ready: (a) => {
      api.current = a;
      // For scripts/shot.mjs: headless draws the cloud open at a few frames a second, so it waits on this, not a clock.
      if (devRoute) Object.assign(window, { greyfallShot: { opened: false, look: (col: number, row: number, ms?: number) => a.devLook(col, row, ms) } });
    },
    onSay: setSay,
    typing: () => typing.current?.() ?? false,
    onNear: (action, more) => {
      setNear(action);
      setNearMore(!!more);
    },
    onFlasks: (n, most) => setFlasks({ n, most }),
    onVitals: setVitals,
    onGold: setGold,
    onBoss: setBoss,
    onEnding: () => (now.current.trial ? setWon(true) : setEnding(true)),
    onBand: setBand,
    onMenu: setMenu,
    onBoard: setBoard,
    onChoose: setChoosing,
    onSack: setSack,
    onDev: setDevState,
    // The scene rests in place: no dark, only the camera drawing in on the fire.
    onRest: () => {
      if (now.current.travelling) return;
      const name = api.current?.sit(true);
      // The dev panel's level up and travel list open on their own screen.
      if (name) setFire({ name, pick: 0, screen: now.current.screen });
      now.current.screen = undefined;
    },
    onDeath: (to) => {
      if (now.current.travelling) return;
      setReveal(null);
      setDied(now.current.trial ? now.current.area : to);
    },
    onHerald: (text) => !now.current.travelling && setReveal({ text, gold: true }),
    onCinema: (on, name) => setCinema(on ? { name } : null),
    onReckoning: setReckoning,
    opened: () => {
      // Under the prologue the scene pauses only once its veil has lifted: paused at ready, it hung half lifted
      // till the page washed off onto them.
      setSceneUp(true);
      if (now.current.prologue) api.current?.pause(true);
      if (devRoute) Object.assign((window as { greyfallShot?: object }).greyfallShot ?? {}, { opened: true });
      if (now.current.travelling) setTravel((t) => (t ? { ...t, phase: "uncover" } : t));
      else if (!now.current.prologue) announce();
    },
  }).current;
  // The HUD hides with V; there is no button for it on an area map.
  const [hud] = useHud();
  // Dev mode, on the dev route only: the backquote key toggles its free camera over the whole map.
  const toggleFree = (): void => {
    const a = api.current;
    a?.freeCamera(!a.devState().free);
  };
  // Every save of a run, so the captain comes ashore at the Landing again, alone; settings and the duel name stay. The
  // dev panel's new hero asks for creation after, which the dev route otherwise skips.
  const newGame = (create: boolean): void =>
    exit.leave(() => {
      try {
        clearJourney(journeyStorage());
      } catch {}
      window.location.assign(`${base}/landing?rest${create ? "&create" : ""}`);
    });
  const devScreen = (screen: DevScreen): void => {
    if (screen === "rest" || screen === "level" || screen === "travel") {
      now.current.screen = screen === "rest" ? undefined : screen;
      api.current?.devRest();
    } else if (screen === "map") {
      api.current?.pause(true);
      setAtlas(true);
    } else if (screen === "settings") window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); else if (screen === "create") setWipe({ create: true });
    else {
      // The prologue plays on the game's own route only, for a run not yet begun there.
      try {
        journeyStorage().removeItem("greyfall.prologue");
      } catch {}
      window.location.assign("/atlas/landing");
    }
  };
  // The title gone, the tide drains off the captain, the camera eases back, and the name comes up as it
  // settles.
  const revealLanding = (): void => {
    try {
      journeyStorage().setItem("greyfall.prologue", "1");
    } catch {}
    const landed = (): void => {
      now.current.prologue = false;
      setIntro(false);
      setArrive(true);
      setTimeout(() => setArrive(false), 2400);
      announce();
    };
    const a = api.current;
    if (!a) return landed();
    setIntro(true);
    a.pause(false);
    a.intro(2700, 3200, landed);
  };
  const closeAtlas = (): void => {
    api.current?.pause(false);
    setAtlas(false);
  };
  useEffect(() => {
    if (!fire || atlas || fire.screen === "travel") return;
    const key = (e: KeyboardEvent): void => {
      const k = e.key.toLowerCase();
      if (k === "w" || k === "arrowup" || k === "s" || k === "arrowdown") {
        const d = k === "w" || k === "arrowup" ? -1 : 1;
        setFire((f) => f && { ...f, pick: (f.pick + d + bonfire.length) % bonfire.length });
      } else if (level && fire.pick < STATS.length && (k === "a" || k === "arrowleft" || k === "d" || k === "arrowright")) {
        play(CLICK);
        shift(STATS[fire.pick]!.stat, k === "a" || k === "arrowleft" ? -1 : 1);
      } else if (e.repeat) return;
      else if (k === "e" || k === "enter") (play(CLICK), bonfire[fire.pick]!.go());
      else if (k === "escape" || k === "q") fire.screen ? menuBack(fire.screen === "level" ? 1 : 0) : leaveFire();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fire, atlas]);
  // The way out, at the foot of the field menu's settings.
  // The playtest's go by a full load, so its throwaway save never meets the visitor's own.
  const load = (path: string) => () => exit.leave(() => window.location.assign(path));
  /** Back to the standing stones a fight was called up at. */
  const toStones = (): void => {
    const back = sessionStorage.getItem(FROM_INGLE);
    if (back) load(back)();
    else toTrial("hub");
  };
  const gameMenu = trial
    ? [
        ...(trial === "hub" ? [] : [{ label: "To the Proving Ground", go: toStones }, { label: "Start the fight again", go: load(trialPath(trial)) }]),
        { label: "Leave to the title", go: load("/") },
      ]
    : [
        { label: "Leave to the title", go: () => exit.leave(() => router.push("/")) },
        { label: "New game", go: () => newGame(false) },
      ];
  const toTrial = (to: Trial): void => depart({ to: trialOf(to)?.area ?? "ingle", trial: to, name: "", kind: "rest", dir: "down", x: 0.5, y: 0.5 });
  // A paper card's yes or no, by key, the mouse hidden: A/D picks, E chooses, Q or Esc says no. Caught first, so the
  // captain does not walk or act behind it.
  useEffect(() => {
    if (!warn && !wipe && !won) return;
    const key = (e: KeyboardEvent): void => {
      const k = e.key.toLowerCase();
      const buttons = [...document.querySelectorAll<HTMLButtonElement>(".dropWarnActions button")];
      const at = buttons.indexOf(document.activeElement as HTMLButtonElement);
      if (k === "a" || k === "arrowleft" || k === "d" || k === "arrowright") buttons[(at + (k === "a" || k === "arrowleft" ? -1 : 1) + buttons.length) % buttons.length]?.focus();
      else if (k === "e" && !e.repeat) buttons[at]?.click();
      else if (k === "escape" || k === "q") !e.repeat && buttons.at(-1)?.click();
      else return;
      e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [warn, wipe, won]);
  const busy = !!(atlas || fire || say || menu || board || died || warn || wipe || won || choosing || travel || picking || prologue || intro);
  usePad(busy || drawer);
  useEffect(() => {
    if (!devRoute) return;
    const key = (e: KeyboardEvent): void => {
      if (e.key === "`" && !(e.target instanceof HTMLInputElement)) toggleFree();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // A bonfire screen's keys, at the foot of its panel: the one way to accept or go back, by key or click.
  const foot = firePanel && (
    <KeyHints
      className="panelKeys"
      keys={firePanel.screen === "level" ? "E accept   Q back" : firePanel.screen ? "E travel   Q back" : "W/S pick   E select   Q back"}
      onKey={fire ? { ...(level && { E: accept }), Q: () => (fire.screen ? menuBack(fire.screen === "level" ? 1 : 0) : leaveFire()) } : undefined}
    />
  );
  return (
    <main ref={stage} className={devView ? "stage" : "stage noMouse"}>
      {!devRoute && !trial && <CloudSync />}
      <GameCanvas
        start={(el) => {
          // Arrived by a link with ?from=: the map opens at the exit back there; travelled to with ?rest=, at the bonfire.
          const q = new URLSearchParams(window.location.search);
          hooks.from = (q.get("from") as AreaId | null) ?? undefined;
          if (q.has("rest")) hooks.arrive = "rest";
          hooks.dev = devRoute;
          // Under Journey's growing paper the scene waits for it to land: its boot stalled the paper's frames (188-307ms).
          return foldDone()
            .then(() => import("../../game/AtlasScene"))
            .then(({ startAtlas }) => startAtlas(el, hooks));
        }}
      >
        <div className={`fieldShade${firePanel || shopPanel || boardPanel ? " dim" : ""}${firePanel ? " fireShade" : ""}`} data-tier={AREAS.find((a) => a.id === area)?.tier} aria-hidden="true" />
        {/* A boss met: black bars in from the top and bottom, as in a film. */}
        <div className={`cinema${cinema ? " on" : ""}`} aria-hidden="true" />
        {cinema?.name && (
          <div className="bossMet" role="status">
            {cinema.name}
          </div>
        )}
        {reckoning && <Reckoning {...reckoning} />}
        {reveal && (
          // After the Souls games: up out of the dark, held, gone.
          // The scene's banner on lighting a bonfire: held longer, in gold.
          <div key={reveal.text} className={`areaReveal${reveal.gold ? " lit" : ""}`} role="status" onAnimationEnd={(e) => e.target === e.currentTarget && setReveal(null)}>
            <span className="areaRevealName">{reveal.text}</span>
          </div>
        )}
        {travel && (travel.kind === "walk" || travel.name === "The Boat") && (
          // Walking out or taking the boat: the page fades to dark, holds while the next map is built, and lifts on it.
          <div className="travel travelVeil">
            <Veil
              key={travel.phase}
              mode={travel.phase === "cover" ? "close" : travel.phase === "hold" ? "cover" : "open"}
              onDone={() => {
                if (travel.phase === "cover") covered(travel);
                else if (travel.phase === "uncover") landed();
              }}
            />
          </div>
        )}
        {travel && travel.kind !== "walk" && travel.name !== "The Boat" && (
          // The crossing's own cover: a fall, a ride or a stair, held while the next map is built.
          <div
            className={`travel travel-${travel.kind} travel-${travel.dir} travel-${travel.phase}`}
            style={{ "--x": `${travel.x * 100}%`, "--y": `${travel.y * 100}%` } as React.CSSProperties}
            onAnimationEnd={(e) => {
              if (e.target !== e.currentTarget) return;
              if (travel.phase === "cover") covered(travel);
              else if (travel.phase === "uncover") landed();
            }}
          />
        )}
        <div className={mapOut ? "leaving" : undefined}>
          {mapPanel && (
            <TravelMap
              from={now.current.area}
              dev={devRoute}
              onBack={mapOut ? idle : closeAtlas}
              onTravel={(f) => {
                if (mapOut) return;
                closeAtlas();
                setFire(null);
                depart({ to: f.area, name: f.name, kind: "rest", dir: "down", x: 0.5, y: 0.5 });
              }}
            />
          )}
        </div>
        <div className={fireOut ? "leaving" : undefined}>
        {/* Gone with the map when the map warps away; back at once under it when the map is left. */}
        {firePanel && !atlas && !(fireOut && mapOut) && (
          // Sat at a bonfire, after Dark Souls 3 and Elden Ring: the camera in on the fire, a panel at the side, the world left lit.
          <div className="sideDock fireDock">
            {level ? (
              <LevelUp
                view={level}
                held={held}
                pick={firePanel.pick}
                bought={firePanel.bought}
                onPick={(pick) => setFire({ ...firePanel, pick })}
                onChoose={(i) => bonfire[i]!.go()}
                onShift={shift}
                foot={foot}
              />
            ) : (
              sat &&
              (firePanel.screen === "travel" ? (
                <TravelPane from={area} dev={devRoute} onTravel={fireOut ? idle : warpTo} onBack={fireOut ? idle : () => menuBack(0)} className="bonfirePanel" foot={foot} />
              ) : (
                <RestPanel
                  name={firePanel.name}
                  area={AREAS.find((a) => a.id === area)?.name ?? ""}
                  view={sat}
                  flasks={flasks?.n ?? 0}
                  options={bonfire.map((o) => ({ label: o.label, note: "note" in o ? o.note : undefined }))}
                  pick={firePanel.pick}
                  onPick={(pick) => setFire({ ...firePanel, pick })}
                  onChoose={(i) => bonfire[i]!.go()}
                  foot={foot}
                />
              ))
            )}
          </div>
        )}
        </div>
        {devView && devState && hud && !atlas && (
          <DevPanel
            state={devState}
            api={api}
            busy={!!travel}
            onArea={(to) => !now.current.travelling && depart({ to, name: AREAS.find((a) => a.id === to)?.name ?? to, kind: "rest", dir: "down", x: 0.5, y: 0.5 })}
            onScreen={devScreen}
          />
        )}
        <div className={shopOut ? "leaving" : undefined}>{shopPanel && <Shop menu={shopPanel} api={api} />}</div>
        <div className={boardOut ? "leaving" : undefined}>
          {boardPanel && <Board board={boardPanel} onHover={(i) => api.current?.hover(i)} onChoose={(i) => api.current?.choose(i)} />}
        </div>
        {slip && (!say || say.note) ? (
          // A note on the ground: its words on a scroll at the left.
          <button key={slip.text} type="button" className={noteOut ? "noteRead noteOut" : "noteRead"} onClick={() => api.current?.next()} aria-live="polite">
            <span className="noteText">{noteKeys(slip.text)}</span>
          </button>
        ) : say ? (
          // A talk, after the Souls games: one page at a time across the foot of the screen, unnamed; the name is over their head.
          <Talk key={say.text} text={say.text} voice={say.voice} whole={say.whole} skip={typing} next={() => api.current?.next()} deeds={say.deeds} hover={(i) => api.current?.hover(i)} choose={(i) => api.current?.choose(i)} />
        ) : (
          near &&
          !menu &&
          !board &&
          !fire &&
          !atlas &&
          !drawer && (
            <div className="talkPrompt" role="status">
              <span className="talkPromptRow">
                <kbd className="keyCap">E</kbd> {near}
              </span>
              {nearMore && (
                <span className="talkPromptRow talkPromptSwitch">
                  <kbd className="keyCap wide">W/S</kbd> Switch action
                </span>
              )}
            </div>
          )
        )}
        {died && (
          // After the Souls games: the words up out of a darkening screen, then the dark closes and the captain wakes.
          <div
            className="youDied"
            role="alert"
            onAnimationEnd={(e) => {
              if (e.target !== e.currentTarget) return;
              // Held until the dark is down, so the map never shows between the words and the waking.
              wake(died);
            }}
          >
            <span className="youDiedText">You died</span>
          </div>
        )}
        {warn && (
          <div className="dropWarn" role="alertdialog" aria-modal="true" aria-labelledby="dropWarnText">
            <div className="paper dropWarnCard">
              <p id="dropWarnText">
                <b>{warn.name}</b>: a drop. There&apos;s no climbing back.
              </p>
              <div className="dropWarnActions">
                <button
                  className="btn small"
                  type="button"
                  autoFocus
                  onClick={() => {
                    markWarned(warn.name);
                    setWarn(null);
                    depart(warn);
                  }}
                >
                  Drop
                </button>
                <button className="btn small light" type="button" onClick={() => setWarn(null)}>
                  Stay
                </button>
              </div>
            </div>
          </div>
        )}
        {won && trial && trial !== "hub" && !travel && (
          <div className="dropWarn" role="alertdialog" aria-modal="true" aria-labelledby="wonText">
            <div className="paper dropWarnCard">
              <p id="wonText">
                <b>{BEASTS[trial]!.name}</b> has fallen.
              </p>
              <div className="dropWarnActions">
                <button className="btn small" type="button" onClick={() => toTrial(trial)}>
                  Fight again
                </button>
                <button className="btn small light" type="button" autoFocus onClick={toStones}>
                  Pick another
                </button>
              </div>
            </div>
          </div>
        )}
        {choosing && (
          <Chooser
            foes={choosing}
            onFight={(foe) => {
              if (travel) return;
              // Fought on the playtest's page, whose save is its own: `toTrial` here would clear the captain's journey.
              if (!trial) {
                restAt(PROVING_FIRE);
                sessionStorage.setItem(FROM_INGLE, area === "ingle" && devRoute ? "/atlas/dev/ingle?rest" : "/atlas/ingle?rest");
                return load(trialPath(foe))();
              }
              if (trial === "hub") sessionStorage.removeItem(FROM_INGLE);
              api.current?.sit(false);
              toTrial(foe);
            }}
            onBack={() => {
              if (travel) return;
              api.current?.sit(false);
              setChoosing(null);
            }}
          />
        )}
        {trial === "hub" && sceneUp && !drawer && !travel && !near && !choosing && (
          <dl className="trialKeys" hidden={!hud}>
            {TRIAL_KEYS.map(([key, act]) => (
              <div key={key}>
                <dt>{act}</dt>
                <dd>
                  <kbd className={key.length > 1 ? "keyCap wide" : "keyCap"}>{key}</kbd>
                </dd>
              </div>
            ))}
          </dl>
        )}
        {wipe && (
          <div className="dropWarn" role="alertdialog" aria-modal="true" aria-labelledby="wipeText">
            <div className="paper dropWarnCard">
              <p id="wipeText">Begin anew? Gold, band, bonfires and slain bosses are lost.</p>
              <div className="dropWarnActions">
                <button className="btn small" type="button" onClick={() => newGame(wipe.create)}>
                  Begin anew
                </button>
                <button className="btn small light" type="button" autoFocus onClick={() => setWipe(null)}>
                  Stay
                </button>
              </div>
            </div>
          </div>
        )}
        {/* Off under any menu, as Dark Souls clears the screen for one; V hides it the rest of the time. */}
        <div className={intro ? "worldHud worldHudIntro" : arrive ? "worldHud worldHudArrive" : "worldHud"} hidden={!hud || drawer || !!choosing || !!firePanel || !!shopPanel || !!boardPanel || !!mapPanel}>
          {vitals && (
            // Health over stamina in one frame, after Dark Souls 1, as long as each is deep, a paler trail lingering where a
            // blow took it; the portrait in a dial that answers the minimap's, the spirit a ring round it. After
            // Black Myth: Wukong's gourd, the portrait is the embers: its colour drains from the top as they are spent.
            <div className={vitals.hp <= vitals.max / 4 ? "vitals low" : "vitals"} aria-label={`Health ${vitals.hp} of ${vitals.max}, stamina ${vitals.stamina}, ${flasks?.n ?? 0} embers`}>
              <Medal spirit={vitals.spirit} embers={flasks && flasks.most > 0 ? Math.min(1, flasks.n / flasks.most) : 1} />
              <span className="vitalBars">
                <HudBar kind="hp" now={vitals.hp} max={vitals.max} width={vitals.max * 2.4} />
                <HudBar kind="stamina" now={vitals.stamina} max={vitals.staminaMax} width={vitals.staminaMax * 1.9} />
              </span>
            </div>
          )}
          {boss && (
            // A major boss, after Dark Souls: its name over a long bar, low and centred.
            <div className="bossBar" role="status" aria-label={`${boss.name}, health ${boss.hp} of ${boss.max}`}>
              <span className="bossName">{boss.name}</span>
              <HudBar kind="hp" now={boss.hp} max={boss.max} />
              {/* Fills with the captain's blows, after Sekiro's posture; full while the boss reels. */}
              {boss.stagger !== undefined && <HudBar kind="stagger" now={boss.stagger} max={1} />}
            </div>
          )}
          {vitals && note && (
            <div key={`${note.head}${note.title}${note.task}`} className="questNotice" role="status" onAnimationEnd={(e) => e.target === e.currentTarget && noted()}>
              <LandBanner land={note.land} />
              <small>{note.head}</small>
              <b>{note.title}</b>
              {note.task && <span><s>{note.task}</s></span>}
            </div>
          )}
          {vitals && (
            // The compass, after The Witcher 3's minimap corner: a needle in a badge like the embers', turned toward the
            // tracked quest's way on, and the quest itself under it.
            <div className="compass" aria-label={tracked ? `The way to ${tracked.quest.title}` : undefined}>
              <span className={chart ? "compassDial charted" : "compassDial"}>
                {chart && (
                  // The minimap, after The Witcher 3's: the area round the captain in the world's own colours, its bonfires
                  // and ways out marked, and the tracked task's goal on it once it is near enough to show.
                  <span className="chartWindow">
                  <span className="chart" style={{ width: chart.cols * chart.px, height: chart.rows * chart.px, translate: `${-chart.px * chart.col}px ${-chart.px * chart.row}px` }}>
                    <img src={chart.url} alt="" />
                    {chart.marks.map((m) => m.kind !== "back" && (
                      <i key={`${m.kind}${m.col},${m.row}`} className={`chartMark ${m.kind}`} style={{ left: (m.col + 0.5) * chart.px, top: (m.row + 0.5) * chart.px }} />
                    ))}
                    {goalNear && (
                      <i className={`chartMark goal${goalDistance < 22 ? " close" : ""}${chart.goal!.row + 0.5 > chart.row ? " below" : ""}`} style={{ left: (chart.goal!.col + 0.5) * chart.px, top: (chart.goal!.row + 0.5) * chart.px }}>
                        {tracked && <StatIcon stat={tracked.quest.tasks[taskOn(tracked.tasks)]?.icon ?? "walk"} size={14} mono />}
                      </i>
                    )}
                  </span>
                  </span>
                )}
                <svg viewBox="-20 -20 40 40" aria-hidden="true">
                  {!chart && <circle className="compassTicks" r="17" />}
                  {back && distance > 17 && (
                    <g transform={`rotate(${bearing}) translate(0 ${-Math.min(distance, 70) / 4.2})`}>
                      {distance > 70 && <path fill="#ffedbe" d="M-1.2 -2L0 -3.2L1.2 -2Z" />}
                      <circle r="2" fill="#245354" stroke="#ffedbe" strokeWidth=".28" />
                      <path transform={`rotate(${-bearing})`} d="M-.5 -1.2L-1.2 -.5L-.5 .2M-1.1 -.5H.4A.75 .75 0 0 1 .4 1H0" stroke="#ffedbe" strokeWidth=".46" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                    </g>
                  )}
                  {vitals.way !== undefined && !goalNear && (
                    // The gold pointer rides the rim with the task's mark until
                    // the goal is on the map.
                    <g style={{ rotate: `${needle.current}deg` }}>
                      {chart ? (
                        <path className="chartRay" d="M-1.5 -22L0 -24.1L1.5 -22Z" />
                      ) : (
                        <>
                          <path className="compassHead" d="M0 -14 4.5 0H-4.5Z" />
                          <path className="compassTail" d="M0 14 4.5 0H-4.5Z" />
                        </>
                      )}
                    </g>
                  )}
                  {chart ? (
                    // The captain as The Witcher 3 draws Geralt: a white arrowhead turned the way it last moved.
                    <path className="chartMe" style={{ rotate: `${facing.current}deg` }} d="M0 -2.6 2 2 0 1 -2 2Z" />
                  ) : (
                    vitals.way !== undefined && <circle className="compassHub" r={2.2} />
                  )}
                </svg>
                {chart && vitals.way !== undefined && !goalNear && tracked && (
                  // Turned with the ray, the icon turned back so it stands upright wherever it rides.
                  <span className="chartQuest" style={{ rotate: `${needle.current}deg` }}>
                    <span style={{ rotate: `${-needle.current}deg` }}>
                      <StatIcon stat={tracked.quest.tasks[taskOn(tracked.tasks)]?.icon ?? "walk"} size={14} mono />
                    </span>
                  </span>
                )}
              </span>
              {tracked && (
                // The tracked quest: its name over its tasks, the one it is on picked out.
                <section key={tracked.quest.id} className="compassQuest">
                  <b>{tracked.quest.title}</b>
                  <ul>
                    {tracked.quest.tasks.map((s, i) => (crossed?.quest === tracked.quest.id && crossed.task === i) || i === on ? (
                      <li key={s.text} className={i === on ? "now" : "done"} onAnimationEnd={i === on ? undefined : (e) => e.target === e.currentTarget && setCrossed(null)}>
                        <StatIcon stat={s.icon ?? "walk"} />
                        <span>{i === on ? s.text : <s>{s.text}</s>}</span>
                      </li>
                    ) : null)}
                  </ul>
                </section>
              )}
            </div>
          )}
          {gold !== null && (
            // The souls counter's place: gold carried, bottom right.
            <div className="purse" title="Gold">
              <img src={packUrl("ui/icon_gold.png")} alt="Gold" />
              <b>{gold}</b>
            </div>
          )}
          {band?.members.map((m) => (
            <div key={m.kind} className={m.hp === 0 ? "bandPanel fallen" : "bandPanel"}>
              <img className="hudFace" src={faceUrl(m.kind)} alt="" />
              <div className="bandMember">
                <b>{m.name}</b>
                <HudBar kind="hp" now={m.hp} max={m.max} label={`${m.name}'s health`} />
                <span className="bandOrder" role="status">
                  {m.hp === 0
                    ? "Fallen. Rest at a bonfire."
                    : band.order === "hold"
                      ? "Hold position"
                      : m.kind === "monk"
                        ? "Follow and heal"
                        : band.order === "attack" ? "Attack my target" : "Follow and guard"}
                </span>
              </div>
            </div>
          ))}
        </div>
        {/* Outside the HUD, so Tab opens the sack with the HUD hidden too, from the first step, goods or none. */}
        {sack && !atlas && !fire && !menu && !board && !intro && !prologue && !picking && (
          <Pack
            sack={sack}
            gold={gold ?? 0}
            area={area}
            tracked={tracked?.quest.id ?? null}
            quests={!devView && !trial}
            practice={!!trial}
            game={gameMenu}
            esc={!busy && !questOpen}
            onWear={(item) => api.current?.wear(item)}
            onOpen={(open) => {
              if (open) play(SACK);
              setPackOpen(open);
              api.current?.pause(open);
            }}
            onTrack={(id) => {
              setTrackSaved(id);
              try {
                journeyStorage().setItem("greyfall.tracked", id);
              } catch {}
            }}
          />
        )}
        {sack && !atlas && !fire && !menu && !board && !intro && !prologue && !picking && devView && (
          <QuestMap area={area} tracked={tracked?.quest.id ?? null} busy={busy || packOpen} onOpen={setQuestOpen} />
        )}
      </GameCanvas>
      {prologue && (
        <Prologue
          wait={picking}
          ready={sceneUp}
          onReveal={() => {
            fadeTheme();
            revealLanding();
          }}
          onDone={() => setPrologue(false)}
        />
      )}
      {ending && <Prologue story={EPILOGUE} onReveal={() => {}} onDone={() => setEnding(false)} />}
      {picking && (
        // Over the prologue: its black is under the creation screen as that fades, so the cutscene comes up out of it.
        <Creation
          // Straight from the tables, not the scene: under Journey's fold the scene boots only once the paper lands.
          gifts={() => GIFTS.map(sackItem)}
          onBegin={(gift, name) => {
            api.current?.begin(gift, name);
            // The prologue's cutscene is the Landing's own arrival; dev mode makes the hero wherever it stands.
            if (!devRoute) setPrologue(true);
          }}
          onDone={() => setPicking(false)}
          onLeave={() => router.push("/")}
        />
      )}
      {exit.cover}
    </main>
  );
}

const idle = (): void => {};

const TRIAL_KEYS = [["WASD", "Move"], ["Space", "Dash"], ["K", "Attack"], ["L", "Strong attack, hold to charge"], ["O", "Parry, hold to guard"], ["J", "Ember Step"], ["M", "Falling Star"], ["U", "Ember Wave"], ["P", "Cinder Storm"], ["I", "Last Ember"], ["R", "Burn an ember"], ["C", "Combos"]] as const;

/** The pack's blue portraits, by number; `PORTRAIT` in autoPlan has them too, but brings Phaser, which no server can load. */
const FACE = { warrior: 1, lancer: 2, archer: 3, monk: 4 } as const;
const faceUrl = (kind: keyof typeof FACE): string => packUrl(`${AVATARS.file}0${FACE[kind]}.png`);

/** The captain's portrait in the minimap's own rim, its spirit a ring inside that, alight once full; `embers` is the
 *  share of them left, the portrait in colour that far up and cold above. */
function Medal({ spirit, embers }: { spirit?: number; embers: number }) {
  return (
    <span className="hudMedal" {...(spirit !== undefined && { role: "meter", "aria-label": "Spirit", "aria-valuenow": spirit, "aria-valuemin": 0, "aria-valuemax": SPIRIT.max })}>
      <img className="hudFace cold" src={faceUrl("warrior")} alt="" />
      {/* The figure stands between 12% and 81% down its square. */}
      <img className="hudFace" src={faceUrl("warrior")} alt="" style={{ clipPath: `inset(${embers >= 1 ? 0 : 81 - 69 * embers}% 0 0)` }} />
      {spirit !== undefined && (
        <svg className={spirit >= SPIRIT.max ? "spiritRing full" : "spiritRing"} viewBox="0 0 100 100" aria-hidden>
          <circle className="spiritBed" cx="50" cy="50" r="45" />
          {["spiritFill", "spiritShine"].map((c) => (
            <circle key={c} className={c} cx="50" cy="50" r="45" pathLength={SPIRIT.max} strokeDasharray={`${spirit} ${SPIRIT.max * 2}`} transform="rotate(-90 50 50)" />
          ))}
        </svg>
      )}
    </span>
  );
}

/** A bar in the pack's wooden frame; what a blow took lingers pale, then drains. `label` names one that stands alone. */
function HudBar({ kind, now, max, width, label }: { kind: "hp" | "stamina" | "stagger"; now: number; max: number; width?: number; label?: string }) {
  const share = { width: `${(100 * now) / max}%` };
  return (
    <span className={`hudBar ${kind}${now >= max ? " full" : ""}`} style={{ width }} {...(label && { role: "meter", "aria-label": label, "aria-valuenow": now, "aria-valuemin": 0, "aria-valuemax": max })}>
      <span>
        {kind === "hp" && <i style={share} />}
        <b style={share} />
      </span>
    </span>
  );
}

/** A panel's value kept `ms` after it turns null, so the panel can play its way out: [shown, leaving]. */
function useLinger<T>(now: T | null, ms: number): [T | null, boolean] {
  const [last, setLast] = useState(now);
  if (now !== null && now !== last) setLast(now);
  useEffect(() => {
    if (now !== null) return;
    const t = setTimeout(() => setLast(null), ms);
    return () => clearTimeout(t);
  }, [now, ms]);
  return [now ?? last, now === null && last !== null];
}

/** A tutorial note's keys ("E: Rest At Fire", "Hold right click: Guard") drawn as the field's key caps; only before its colon. */
const PLAIN: Voice = { letter: 28, stop: 380, comma: 170 };

/** The wait before letter `i` of a talk, as the speaker would say it: a "..." drips out and hangs, "d-don't" catches. */
function beat(text: string, i: number, v: Voice): number {
  const [after, at] = [text[i - 1], text[i]];
  if (after === "." && at === ".") return v.comma;
  if (after === "." && text[i - 2] === ".") return v.stop * 1.4;
  if (after === "!") return v.stop * 0.7;
  if (after && ".?".includes(after)) return v.stop;
  if (after && ",;:".includes(after)) return v.comma;
  if (after === "-") return v.comma * 0.8;
  return v.letter * (0.6 + Math.random() * 0.8);
}

/** A talk page typed out, there being no voice to speak it; the first E or click lays the rest down at once. On a last
 *  page that ends on deeds, they come up under it once it is all down, in the talk's own outlined words, the picked one
 *  lit as a menu's picked row is. */
function Talk({
  text,
  voice = PLAIN,
  whole,
  skip,
  next,
  deeds,
  hover,
  choose,
}: {
  text: string;
  voice?: Voice;
  whole?: boolean;
  skip: React.RefObject<(() => boolean) | null>;
  next: () => void;
  deeds?: Say["deeds"];
  hover: (i: number) => void;
  choose: (i: number) => void;
}) {
  const [shown, setShown] = useState(() => (whole || matchMedia("(prefers-reduced-motion: reduce)").matches ? text.length : 0));
  const done = shown >= text.length;
  useEffect(() => {
    if (done) return;
    const t = setTimeout(() => setShown(shown + 1), beat(text, shown, voice));
    return () => clearTimeout(t);
  }, [shown, done, text, voice]);
  useEffect(() => {
    skip.current = () => !done && (setShown(text.length), true);
    return () => {
      skip.current = null;
    };
  }, [done, skip, text]);
  useEffect(() => {
    if (!voice.hum) return;
    const [who, rate] = voice.hum;
    // Deferred so React's development double mount hums once.
    const t = setTimeout(() => play(HUM[who], 0.5, rate));
    return () => clearTimeout(t);
  }, [voice]);
  const words = (
    <>
      <span className="talkSay" aria-live="polite">
        {text}
      </span>
      <span className="talkText" aria-hidden="true">
        {text.slice(0, shown)}
        <span className="talkRest">{text.slice(shown)}</span>
      </span>
    </>
  );
  if (deeds)
    return (
      <div className="talk choosing">
        <button type="button" className="talkWords" disabled={done} onMouseDown={(e) => e.preventDefault()} onClick={next}>
          {words}
        </button>
        <div className="talkDeeds" role="menu" aria-label="What you do" style={done ? undefined : { visibility: "hidden" }}>
          {deeds.labels.map((label, i) => (
            <button
              key={label}
              type="button"
              role="menuitem"
              className={`talkDeed${i === deeds.pick ? " picked" : ""}`}
              onMouseEnter={() => hover(i)}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(i)}
            >
              {label}
            </button>
          ))}
        </div>
        <KeyHints className="talkKeys" keys="W/S pick   E select   Q back" />
      </div>
    );
  return (
    <button type="button" className="talk" onClick={next}>
      {words}
      <span className="talkNext" aria-hidden="true" style={done ? undefined : { visibility: "hidden" }}>
        E
      </span>
    </button>
  );
}

function noteKeys(text: string): React.ReactNode {
  const i = text.indexOf(": ");
  if (i < 0) return text;
  const keys = text.slice(0, i).split(/\b(W|A|S|D|E|R|K|L|O|P|C|Space|Tab)\b/);
  return (
    <>
      {keys.map((p, j) =>
        j % 2 ? (
          <kbd key={j} className={p.length > 1 ? "keyCap wide" : "keyCap"}>
            {p}
          </kbd>
        ) : (
          p
        ),
      )}
      {text.slice(i)}
    </>
  );
}
