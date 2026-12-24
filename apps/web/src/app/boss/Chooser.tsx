"use client";

import { BEASTS, LORE, SANCTUARIES } from "@greyfall/engine";
import { useEffect, useRef, useState } from "react";

import type { Trial } from "../../game/trials";
import { Avatar } from "../atlas/Bestiary";
import { KeyHints, SidePanel, useCursor } from "../atlas/SidePanel";
import { paint, warmScene } from "./illustration";
import "../atlas/rest.css";
import "./chooser.css";

function Illustration({ kind }: { kind: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => paint(ref.current!, kind, window.matchMedia("(prefers-reduced-motion: reduce)").matches), [kind]);
  return <canvas ref={ref} className="foeArt" role="img" aria-label={BEASTS[kind]!.name} />;
}

/** Rested at a standing stone: its foes in the bonfire's list, the one picked shown in a picture beside it. */
export function Chooser({ first, onFight, onBack }: { first: Trial; onFight: (foe: Trial) => void; onBack: () => void }) {
  const hall = SANCTUARIES.find((s) => (s.foes as readonly string[]).includes(first))!;
  const [pick, setPick] = useState(0);
  const foe = hall.foes[pick]!;
  useEffect(() => hall.foes.forEach(warmScene), [hall]);
  // Caught first, so the captain does not walk or act behind it.
  useEffect(() => {
    const key = (e: KeyboardEvent): void => {
      const k = e.key.toLowerCase();
      const move = k === "w" || k === "arrowup" ? -1 : k === "s" || k === "arrowdown" ? 1 : 0;
      if (move) setPick((pick + move + hall.foes.length) % hall.foes.length);
      else if (k === "e" || k === "enter") !e.repeat && onFight(foe);
      else if (k === "escape" || k === "q") onBack();
      else if (k !== "tab") return;
      if (k !== "tab") e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  });
  return (
    <div className="chooser">
      <div className="foeStage">
        <Illustration key={foe} kind={foe} />
      </div>
      <div className="sideDock">
        <SidePanel
          kicker="Standing stone"
          name={hall.name}
          badge={<Avatar key={foe} kind={foe} size={72} />}
          options={hall.foes.map((f) => ({ label: BEASTS[f]!.name }))}
          pick={pick}
          onPick={setPick}
          onChoose={(i) => onFight(hall.foes[i]!)}
          cursor={useCursor(pick)}
          className="bonfirePanel foePanel"
          foot={<KeyHints className="panelKeys" keys="W/S navigate   E select   Q back" onKey={{ E: () => onFight(foe), Q: onBack }} />}
        >
          <div className="foeAbout" key={foe} aria-live="polite">
            <p>{BEASTS[foe]!.about}</p>
            <p>{LORE[foe]![1]}</p>
          </div>
        </SidePanel>
      </div>
    </div>
  );
}
