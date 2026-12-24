import "./reckoning.css";

/** A boss's reckoning as the scene tells it: its row, how many keys are right, how often it was begun again. */
export interface ReckoningRow {
  name: string;
  row: string[];
  done: number;
  slips: number;
  ms: number;
}

/** The row of keys that answers a boss's reckoning, over the time left to press it. */
export function Reckoning({ name, row, done, slips, ms }: ReckoningRow) {
  return (
    <div className="reckoning" role="status" aria-label={`${name}. Press ${row.join(", ")}`}>
      <b>{name}</b>
      <div key={slips} className={slips ? "reckoningRow slipped" : "reckoningRow"} aria-hidden>
        {row.map((k, i) => (
          <kbd key={i} className={`keyCap${i < done ? " done" : i === done ? " next" : ""}`}>
            {k}
          </kbd>
        ))}
      </div>
      <i style={{ animationDuration: `${ms}ms` }} aria-hidden />
    </div>
  );
}
