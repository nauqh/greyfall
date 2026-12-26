import { journeyStorage } from "../../shared/journey";
import { AREAS, heading, noticeFacts, taskOn, questLog, wayOn, type AreaId, type Quest } from "@greyfall/engine";
import { useEffect, useRef, useState } from "react";

import { useTick } from "../sound";
import { typing } from "./Sack";
import { KeyHints } from "./SidePanel";
import { LandBanner } from "./TravelMap";
import "./sack.css";

/** What the quest log reads: the world flags, the bosses slain, the talks heard, the places reached (`harbourReached`)
 *  and the bosses met (`minotaurMet`), as the scene keeps them. */
export function facts(): Set<string> {
  const kept = (key: string): string[] => JSON.parse(journeyStorage().getItem(key) ?? "[]");
  try {
    const board = JSON.parse(journeyStorage().getItem("greyfall.notices") ?? "{}");
    return new Set<string>([...kept("greyfall.flags"), ...kept("greyfall.slain"), ...kept("greyfall.heard"), ...kept("greyfall.visited").map((a) => `${a}Reached`), ...kept("greyfall.met").map((k) => `${k}Met`), ...noticeFacts(board)]);
  } catch {
    return new Set();
  }
}

const STEP: Record<string, number> = { w: -1, arrowup: -1, s: 1, arrowdown: 1 };

/** An area's name mid-sentence: "the Chapel Ward", "Lanternport". */
const place = (id: AreaId): string => AREAS.find((a) => a.id === id)!.name.replace(/^The /, "the ");

/** The first step of the road from where the captain stands, in words. */
export function wayWords(from: AreaId, to: AreaId): string {
  if (from === to) return `Here, in ${place(to)}.`;
  const e = wayOn(from, to, facts());
  return e ? `From ${place(from)}, take the ${e.name.replace(/^The /, "")}.` : "No road open from here yet.";
}

/** The quest the way mark follows: the one picked to track while it is still open, else the first open one. "" is none. */
export function trackedQuest(saved: string | null): ReturnType<typeof questLog>[number] | null {
  if (saved === "") return null;
  const open = questLog(facts()).filter((s) => !s.done);
  return open.find((s) => s.quest.id === saved) ?? open[0] ?? null;
}

export interface QuestNote {
  head: "New quest" | "Quest updated" | "Quest completed";
  title: string;
  land: Quest["land"];
  /** The task just ticked off. */
  task?: string;
}

/** After The Witcher 3's corner notice: a quest shown, a task of one ticked off, or one done, told once each in turn. The
 *  log as first read is taken as already told. Returns the note up now and the call that lets it go. */
export function useQuestNotes(on: boolean): [QuestNote | undefined, () => void] {
  const seen = useRef<Map<string, { done: boolean; tasks: boolean[] }> | null>(null);
  const [notes, setNotes] = useState<QuestNote[]>([]);
  useEffect(() => {
    if (!on) return;
    const log = questLog(facts());
    const was = seen.current;
    seen.current = new Map(log.map((s) => [s.quest.id, { done: s.done, tasks: s.tasks }]));
    if (!was) return;
    const told: QuestNote[] = [];
    for (const { quest, done, tasks } of log) {
      const before = was.get(quest.id);
      if (!before) told.push({ head: done ? "Quest completed" : "New quest", title: quest.title, land: quest.land });
      else if (done && !before.done) told.push({ head: "Quest completed", title: quest.title, land: quest.land });
      else if (!done) {
        const ticked = quest.tasks.filter((_, i) => tasks[i] && !before.tasks[i]).at(-1);
        if (ticked) told.push({ head: "Quest updated", title: quest.title, land: quest.land, task: ticked.text });
      }
    }
    // A quest done before the ones it opens.
    const order = ["Quest completed", "Quest updated", "New quest"];
    told.sort((a, b) => order.indexOf(a.head) - order.indexOf(b.head));
    if (told.length) setNotes((n) => [...n, ...told]);
  });
  return [notes[0], () => setNotes((n) => n.slice(1))];
}

/**
 * The quests' page of the field menu, after The Witcher 3's journal: the quests listed down one sheet and the picked
 * one's road told beside it. E follows the picked quest or lets the followed one go.
 */
export function QuestsPage({ area, tracked, onTrack }: { area: AreaId; tracked: string | null; onTrack: (id: string) => void }) {
  const [pick, setPick] = useState(0);
  useTick(pick);
  const log = questLog(facts());
  const at = Math.min(pick, log.length - 1);
  const picked = log[at];
  const current = picked && !picked.done ? taskOn(picked.tasks) : -1;
  const way = picked && !picked.done ? heading(picked) : null;
  const where = picked && AREAS.find((a) => a.id === (way ?? picked.quest.to))!;
  const track = useRef(onTrack);
  track.current = onTrack;
  const following = !!picked && picked.quest.id === tracked;
  const trackable = picked && !picked.done ? (following ? "" : picked.quest.id) : null;
  useEffect(() => {
    const key = (e: KeyboardEvent): void => {
      if (typing(e.target) || e.ctrlKey || e.altKey || e.metaKey) return;
      const k = e.key.toLowerCase();
      if (k === "e" && trackable !== null && !e.repeat) return track.current(trackable);
      const d = STEP[k];
      if (d === undefined) return;
      e.preventDefault();
      setPick((p) => Math.max(0, Math.min(p + d, log.length - 1)));
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [log.length, trackable]);
  return (
    <>
      <div className="packBody quests">
        <section className="sackSheet questList" aria-label="Quests">
          {log.map(({ quest, done, tasks }, i) => (
            <div key={quest.id}>
              {(i === 0 || done !== log[i - 1]!.done || (!done && !!quest.side !== !!log[i - 1]!.quest.side)) && <h3>{done ? "Done" : quest.side ? "Side roads" : "The road"}</h3>}
              <button
                type="button"
                ref={i === at ? (el) => el?.scrollIntoView({ block: "nearest" }) : undefined}
                className={`questRow${done ? " done" : ""}`}
                aria-pressed={i === at}
                onMouseEnter={() => setPick(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => setPick(i)}
              >
                <LandBanner land={quest.land} />
                <b>{quest.title}</b>
                <small>
                  {quest.land}
                  {quest.id === tracked && <i className="questTracked"> Tracked</i>}
                </small>
                <span className="questCount">
                  {tasks.filter(Boolean).length}/{tasks.length}
                </span>
              </button>
            </div>
          ))}
        </section>
        {picked && (
          <section className="sackSheet sackNote questNote" aria-live="polite" onMouseDown={(e) => e.preventDefault()}>
            <header>
              <LandBanner land={picked.quest.land} />
              <span>
                <b>{picked.quest.title}</b>
                <small>{picked.quest.land}</small>
              </span>
            </header>
            {picked.told.map((t) => (
              <p key={t}>{t}</p>
            ))}
            <ul>
              {picked.quest.tasks.map((s, i) =>
                picked.tasks[i] || i === current ? (
                  <li key={s.text} className={picked.tasks[i] ? "done" : undefined}>
                    {s.text}
                  </li>
                ) : null,
              )}
            </ul>
            {trackable !== null && <KeyHints className="sackKeys" keys={`E ${following ? "unfollow" : "follow"}`} onKey={{ E: () => onTrack(trackable) }} />}
          </section>
        )}
        {where && (
          <section className="sackSheet questPlace" aria-label="Where">
            <h3>Where</h3>
            <b>{where.name}</b>
            {where.land !== where.name && <small>{where.land}</small>}
            <p>{where.blurb}</p>
            {way && <p className="questWay">{wayWords(area, way)}</p>}
          </section>
        )}
      </div>
    </>
  );
}
