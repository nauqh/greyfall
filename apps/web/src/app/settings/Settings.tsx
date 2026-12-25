"use client";

// The settings, drawn in place of the title menu on its own scroll: categories
// pick like the main menu, Controls is the one built, read only.
// A/D or Left/Right switch the mode inside it, Q or Esc returns to the title.

import { useEffect, useState } from "react";

import { type Channel, CLICK, DEFAULT_LEVELS, levels, play, setLevel, useTick } from "../sound";
import { CONTROLS, type Group } from "./controls";
import { KeyHints } from "../atlas/SidePanel";
import "./settings.css";

const STEP: Record<string, number> = { a: -1, A: -1, ArrowLeft: -1, d: 1, D: 1, ArrowRight: 1 };
// ponytail: only Controls is built; the rest show the shape of the menu.
const CATEGORIES = ["Controls", "Display", "Sound", "Gameplay"];

export function Settings({ back, leaving }: { back: () => void; leaving: boolean }) {
  const [tab, setTab] = useState(0);
  useTick(tab);

  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === "Escape" || e.key.toLowerCase() === "q") return back();
      const step = STEP[e.key];
      if (!step) return;
      e.preventDefault();
      setTab((t) => (t + step + CONTROLS.length) % CONTROLS.length);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const mode = CONTROLS[tab];

  return (
    <div className={`titleMenu setPanel${leaving ? " leaving" : ""}`}>
      <h1 className="logo">
        Settings
        <span className="logoSub">Ashen Crown</span>
      </h1>
      <div className="menuScroll setScroll">
        <nav className="menu setCats" aria-label="Settings">
          {CATEGORIES.map((c, i) => (
            <span
              key={c}
              className={`menuItem${i === 0 ? " on" : " off"}`}
              style={{ "--i": i } as React.CSSProperties}
              aria-current={i === 0 ? "page" : undefined}
              aria-disabled={i !== 0 || undefined}
            >
              {c}
            </span>
          ))}
        </nav>

        <div className="setPane">
          <div className="setModes" role="tablist" aria-label="Game modes">
            {CONTROLS.map((m, i) => (
              <button
                key={m.id}
                role="tab"
                id={`tab-${m.id}`}
                aria-selected={i === tab}
                aria-controls="setBody"
                className={`setMode${i === tab ? " on" : ""}`}
                onClick={() => setTab(i)}
              >
                {m.label}
              </button>
            ))}
          </div>

          {mode && (
            <div id="setBody" className="setBody" role="tabpanel" aria-labelledby={`tab-${mode.id}`} key={mode.id}>
              {mode.groups.map((g) => (
                <section key={g.title} className="setGroup">
                  <h2>{g.title}</h2>
                  <dl>
                    {g.binds.map((b) => (
                      <div key={b.action} className="setRow">
                        <dt>{b.action}</dt>
                        <dd>
                          {b.keys.map((k) => (
                            <span key={k} className="setCombo">
                              {k.split("+").map((p, i) => (
                                <span key={p}>
                                  {i > 0 && "+"}
                                  <kbd className="setCap">{p}</kbd>
                                </span>
                              ))}
                            </span>
                          ))}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </section>
              ))}
            </div>
          )}
        </div>

        <footer className="menuHint setFoot">
          <span>
            <kbd className="keyCap">A</kbd>
            <kbd className="keyCap">D</kbd> Switch mode
          </span>
          <button type="button" onClick={back}>
            <kbd className="keyCap">Q</kbd> Back
          </button>
        </footer>
      </div>
    </div>
  );
}

const VOLUMES: { ch: Channel; label: string }[] = [
  { ch: "music", label: "Music" },
  { ch: "sfx", label: "Sound effects" },
];

/**
 * A slider per channel; music is heard as it moves, effects click so the level can be judged. Given a `pick`, A/D or
 * Left/Right move the picked one by key.
 */
export function SoundPane({ pick, onPick }: { pick?: number; onPick?: (i: number) => void }) {
  const [v, setV] = useState(levels);
  const change = (ch: Channel, n: number): void => {
    setLevel(ch, Math.min(1, Math.max(0, Math.round(n * 20) / 20)));
    setV(levels());
    if (ch === "sfx") play(CLICK);
  };
  const reset = (): void => {
    VOLUMES.forEach(({ ch }) => setLevel(ch, DEFAULT_LEVELS[ch]));
    setV(levels());
    play(CLICK);
  };
  useEffect(() => {
    if (pick === undefined) return;
    const onKey = (e: KeyboardEvent): void => {
      // A focused slider takes its own arrows.
      if (e.target instanceof HTMLInputElement) return;
      const k = e.key.toLowerCase();
      const d = k === "a" || k === "arrowleft" ? -0.05 : k === "d" || k === "arrowright" ? 0.05 : 0;
      const ch = VOLUMES[pick]?.ch;
      if (d && ch) change(ch, levels()[ch] + d);
      else if ((k === "e" || k === "enter") && !e.repeat && pick === VOLUMES.length) reset();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pick]);
  return (
    <section className="setGroup">
      <h2>Volume</h2>
      <dl>
        {VOLUMES.map(({ ch, label }, i) => (
          <div key={ch} className={`setRow${i === pick ? " picked" : ""}`} onMouseEnter={() => onPick?.(i)}>
            <dt>
              <label htmlFor={`vol-${ch}`}>{label}</label>
            </dt>
            <dd>
              <span className="setRange" style={{ "--fill": `${Math.round(v[ch] * 100)}%` } as React.CSSProperties}>
                <input
                  id={`vol-${ch}`}
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={Math.round(v[ch] * 100)}
                  onChange={(e) => change(ch, Number(e.target.value) / 100)}
                />
              </span>
              <output htmlFor={`vol-${ch}`} className="setPct">
                {Math.round(v[ch] * 100)}%
              </output>
            </dd>
          </div>
        ))}
      </dl>
      {/* After Dark Souls' Defaults, under the settings it puts back. */}
      <div className="panelOptions setDefaults">
        <button type="button" className={`panelOption${pick === VOLUMES.length ? " picked" : ""}`} onMouseEnter={() => onPick?.(VOLUMES.length)} onClick={reset}>
          <span className="panelOptionText">
            <span className="panelOptionName">Defaults</span>
          </span>
        </button>
      </div>
    </section>
  );
}

/** The Journey's keys, group by group, each key as its cap. */
export function ControlsPane({ groups = CONTROLS[0]!.groups }: { groups?: Group[] }) {
  return (
    <div className="pauseBinds">
      {groups.map((g) => (
        <section key={g.title} className="setGroup">
          <h2>{g.title}</h2>
          <dl>
            {g.binds.map((b) => (
              <div key={b.action} className="setRow">
                <dt>{b.action}</dt>
                <dd>
                  {b.keys.map((k) => (
                    <kbd key={k} className={k.length > 1 ? "keyCap wide" : "keyCap"}>
                      {k}
                    </kbd>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
}

// The keys in three panes, two in view: F slides on, R back. The volume and the way out stay fixed on the right.
const PANES = [
  ["Movement", "Combat"],
  ["World", "Band", "Menus"],
  ["Map", "Story"],
];

/**
 * The field menu's settings page, all by key. The pick starts on the tabs (-1), so A/D turn pages until S steps down
 * onto a level; there A/D set it, and E runs Defaults or a `game` option.
 */
export function SettingsPage({ game }: { game: readonly { label: string; go: () => void }[] }) {
  const [pane, setPane] = useState(0);
  const [pick, setPick] = useState(-1);
  const rows = VOLUMES.length + 1 + game.length;
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      const k = e.key.toLowerCase();
      if (k === "f" || k === "r") setPane(k === "f" ? 1 : 0);
      else if (k === "w" || k === "s" || k === "arrowup" || k === "arrowdown") {
        e.preventDefault();
        setPick((p) => Math.min(rows - 1, Math.max(-1, p + (k === "w" || k === "arrowup" ? -1 : 1))));
      }
      // Marked, so the menu leaves A/D to the level rather than turning the page.
      else if (pick >= 0 && (k === "a" || k === "d" || k === "arrowleft" || k === "arrowright")) e.preventDefault();
      else if ((k === "e" || k === "enter") && !e.repeat && pick > VOLUMES.length) (play(CLICK), game[pick - VOLUMES.length - 1]!.go());
    };
    // Capture: ahead of the menu's own keys on the window.
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [pick, rows, game]);
  const panes = PANES.map((names) => CONTROLS[0]!.groups.filter((g) => names.includes(g.title)));
  return (
    <div className="packBody settings">
      <div className="sackSheet" key={`a${pane}`}>
        <ControlsPane groups={panes[pane]!} />
        {pane === 1 && <KeyHints className="sackKeys" keys="R previous" />}
      </div>
      <div className="sackSheet" key={`b${pane}`}>
        <ControlsPane groups={panes[pane + 1]!} />
        {pane === 0 && <KeyHints className="sackKeys" keys="F next" />}
      </div>
      <div className="sackSheet">
        <SoundPane pick={pick} onPick={setPick} />
        <div className="panelOptions setGame">
          {game.map((o, i) => (
            <button key={o.label} type="button" className={`panelOption${pick === VOLUMES.length + 1 + i ? " picked" : ""}`} onClick={o.go}>
              <span className="panelOptionText">
                <span className="panelOptionName">{o.label}</span>
              </span>
            </button>
          ))}
        </div>
        {pick >= 0 && <KeyHints className="sackKeys" keys={pick < VOLUMES.length ? "A/D set" : "E select"} />}
      </div>
    </div>
  );
}
