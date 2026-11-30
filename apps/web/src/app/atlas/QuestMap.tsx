"use client";

import { AREAS, TASKS, taskLog, type AreaId, type Fact, type Task } from "@greyfall/engine";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { typing } from "./Sack";
import { facts, wayWords } from "./Tasks";
import { LandBanner } from "./TravelMap";
import "./questmap.css";

/** The task a fact comes from: the one whose id it is, or whose "done" or a step's it is in. */
const source = (f: Fact): Task | undefined => TASKS.find((t) => t.id === f || t.done.includes(f) || t.steps.some((s) => s.done.includes(f)));
const needs = (t: Task): Task[] => [...new Set((t.after ?? []).map(source).filter((s): s is Task => !!s && s !== t))];
const depth = (t: Task): number => Math.max(-1, ...needs(t).map(depth)) + 1;
// The road's tasks head each column, its side roads under them.
const COLUMNS = [...TASKS.filter((t) => !t.side), ...TASKS.filter((t) => t.side)].reduce<Task[][]>((cols, t) => {
  (cols[depth(t)] ??= []).push(t);
  return cols;
}, []);
const EDGES = TASKS.flatMap((t) => needs(t).map((n) => [n.id, t.id] as const));
const areaName = (id: AreaId): string => AREAS.find((a) => a.id === id)?.name ?? id;

/**
 * Dev mode's task log: the whole road to the Grey Warlord on one board, each task a card in the column of what opens
 * it, with its whole entry and every fact it reads ticked or crossed. J opens and shuts it, as the log does off the dev route.
 */
export function QuestMap({ area, tracked, onOpen }: { area: AreaId; tracked: string | null; onOpen: (open: boolean) => void }) {
  const [open, setOpen] = useState(false);
  const board = useRef<HTMLDivElement>(null);
  const cards = useRef(new Map<string, HTMLElement>());
  const [lines, setLines] = useState<{ d: string; lit: boolean }[]>([]);
  const report = useRef(onOpen);
  report.current = onOpen;
  useEffect(() => report.current(open), [open]);
  useEffect(() => {
    const key = (e: KeyboardEvent): void => {
      if (typing(e.target) || e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
      const k = e.key.toLowerCase();
      if (k === "j") setOpen((o) => !o);
      else if (k === "escape") setOpen(false);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);

  const all = open ? facts() : new Set<Fact>();
  const log = new Map(taskLog(all).map((l) => [l.task.id, l]));
  const holds = (f: Fact): boolean => all.has(f) || !!log.get(f)?.done;

  useLayoutEffect(() => {
    if (!open) return;
    const draw = (): void => {
      const b = board.current?.getBoundingClientRect();
      if (!b) return;
      setLines(
        EDGES.flatMap(([from, to]) => {
          const r1 = cards.current.get(from)?.getBoundingClientRect();
          const r2 = cards.current.get(to)?.getBoundingClientRect();
          if (!r1 || !r2) return [];
          const x1 = r1.right - b.left, y1 = r1.top + 28 - b.top, x2 = r2.left - b.left, y2 = r2.top + 28 - b.top;
          const mid = (x1 + x2) / 2;
          return [{ d: `M${x1} ${y1}C${mid} ${y1} ${mid} ${y2} ${x2} ${y2}`, lit: !!log.get(from)?.done }];
        }),
      );
    };
    draw();
    window.addEventListener("resize", draw);
    return () => window.removeEventListener("resize", draw);
  }, [open]);

  if (!open) return null;
  const ticks = (list: readonly Fact[]) => (
    <span className="qmFacts">
      {list.map((f) => (
        <i key={f} className={holds(f) ? "on" : undefined}>
          {f}
        </i>
      ))}
    </span>
  );
  const done = [...log.values()].filter((l) => l.done).length;
  return (
    <div className="questMap" role="dialog" aria-label="Questline">
      <header className="qmTop">
        <h2>Questline</h2>
        <span>
          <b>{log.size - done}</b> open <b>{done}</b> done <b>{TASKS.length - log.size}</b> hidden
        </span>
        <span>
          <b>{TASKS.filter((t) => !t.side).length}</b> on the road <b>{TASKS.filter((t) => t.side).length}</b> side roads, edged thick
        </span>
        <span>In {areaName(area)}</span>
        <span className="qmKeys">J close</span>
      </header>
      <div className="qmBoard" ref={board}>
        <svg className="qmLines" aria-hidden="true">
          {lines.map((l, i) => (
            <path key={i} d={l.d} className={l.lit ? "lit" : undefined} />
          ))}
        </svg>
        {COLUMNS.map((col, i) => (
          <div key={i} className="qmCol">
            {col.map((t) => {
              const l = log.get(t.id);
              const state = !l ? "hidden" : l.done ? "done" : "open";
              return (
                <article
                  key={t.id}
                  className={`qmCard${t.side ? " side" : ""}`}
                  data-state={state}
                  ref={(el) => {
                    if (el) cards.current.set(t.id, el);
                  }}
                >
                  <header>
                    <LandBanner land={t.land} />
                    <span>
                      <b>{t.title}</b>
                      <small>
                        <code>{t.id}</code> {areaName(t.to)}
                      </small>
                    </span>
                    <i className="qmState">{t.id === tracked ? "tracked" : state}</i>
                  </header>
                  <dl>
                    {state === "open" && (
                      <>
                        <dt>Way</dt>
                        <dd>{wayWords(area, t.to)}</dd>
                      </>
                    )}
                    {t.after && (
                      <>
                        <dt>After</dt>
                        <dd>{ticks(t.after)}</dd>
                      </>
                    )}
                    {/* Mostly the last step's facts again, so shown only where it says something else. */}
                    {t.done.join() !== t.steps.at(-1)?.done.join() && (
                      <>
                        <dt>Done</dt>
                        <dd>{ticks(t.done)}</dd>
                      </>
                    )}
                  </dl>
                  {/* The whole entry, each paragraph with what tells it, so a writer reads it as the log would at every turn. */}
                  <div className="qmTold">
                    <p>{t.text}</p>
                    {(t.more ?? []).map((m) => (
                      <p key={m.text} className={m.after.every(holds) ? "on" : undefined}>
                        {ticks(m.after)} {m.text}
                      </p>
                    ))}
                  </div>
                  <ol>
                    {t.steps.map((s, j) => (
                      <li key={s.text} className={l?.steps[j] ?? s.done.some(holds) ? "done" : undefined}>
                        {s.text} {ticks(s.done)}
                      </li>
                    ))}
                  </ol>
                </article>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
