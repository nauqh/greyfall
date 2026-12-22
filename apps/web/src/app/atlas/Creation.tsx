"use client";

import { attributes, type ItemName } from "@greyfall/engine";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

import type { SackItem } from "../../game/AtlasScene";
import { closeFold, sheetUp, useFold } from "../Fold";
import { CLICK, play, useTick } from "../sound";
import { CreationScene } from "./CreationScene";
import { ItemIcon } from "./ItemIcon";
import { KeyHints } from "./SidePanel";
import { STATS as ATTRIBUTE_ROWS } from "./LevelUp";
import { StatIcon } from "./statIcons";
import "./panel.css";
import "./prologue.css";
import "./rest.css";
import "./creation.css";

const STEPS = [
  { label: "Gift", title: "What did the sea leave you?" },
  { label: "Name", title: "What were you called?" },
] as const;

const NAMELESS = "Nameless";


/** A keycap; the word keys (Esc, Enter) are drawn wide. */
const START = attributes();

/**
 * Before the prologue: a gift and a name, kept for the run. Laid out as Dark Souls 1's Create Character on one
 * sheet of the pack's paper across the screen: the steps and the numbers ruled down the left, the step's choices on a slip
 * laid over the middle with what the cursor is on at its foot, and the captain on show in a window onto its shore at the right. Keyboard only, on the play keys, so it is practice.
 */
export function Creation({ gifts: giftsNow, onBegin, onDone, onLeave }: { gifts: () => SackItem[]; onBegin: (gift: ItemName, name: string) => void; onDone: () => void; onLeave: () => void }) {
  const [step, setStep] = useState(0);
  const [gift, setGift] = useState<ItemName | null>(null);
  const [name, setName] = useState("");
  const [begun, setBegun] = useState(false);
  // The ribbon fades its step in only once a step has turned: the first stands already hung, as the title left it.
  const [turned, setTurned] = useState(false);
  // While the paper moves under this screen it goes see-through, so the panes come in over it once it is half grown and
  // go out as it folds back.
  const fold = useFold();
  const [leaving, setLeaving] = useState(false);
  useLayoutEffect(sheetUp, []);
  // The focused row of this step's list, shown on the rock and in the numbers; the chosen one until a row has focus.
  const [at, setAt] = useState<number | null>(null);
  useTick(at);
  // Read at each render, so a scene still loading when this opened has its gifts by the time they are looked at.
  const gifts = giftsNow();

  const showGift = (step === 0 && at !== null && gifts[at]?.label) || gift;
  const giftShown = gifts.find((g) => g.label === showGift);
  const ready = !!gift;

  // Each list opens with its chosen row (or its first) in focus, so the keys work at once.
  const list = useRef<HTMLElement>(null);
  useEffect(() => {
    const rows = list.current;
    (rows?.querySelector<HTMLButtonElement>(".crOption.chosen") ?? rows?.querySelector<HTMLButtonElement>(".crOption"))?.focus({ preventScroll: true });
  }, [step]);

  const go = (to: number): void => {
    if (begun) return;
    if (to < 0) {
      if (leaving) return;
      setLeaving(true);
      void closeFold().then(onLeave);
      return;
    }
    setAt(null);
    setTurned(true);
    setStep(to);
  };
  const next = (): void => {
    if (!ready || begun) return;
    if (step < 1) return go(1);
    setBegun(true);
    onBegin(gift!, name.trim() || NAMELESS);
  };

  const choose = (): void => {
    if (!showGift) return;
    setGift(showGift);
    go(1);
  };

  // The play keys: W S walk the list, E chooses and goes on, Q backs, off the first step to the title. The game behind
  // hears none of it (its Space capture would eat a space typed in the name). In the name field the letters are the
  // field's own, so Esc backs there.
  const keys = (e: React.KeyboardEvent): void => {
    e.stopPropagation();
    if (begun) return e.preventDefault();
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (e.target instanceof HTMLInputElement) {
      if (k === "Escape" || (k === "Enter" && !e.nativeEvent.isComposing)) {
        e.preventDefault();
        if (!e.repeat) (k === "Enter" ? next : () => go(step - 1))();
      }
      return;
    }
    if (k === "Tab") return;
    e.preventDefault();
    if (e.repeat) return;
    if (k === "w" || k === "s") {
      const items = [...e.currentTarget.querySelectorAll<HTMLButtonElement>(".crList .crOption")];
      const i = items.indexOf(document.activeElement as HTMLButtonElement);
      items[(i + (k === "w" ? -1 : 1) + items.length) % items.length]?.focus();
    } else if (k === "q") go(step - 1);
    else if (k === "e" || k === "Enter") (play(CLICK), choose());
  };

  // The mouse as in the game: moving over a row puts the cursor on it, a click chooses it as E does. Move, not enter, so
  // a pane sliding in under a resting mouse never takes the row from the keys.
  const pointer = {
    onMouseMove: (e: React.MouseEvent<HTMLButtonElement>) => document.activeElement !== e.currentTarget && e.currentTarget.focus({ preventScroll: true }),
    onClick: () => (play(CLICK), choose()),
  };

  const told =
    step === 0
      ? (giftShown?.about ?? "One thing came ashore with you. The sea kept the rest.")
      : "No one in Aurum will know it. Say it anyway.";

  return (
    <div
      className={`prologue creation${begun ? " prologueEnd" : ""}${fold ? " crUnder" : ""}${fold?.dir === "open" && !fold.near ? " crWait" : ""}${leaving ? " crLeaving" : ""}`}
      role="dialog"
      aria-label={STEPS[step]!.title}
      onKeyDown={keys}
      // A click would blur the focused row and leave the keys to the game behind.
      onMouseDown={(e) => e.preventDefault()}
      onAnimationEnd={(e) => e.target === e.currentTarget && begun && onDone()}
    >
      <div className="crSheet">
        <h1 key={step} className={`crHead${turned ? " turn" : ""}`}>
          {STEPS[step]!.label}
        </h1>

        <aside className="crLedger" aria-label="Your character">
          <ol className="crFields" aria-label="Steps">
            {STEPS.map((s, i) => (
              <li key={s.label} className={i === step ? "on" : undefined} aria-current={i === step ? "step" : undefined}>
                <span>{s.label}</span>
                <b>{i === 0 ? (gift ?? "-") : name.trim() || (step === 1 ? NAMELESS : "-")}</b>
              </li>
            ))}
          </ol>
          <ul className="crRows" aria-label="Attributes">
            {ATTRIBUTE_ROWS.map((s) => (
              <li key={s.stat}>
                <span className="statFrame">
                  <StatIcon stat={s.icon} size={22} mono />
                </span>
                <span>{s.name}</span>
                <b>{START[s.stat]}</b>
              </li>
            ))}
          </ul>
        </aside>

        <section ref={list} className="crList" aria-label={STEPS[step]!.title}>
          {step === 0 && (
            <div className="crOptions">
              {gifts.map((g, i) => (
                <button key={g.label} type="button" className={`crOption${g.label === gift ? " chosen" : ""}`} aria-pressed={g.label === gift} onFocus={() => setAt(i)} {...pointer}>
                  <ItemIcon icon={g.icon} size={32} />
                  <span className="panelOptionText">
                    <span className="panelOptionName">{g.label}</span>
                    <span className="panelOptionNote">{g.gives}</span>
                  </span>
                </button>
              ))}
            </div>
          )}
          {step === 1 && (
            <form className="crName" onSubmit={(e) => e.preventDefault()}>
              <input autoFocus aria-label="Name" value={name} maxLength={16} placeholder={NAMELESS} spellCheck={false} autoComplete="off" onChange={(e) => setName(e.target.value)} />
              <span className="panelOptionNote">Up to 16 letters. Left blank, you are {NAMELESS}.</span>
            </form>
          )}
          <p key={`${step}:${showGift}`} className="crAbout">
            {told}
          </p>
        </section>

        <CreationScene gift={giftShown} />
        <div className="crFoot">
          <span className="crKeys">
            {step === 1 && <span>Type a name</span>}
            <KeyHints
              className="crKeys"
              keys={step === 0 ? "W/S move   E choose   Q title" : "Enter come ashore   Esc back"}
            />
          </span>
        </div>
      </div>
    </div>
  );
}
