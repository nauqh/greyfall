import { AREAS, TASKS, taskLog, wayOn, type AreaId } from "@greyfall/engine";
import { useEffect, useRef, useState } from "react";

import { useTick } from "../sound";
import { typing, useDrawer } from "./Sack";
import { KeyHints } from "./SidePanel";
import { LandBanner } from "./TravelMap";
import "./sack.css";

/** What the task log reads: the world flags and the bosses slain, as the scene keeps them. */
export function facts(): Set<string> {
  try {
    return new Set<string>([...JSON.parse(localStorage.getItem("greyfall.flags") ?? "[]"), ...JSON.parse(localStorage.getItem("greyfall.slain") ?? "[]")]);
  } catch {
    return new Set();
  }
}

const STEP: Record<string, number> = { w: -1, arrowup: -1, s: 1, arrowdown: 1 };

/** An area's name mid-sentence: "the Chapel Ward", "Lanternport". */
const place = (id: AreaId): string => AREAS.find((a) => a.id === id)!.name.replace(/^The /, "the ");

/** The first step of the road from where the captain stands, in words. */
function wayWords(from: AreaId, to: AreaId): string {
  if (from === to) return `Here, in ${place(to)}.`;
  const e = wayOn(from, to, facts());
  return e ? `From ${place(from)}, take the ${e.name.replace(/^The /, "")}.` : "No road open from here yet.";
}

/** The task the compass follows: the one picked to track while it is still open, else the first open one. */
export function trackedTask(saved: string | null): ReturnType<typeof taskLog>[number] | null {
  const open = taskLog(facts()).filter((s) => !s.done);
  return open.find((s) => s.task.id === saved) ?? open[0] ?? null;
}

/**
 * The task log, after The Witcher 3's journal: a drawer over the left like the sack, the tasks listed down one sheet
 * and the picked one's road told beside it. J steps through: the tracked task under the compass, then this log, then
 * neither. Tab hands over to the sack.
 */
export function Tasks({ area, tracked, brief, onBrief, onCover, onTrack }: { area: AreaId; tracked: string | null; brief: boolean; onBrief: (shown: boolean) => void; onCover: (cover: number) => void; onTrack: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const now = useRef({ open, brief, onBrief });
  now.current = { open, brief, onBrief };
  const { mounted, shown, panelRef, onTransitionEnd } = useDrawer(open, onCover);
  const [pick, setPick] = useState(0);
  useTick(open ? pick : null);
  const log = open ? taskLog(facts()) : [];
  const at = Math.min(pick, log.length - 1);
  const picked = log[at];
  const way = picked && !picked.done ? picked.task.to : null;
  const track = useRef(onTrack);
  track.current = onTrack;
  const trackable = picked && !picked.done && picked.task.id !== tracked ? picked.task.id : null;
  useEffect(() => {
    const key = (e: KeyboardEvent): void => {
      if (typing(e.target) || e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
      const k = e.key.toLowerCase();
      if (k === "j") {
        const { open, brief, onBrief } = now.current;
        if (open) {
          setOpen(false);
          onBrief(false);
        } else if (brief) setOpen(true);
        else onBrief(true);
      }
      else if (k === "escape" || k === "tab") setOpen(false);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent): void => {
      if (typing(e.target) || e.ctrlKey || e.altKey || e.metaKey) return;
      const k = e.key.toLowerCase();
      if (k === "e" && trackable && !e.repeat) return track.current(trackable);
      const d = STEP[k];
      if (d === undefined) return;
      e.preventDefault();
      setPick((p) => Math.max(0, Math.min(p + d, log.length - 1)));
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [open, log.length, trackable]);
  return (
    mounted && (
      <div ref={panelRef} className={`sack tasks${shown ? " shown" : ""}`} role="dialog" aria-label="Tasks" onTransitionEnd={onTransitionEnd}>
        <header className="sackTop">
          <h2 className="sackTitle">Tasks</h2>
          <span className="taskCount">
            <b>{log.filter((s) => s.done).length}</b> of {TASKS.length} done
          </span>
        </header>
        <div className="sackBody">
          <section className="sackSheet taskList" aria-label="Tasks">
            {log.map(({ task, done, steps }, i) => (
              <div key={task.id}>
                {(i === 0 || done !== log[i - 1]!.done) && <h3>{done ? "Done" : "The road"}</h3>}
                <button
                  type="button"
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
              <p>{picked.task.text}</p>
              {way && <p className="taskWay">{wayWords(area, way)}</p>}
              <ul>
                {picked.task.steps.map((s, i) => (
                  <li key={s.text} className={picked.steps[i] ? "done" : undefined}>
                    {s.text}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        <KeyHints className="sackKeys" keys={trackable ? "W/S pick   E track   J close" : "W/S pick   J close"} />
      </div>
    )
  );
}
