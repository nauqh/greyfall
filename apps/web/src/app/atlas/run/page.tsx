"use client";

// The playthrough log, area by area, to tune from. Kept by the game on this browser; a new game clears it.

import { useEffect, useState } from "react";
import { AREAS, BEASTS } from "@greyfall/engine";

import { runLog, type Visit } from "../../../game/runlog";

const area = (id: string) => AREAS.find((a) => a.id === id)?.name ?? id;
const kind = (k: string) => BEASTS[k]?.name ?? k;
const clock = (secs: number) => `${Math.floor(secs / 60)}:${String(Math.round(secs % 60)).padStart(2, "0")}`;
const tally = (kinds: string[]) =>
  [...new Set(kinds)].map((k) => {
    const n = kinds.filter((x) => x === k).length;
    return `${kind(k)}${n > 1 ? ` x${n}` : ""}`;
  }).join(", ");

const HEAD = ["#", "Area", "Time", "Deaths", "Felled by", "Kills", "Gold in", "Level in", "Bosses"];
const row = (v: Visit, i: number) => [String(i + 1), area(v.area), clock(v.secs), String(v.deaths.length), tally(v.deaths), String(v.kills), String(v.goldIn), String(v.levelIn), v.felled.map(kind).join(", ")];

function markdown(visits: Visit[]): string {
  const lines = [HEAD, HEAD.map(() => "---"), ...visits.map(row)].map((r) => `| ${r.join(" | ")} |`);
  const secs = visits.reduce((n, v) => n + v.secs, 0);
  const deaths = visits.reduce((n, v) => n + v.deaths.length, 0);
  return `${lines.join("\n")}\n\nTotal: ${clock(secs)}, ${deaths} deaths, ${visits.length} visits.`;
}

export default function RunLog() {
  const [visits, setVisits] = useState<Visit[]>([]);
  const [copied, setCopied] = useState(false);
  useEffect(() => setVisits(runLog()), []);

  const copy = () => void navigator.clipboard.writeText(markdown(visits)).then(() => setCopied(true));

  return (
    <main style={{ minHeight: "100vh", padding: "32px 16px", background: "var(--paper)", color: "var(--bark)" }}>
      <h1>The run</h1>
      {visits.length ? (
        <>
          <button className="btn small" type="button" onClick={copy}>
            {copied ? "Copied" : "Copy as markdown"}
          </button>
          <div style={{ overflowX: "auto", marginTop: 16 }}>
            <table style={{ borderCollapse: "collapse", fontVariantNumeric: "tabular-nums" }}>
              <thead>
                <tr>{HEAD.map((h) => <th key={h} style={{ textAlign: "left", padding: "4px 12px" }}>{h}</th>)}</tr>
              </thead>
              <tbody>
                {visits.map((v, i) => (
                  <tr key={i}>{row(v, i).map((c, j) => <td key={j} style={{ padding: "4px 12px", borderTop: "1px solid var(--frame)" }}>{c}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>{markdown(visits).split("\n").at(-1)}</p>
        </>
      ) : (
        <p>Nothing logged yet. Play from /atlas; the dev route is not logged.</p>
      )}
    </main>
  );
}
