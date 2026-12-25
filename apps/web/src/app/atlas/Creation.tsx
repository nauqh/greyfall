"use client";

import type { ItemName } from "@greyfall/engine";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

import type { SackItem } from "../../game/AtlasScene";
import { closeFold, FIRST_ASK, sheetUp, useFold } from "../Fold";
import { CLICK, play, useTick } from "../sound";
import { CreationScene } from "./CreationScene";
import { PLATES, fetchPlate } from "./ProloguePlate";
import { ItemIcon } from "./ItemIcon";
import { KeyHints } from "./SidePanel";
import "./panel.css";
import "./prologue.css";
import "./rest.css";
import "./creation.css";

/** What each step asks: the gift, then the name. */
const STEPS = [FIRST_ASK, "What were you called?"] as const;

const NAMELESS = "Nameless";

/** Moves `el` onto `target`'s place and size, each measured from its own sheet's corner if it is on one. */
function carry(el: Element, target: Element, sheet?: Element, targetSheet?: Element): void {
  const place = (e: Element, on?: Element) => {
    const [r, o] = [e.getBoundingClientRect(), on?.getBoundingClientRect()];
    return { left: `${r.left - (o?.left ?? 0)}px`, top: `${r.top - (o?.top ?? 0)}px`, width: `${r.width}px`, height: `${r.height}px`, borderImageWidth: getComputedStyle(e).borderImageWidth };
  };
  // Over a little before the sea has cleared (prologueSea), so it is at rest when the prologue's takes its place.
  el.animate([place(el, sheet), place(target, targetSheet)], { delay: 200, duration: 1150, easing: "cubic-bezier(0.65, 0, 0.2, 1)", fill: "both" });
}

/**
 * Before the prologue: a gift and a name, kept for the run. The step's question on the ribbon, its choices and what
 * the cursor is on, on one sheet at the left; the captain stands on its islet in the open sea beside
 * it. On the play keys, so it is practice.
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
  const sheet = useRef<HTMLDivElement>(null);
  useEffect(() => fetchPlate(PLATES[0]!), []);
  // Begun, the paper and its ribbon go over to where the prologue's stand (prologue.css has the rest of the way out).
  useLayoutEffect(() => {
    const [paper, onto] = [sheet.current!, document.querySelector(".prologueOpening .prologueSheet")];
    if (!begun || !onto || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    carry(paper, onto);
    carry(paper.querySelector(".crHead")!, onto.querySelector(".prologueHead")!, paper, onto);
  }, [begun]);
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

  const pick = (): void => {
    play(CLICK);
    choose();
  };

  // The play keys: W S walk the list, E selects and goes on, Q or Esc backs, off the first step to the title. The game behind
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
    } else if (k === "q" || k === "Escape") go(step - 1);
    else if (k === "e" || k === "Enter") pick();
  };

  // The mouse as in the game: moving over a row puts the cursor on it, a click chooses it as E does. Move, not enter, so
  // a pane sliding in under a resting mouse never takes the row from the keys.
  const pointer = {
    onMouseMove: (e: React.MouseEvent<HTMLButtonElement>) => document.activeElement !== e.currentTarget && e.currentTarget.focus({ preventScroll: true }),
    onClick: pick,
  };

  const told =
    step === 0
      ? (giftShown?.about ?? "One thing came ashore with you. The sea kept the rest.")
      : "No one in Aurum will know it. Say it anyway.";

  return (
    <div
      className={`prologue creation${begun ? " prologueEnd" : ""}${fold ? " crUnder" : ""}${fold?.dir === "open" && !fold.near ? " crWait" : ""}${leaving ? " crLeaving" : ""}`}
      role="dialog"
      aria-label={STEPS[step]}
      onKeyDown={keys}
      // A click would blur the focused row and leave the keys to the game behind.
      onMouseDown={(e) => e.preventDefault()}
      onAnimationEnd={(e) => e.target === e.currentTarget && begun && onDone()}
    >
      <div ref={sheet} className="crSheet">
        <h1 key={step} className={`crHead${turned ? " turn" : ""}`}>
          <span>{STEPS[step]}</span>
        </h1>

        <section ref={list} className="crList" aria-label={STEPS[step]}>
          {step === 0 && (
            <div className="crOptions">
              {gifts.map((g, i) => (
                <button key={g.label} type="button" className={`crOption${g.label === gift ? " chosen" : ""}`} aria-pressed={g.label === gift} onFocus={() => setAt(i)} {...pointer}>
                  <span className="crSlot">
                    <ItemIcon icon={g.icon} size={32} />
                  </span>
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
              {giftShown && (
                <div className="crKept">
                  <span className="crSlot">
                    <ItemIcon icon={giftShown.icon} size={32} />
                  </span>
                  <span className="panelOptionText">
                    <span className="panelOptionName">{giftShown.label}</span>
                    <span className="panelOptionNote">{giftShown.gives}</span>
                  </span>
                </div>
              )}
            </form>
          )}
          <p key={`${step}:${showGift}`} className="crAbout">
            {told}
          </p>
        </section>

        <div className="crFoot">
          {step === 1 && <span>Type a name</span>}
          <KeyHints
            className="crKeys"
            keys={step === 0 ? "W/S move   E select   Q back" : "Enter come ashore"}
            onKey={{ E: pick, Enter: next, Q: () => go(-1) }}
          />
          {step === 1 && (
            <button type="button" className="keyHint" onClick={() => go(0)}>
              Back
            </button>
          )}
        </div>
      </div>

      <CreationScene gift={giftShown} name={name.trim() || NAMELESS} />
    </div>
  );
}
