"use client";

import { AREAS, QUESTS, questLog, type AreaId, type Fact, type Quest } from "@greyfall/engine";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { useTick } from "../sound";
import { typing } from "./Sack";
import { KeyHints } from "./SidePanel";
import { facts, wayWords } from "./Quests";
import { LandBanner } from "./TravelMap";
import "./questmap.css";

/** The quest a fact comes from: the one whose id it is, or whose "done" or a task's it is in. */
const source = (f: Fact): Quest | undefined => QUESTS.find((t) => t.id === f || !!t.done?.includes(f) || t.tasks.some((s) => s.done.includes(f)));
const needs = (t: Quest): Quest[] => [...new Set((t.after ?? []).map(source).filter((s): s is Quest => !!s && s !== t))];
const depth = (t: Quest): number => Math.max(-1, ...needs(t).map(depth)) + 1;
// The road's quests head each column, its side roads under them; W/S steps down one column, then the next.
const COLUMNS = [...QUESTS.filter((t) => !t.side), ...QUESTS.filter((t) => t.side)].reduce<Quest[][]>((cols, t) => {
  (cols[depth(t)] ??= []).push(t);
  return cols;
}, []);
const ORDER = COLUMNS.flat();
const EDGES = QUESTS.flatMap((t) => needs(t).map((n) => [n.id, t.id] as const));
const areaName = (id: AreaId): string => AREAS.find((a) => a.id === id)?.name ?? id;
const STEP: Record<string, number> = { w: -1, arrowup: -1, s: 1, arrowdown: 1 };

/**
 * Dev mode's quest log, over the whole screen: every quest as a node in the column of what opens it, lines to the quests it
 * opens, and the picked one's whole entry under the graph, each paragraph and task with the facts that tell it ticked or
 * crossed. Q opens and shuts it, but where Q backs out of something `busy`.
 */
export function QuestMap({ area, tracked, busy, onOpen }: { area: AreaId; tracked: string | null; busy: boolean; onOpen: (open: boolean) => void }) {
  const [open, setOpen] = useState(false);
  const [pick, setPick] = useState(0);
  const report = useRef(onOpen);
  report.current = onOpen;
  useEffect(() => {
    report.current(open);
  }, [open]);
  useTick(open ? pick : null);
  useEffect(() => {
    const key = (e: KeyboardEvent): void => {
      if (typing(e.target) || e.ctrlKey || e.altKey || e.metaKey) return;
      const k = e.key.toLowerCase();
      if (k === "q" && !e.repeat && (open || !busy)) setOpen(!open);
      else if (k === "escape") setOpen(false);
      else if (open && STEP[k] !== undefined) {
        e.preventDefault();
        setPick((p) => Math.max(0, Math.min(p + STEP[k]!, ORDER.length - 1)));
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [open, busy]);

  const nodes = useRef(new Map<string, HTMLElement>());
  const note = useRef<HTMLDivElement>(null);
  const [lines, setLines] = useState<{ from: string; to: string; d: string }[]>([]);
  useEffect(() => {
    note.current?.scrollTo(0, 0);
    nodes.current.get(ORDER[pick]!.id)?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [pick, open]);
  // Drawn in the graph's own coordinates (offsets, not the screen's), so the lines ride along when it scrolls.
  useLayoutEffect(() => {
    if (!open) return;
    const draw = (): void =>
      setLines(
        EDGES.flatMap(([from, to]) => {
          const a = nodes.current.get(from);
          const b = nodes.current.get(to);
          if (!a || !b) return [];
          const x1 = a.offsetLeft + a.offsetWidth, y1 = a.offsetTop + a.offsetHeight / 2;
          const x2 = b.offsetLeft, y2 = b.offsetTop + b.offsetHeight / 2;
          const mid = (x1 + x2) / 2;
          return [{ from, to, d: `M${x1} ${y1}C${mid} ${y1} ${mid} ${y2} ${x2} ${y2}` }];
        }),
      );
    draw();
    window.addEventListener("resize", draw);
    return () => window.removeEventListener("resize", draw);
  }, [open]);

  if (!open) return null;
  const all = facts();
  const log = new Map(questLog(all).map((l) => [l.quest.id, l]));
  const holds = (f: Fact): boolean => all.has(f) || !!log.get(f)?.done;
  const state = (t: Quest): string => (!log.has(t.id) ? "hidden" : log.get(t.id)!.done ? "done" : "open");
  const ticks = (list: readonly Fact[]) => (
    <span className="qmFacts">
      {list.map((f) => (
        <i key={f} className={holds(f) ? "on" : undefined}>
          {f}
        </i>
      ))}
    </span>
  );
  const t = ORDER[pick]!;
  const opens = QUESTS.filter((o) => needs(o).includes(t));
  const shown = [...log.values()];
  return (
    <div className="questMap" role="dialog" aria-label="Questline">
      <header className="qmTop">
        <h2>Questline</h2>
        <span>
          <b>{shown.filter((l) => !l.done).length}</b> open <b>{shown.filter((l) => l.done).length}</b> done <b>{QUESTS.length - shown.length}</b> hidden
        </span>
        <span>
          <b>{QUESTS.filter((s) => !s.side).length}</b> on the road <b>{QUESTS.filter((s) => s.side).length}</b> side roads, banded left
        </span>
        <span className="qmHere">In {areaName(area)}</span>
      </header>

      <div className="qmGraph">
        <svg className="qmLines" aria-hidden="true">
          {lines.map((l) => (
            <path key={`${l.from}-${l.to}`} d={l.d} className={l.from === t.id || l.to === t.id ? "near" : log.get(l.from)?.done ? "lit" : undefined} />
          ))}
        </svg>
        {COLUMNS.map((col, i) => (
          <div key={i} className="qmCol">
            {col.map((quest) => (
              <button
                key={quest.id}
                type="button"
                className={`qmNode${quest.side ? " side" : ""}`}
                data-state={state(quest)}
                aria-pressed={quest === t}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => setPick(ORDER.indexOf(quest))}
                ref={(el) => {
                  if (el) nodes.current.set(quest.id, el);
                }}
              >
                <LandBanner land={quest.land} />
                <b>{quest.title}</b>
                <small>
                  {quest.land}
                  {quest.id === tracked && <em> tracked</em>}
                </small>
              </button>
            ))}
          </div>
        ))}
      </div>

      <div className="qmDetail">
        <div className="qmSheet qmEntry" ref={note}>
          <header>
            <LandBanner land={t.land} />
            <span>
              <b>{t.title}</b>
              <small>
                {areaName(t.to) === t.land ? t.land : `${t.land}, ${areaName(t.to)}`} <code>{t.id}</code>
              </small>
            </span>
            <i className="qmState" data-state={state(t)}>
              {t.id === tracked ? "tracked" : state(t)}
            </i>
          </header>
          <div className="qmTold">
            <p className="on">{t.text}</p>
            {(t.more ?? []).map((m) => (
              <p key={m.text} className={m.after.every(holds) ? "on" : undefined}>
                {ticks(m.after)}
                {m.text}
              </p>
            ))}
          </div>
        </div>
        <div className="qmSheet qmSide">
          {log.get(t.id)?.done === false && <p className="qmWay">{wayWords(area, t.to)}</p>}
          <h4>Tasks</h4>
          <ul className="qmTasks">
            {t.tasks.map((s) => (
              <li key={s.text} className={s.done.some(holds) ? "done" : undefined}>
                <span>{s.text}</span>
                {ticks(s.done)}
              </li>
            ))}
          </ul>
          <h4>Rules</h4>
          <dl className="qmRule">
            <dt>Shows after</dt>
            <dd>{t.after ? ticks(t.after) : "the start"}</dd>
            <dt>Done on any</dt>
            <dd>{t.done ? ticks(t.done) : "every task"}</dd>
            {needs(t).length > 0 && (
              <>
                <dt>Follows</dt>
                <dd>{needs(t).map((n) => n.title).join(", ")}</dd>
              </>
            )}
            {opens.length > 0 && (
              <>
                <dt>Opens</dt>
                <dd>{opens.map((o) => o.title).join(", ")}</dd>
              </>
            )}
          </dl>
        </div>
      </div>

      <KeyHints className="qmKeys" keys="W/S pick   Q back" />
    </div>
  );
}
