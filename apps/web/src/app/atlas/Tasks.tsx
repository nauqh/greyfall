import { AREAS, heading, noticeFacts, taskLog, wayOn, type AreaId, type Task } from "@greyfall/engine";
import { useEffect, useRef, useState } from "react";

import { useTick } from "../sound";
import { typing } from "./Sack";
import { KeyHints } from "./SidePanel";
import { LandBanner } from "./TravelMap";
import "./sack.css";

/** What the quest log reads: the world flags, the bosses slain, the talks heard and the places reached (`harbourReached`),
 *  as the scene keeps them. */
export function facts(): Set<string> {
  const kept = (key: string): string[] => JSON.parse(localStorage.getItem(key) ?? "[]");
  try {
    const board = JSON.parse(localStorage.getItem("greyfall.notices") ?? "{}");
    return new Set<string>([...kept("greyfall.flags"), ...kept("greyfall.slain"), ...kept("greyfall.heard"), ...kept("greyfall.visited").map((a) => `${a}Reached`), ...noticeFacts(board)]);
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

/** The task the compass follows: the one picked to track while it is still open, else the first open one. "" is none. */
export function trackedTask(saved: string | null): ReturnType<typeof taskLog>[number] | null {
  if (saved === "") return null;
  const open = taskLog(facts()).filter((s) => !s.done);
  return open.find((s) => s.task.id === saved) ?? open[0] ?? null;
}

export interface TaskNote {
  head: "New quest" | "Quest updated" | "Quest completed";
  title: string;
  land: Task["land"];
  /** The step just ticked off. */
  step?: string;
}

/** After The Witcher 3's corner notice: a task shown, a step of one ticked off, or one done, told once each in turn. The
 *  log as first read is taken as already told. Returns the note up now and the call that lets it go. */
export function useTaskNotes(on: boolean): [TaskNote | undefined, () => void] {
  const seen = useRef<Map<string, { done: boolean; steps: boolean[] }> | null>(null);
  const [notes, setNotes] = useState<TaskNote[]>([]);
  useEffect(() => {
    if (!on) return;
    const log = taskLog(facts());
    const was = seen.current;
    seen.current = new Map(log.map((s) => [s.task.id, { done: s.done, steps: s.steps }]));
    if (!was) return;
    const told: TaskNote[] = [];
    for (const { task, done, steps } of log) {
      const before = was.get(task.id);
      if (!before) told.push({ head: done ? "Quest completed" : "New quest", title: task.title, land: task.land });
      else if (done && !before.done) told.push({ head: "Quest completed", title: task.title, land: task.land });
      else if (!done) {
        const ticked = task.steps.filter((_, i) => steps[i] && !before.steps[i]).at(-1);
        if (ticked) told.push({ head: "Quest updated", title: task.title, land: task.land, step: ticked.text });
      }
    }
    // A task done before the ones it opens.
    const order = ["Quest completed", "Quest updated", "New quest"];
    told.sort((a, b) => order.indexOf(a.head) - order.indexOf(b.head));
    if (told.length) setNotes((n) => [...n, ...told]);
  });
  return [notes[0], () => setNotes((n) => n.slice(1))];
}

/**
 * The tasks' page of the field menu, after The Witcher 3's journal: the tasks listed down one sheet and the picked
 * one's road told beside it. E follows the picked task or lets the followed one go.
 */
export function TasksPage({ area, tracked, onTrack }: { area: AreaId; tracked: string | null; onTrack: (id: string) => void }) {
  const [pick, setPick] = useState(0);
  useTick(pick);
  const log = taskLog(facts());
  const at = Math.min(pick, log.length - 1);
  const picked = log[at];
  const way = picked && !picked.done ? heading(picked) : null;
  const where = picked && AREAS.find((a) => a.id === (way ?? picked.task.to))!;
  const track = useRef(onTrack);
  track.current = onTrack;
  const following = !!picked && picked.task.id === tracked;
  const trackable = picked && !picked.done ? (following ? "" : picked.task.id) : null;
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
      <div className="packBody tasks">
        <section className="sackSheet taskList" aria-label="Quests">
          {log.map(({ task, done, steps }, i) => (
            <div key={task.id}>
              {(i === 0 || done !== log[i - 1]!.done || (!done && !!task.side !== !!log[i - 1]!.task.side)) && <h3>{done ? "Done" : task.side ? "Side roads" : "The road"}</h3>}
              <button
                type="button"
                ref={i === at ? (el) => el?.scrollIntoView({ block: "nearest" }) : undefined}
                className={`taskRow${done ? " done" : ""}`}
                aria-pressed={i === at}
                onMouseEnter={() => setPick(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => setPick(i)}
              >
                <LandBanner land={task.land} />
                <b>{task.title}</b>
                <small>
                  {task.land}
                  {task.id === tracked && <i className="taskTracked"> Tracked</i>}
                </small>
                <span className="taskSteps">
                  {steps.filter(Boolean).length}/{steps.length}
                </span>
              </button>
            </div>
          ))}
        </section>
        {picked && (
          <section className="sackSheet sackNote taskNote" aria-live="polite">
            <header>
              <LandBanner land={picked.task.land} />
              <span>
                <b>{picked.task.title}</b>
                <small>{picked.task.land}</small>
              </span>
            </header>
            {picked.told.map((t) => (
              <p key={t}>{t}</p>
            ))}
            <ul>
              {picked.task.steps.map((s, i) => (
                <li key={s.text} className={picked.steps[i] ? "done" : !picked.done && i > picked.steps.indexOf(false) ? "ahead" : undefined}>
                  {s.text}
                </li>
              ))}
            </ul>
          </section>
        )}
        {where && (
          <section className="sackSheet taskPlace" aria-label="Where">
            <h3>Where</h3>
            <b>{where.name}</b>
            {where.land !== where.name && <small>{where.land}</small>}
            <p>{where.blurb}</p>
            {way && <p className="taskWay">{wayWords(area, way)}</p>}
          </section>
        )}
      </div>
      <KeyHints className="sackKeys" keys={trackable === null ? "W/S pick   Esc close" : `W/S pick   E ${following ? "unfollow" : "follow"}   Esc close`} />
    </>
  );
}
