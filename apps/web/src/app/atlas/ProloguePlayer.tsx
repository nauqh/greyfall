"use client";

import { useEffect, useRef, useState } from "react";

import { PROLOGUE } from "@greyfall/engine";

import { packUrl } from "../../game/art";
import { PLATES, ProloguePlate } from "./ProloguePlate";
import { Tide } from "./Tide";
import "./prologue.css";

const HOLD_KEYS = [" ", "Enter", "Escape"];
/** Bare paper before a screen, a paragraph's fade on, time to read the last one, then the screen's fade out. */
const GAP_MS = 1500;
const FADE_MS = 1800;
const TAIL_MS = 1200;
/** 360 ms a word is about 165 words a minute: the slow end of the 160-180 wpm reading band. */
const WORD_MS = 360;
/** Between one word starting to come up and the next: well ahead of the reader. */
const INK_MS = 55;
/** After a paragraph has had its reading time, before the next one starts to come up. */
const PARA_MS = 900;

const readMs = (p: string): number => p.split(/\s+/).length * WORD_MS;

// A capture group, so split keeps the names at the odd indices.
const LAND = new RegExp(`\\b(${Object.keys(PROLOGUE.lands).join("|")})\\b`);
/** A paragraph's words, each inked in a little after the one before it. */
const inked = (p: string) => {
  let n = 0;
  return p.split(LAND).flatMap((s, i) =>
    s.split(/(\s+)/).map((word, j) =>
      word.trim() ? (
        <span key={`${i}.${j}`} className={i % 2 ? "prologueLand" : undefined} style={{ "--land": i % 2 ? PROLOGUE.lands[s] : undefined, animationDelay: `${n++ * INK_MS}ms` } as React.CSSProperties}>
          {word}
        </span>
      ) : (
        word
      ),
    ),
  );
};

/** Pieces of surf along the page's foot, enough to span the widest screen at 128px each. */
const SURF = Array.from({ length: 24 }, (_, i) => i);

/** The opening cutscene, after Dark Souls 1: narration on a sheet over a picture for each screen, then the tide over it, the title come up in the water,
 *  and the water drained away onto the game. */
/** `wait`: held on bare paper, deaf to keys, while the creation screen still fades out over it. `ready`: the game
 *  behind has drawn; a prologue skipped sooner holds under the water till then, so it never drains onto the game's
 *  loading clouds. */
/** `story`: the epilogue plays on the same paper. */
export function Prologue({ story = PROLOGUE, wait = false, ready = true, onReveal, onDone }: { story?: { screens: readonly (readonly string[])[]; title: string; subtitle?: string }; wait?: boolean; ready?: boolean; onReveal: () => void; onDone: () => void }) {
  const { screens, title, subtitle } = story;
  const [b, setB] = useState(0);
  const [end, setEnd] = useState(false);
  const [hold, setHold] = useState(false);
  /** How many of the screen's paragraphs are up; the screen fades out once all are, and have been read. */
  const [shown, setShown] = useState(0);
  const [leaving, setLeaving] = useState(false);
  /** The tide is over the whole screen, and the paper under it gone. */
  const [covered, setCovered] = useState(false);
  const downAt = useRef(0);
  const screen = screens[b];
  const opening = story === PROLOGUE;

  const nextScreen = (): void => {
    setB(b + 1);
    setShown(0);
    setLeaving(false);
  };

  // A click or a key brings up the next paragraph, or after the last, the next screen.
  const next = (): void => {
    if (end) return;
    if (!screen) setEnd(true);
    else if (shown < screen.length) setShown(shown + 1);
    else nextScreen();
  };

  // Each paragraph comes up once the one before it has been read, counted from when that one came up.
  useEffect(() => {
    if (!screen || end || wait) return;
    const t = leaving
      ? setTimeout(nextScreen, TAIL_MS)
      : shown < screen.length
        ? setTimeout(() => setShown(shown + 1), shown ? readMs(screen[shown - 1]!) + PARA_MS : opening ? 550 : GAP_MS)
        : setTimeout(() => setLeaving(true), FADE_MS + readMs(screen[shown - 1]!));
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [b, shown, leaving, end, wait]);

  // The paper starts to lift, or the water to drain: the game behind it begins its opening shot.
  const washed = end && ready && (covered || !opening);
  useEffect(() => {
    if (washed) onReveal();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [washed]);

  useEffect(() => {
    // Captured on the window ahead of the game's own keys, so nothing behind the cutscene hears them.
    if (end || wait) return;
    const down = (e: KeyboardEvent): void => {
      e.stopPropagation();
      if (HOLD_KEYS.includes(e.key)) {
        e.preventDefault();
        if (!e.repeat) {
          downAt.current = performance.now();
          setHold(true);
        }
      } else if (!e.repeat) next();
    };
    const up = (e: KeyboardEvent): void => {
      e.stopPropagation();
      if (!HOLD_KEYS.includes(e.key)) return;
      setHold(false);
      if (e.key !== "Escape" && performance.now() - downAt.current < 300) next();
    };
    window.addEventListener("keydown", down, true);
    window.addEventListener("keyup", up, true);
    return () => {
      window.removeEventListener("keydown", down, true);
      window.removeEventListener("keyup", up, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [b, shown, end, wait]);

  const page = Math.min(b, screens.length - 1);
  const words = screen && (
    <div key={b} className={`prologueText${leaving ? " prologueLeaving" : ""}`} aria-live="polite">
      {/* All laid out from the start, so the screen does not shift as each comes up. One cut short is inked in full. */}
      {screen.map((p, i) => (
        <p key={i} className={i >= shown ? "prologueHidden" : i < shown - 1 ? "prologueInked" : undefined}>
          {inked(p)}
        </p>
      ))}
    </div>
  );

  return (
    <div
      className={`prologue ${opening ? "prologueOpening" : `prologueStory${washed ? " prologueEnd" : ""}`}${covered ? " prologueUnder" : ""}`}
      role="dialog"
      aria-label={opening ? "Prologue" : "Epilogue"}
      onClick={next}
      onAnimationEnd={(e) => e.target === e.currentTarget && washed && onDone()}
    >
      {opening && !covered && (
        <>
          {/* The one before stays under the one coming up; the one after is there to fetch its art. */}
          {PLATES.map((p, i) => Math.abs(i - page) <= 1 && <ProloguePlate key={i} plate={p} live={i === page} />)}
          <div className={`prologueSheet${screen ? "" : " prologueLeaving"}`}>
            <h2 className="prologueHead">
              <span key={page} className={wait ? "prologueHidden" : leaving ? "prologueLeaving" : undefined}>
                {PROLOGUE.heads[page]}
              </span>
            </h2>
            {words}
          </div>
        </>
      )}
      {!opening && words}
      {opening && (end || !screen) && <Tide out={washed} onCovered={() => setCovered(true)} onGone={onDone} />}
      {!screen && (
        // Its fade is on a wrapper, so a title cut short never jumps to full before it goes.
        <div className={opening && washed ? "prologueSink" : undefined}>
          <div className="prologueTitle" onAnimationEnd={(e) => e.target === e.currentTarget && setEnd(true)}>
            <h1>{title}</h1>
            {subtitle && <p>{subtitle}</p>}
          </div>
        </div>
      )}
      {!opening && (
        <div className="prologueSurf" aria-hidden="true" style={{ "--foam": `url("${packUrl("Terrain/Tileset/Water Foam.png")}")` } as React.CSSProperties}>
          {SURF.map((i) => (
            <i key={i} />
          ))}
        </div>
      )}
      {hold && !end && (
        <div className="prologueSkip" aria-hidden="true">
          Hold to skip
          <i onAnimationEnd={() => setEnd(true)} />
        </div>
      )}
    </div>
  );
}
