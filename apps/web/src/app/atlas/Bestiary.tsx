import { BEASTS, BOSS_KITS, FAMILIES, KNOWN, PARRY, bestiaryPage, oilFor, statsOf, type BestiaryPage as Page } from "@greyfall/engine";
import { useEffect, useRef, useState } from "react";

import { packUrl } from "../../game/art";
import { BEAST } from "../../game/beasts";
import { ITEM_ICON } from "../../game/itemIcons";
import { ItemIcon } from "./ItemIcon";
import { StatIcon, type Stat } from "./statIcons";
import { useTick } from "../sound";
import { typing } from "./Sack";
import "./bestiary.css";

const STEP: Record<string, number> = { w: -1, arrowup: -1, s: 1, arrowdown: 1 };

/** The pack's portrait for each kind, by its sheets: a knight in black or yellow takes that colour's soldier's face. */
const AVATAR: Record<string, string> = {
  torch: "Enemy Pack/Torch Goblin/Torch Goblin_Avatar.png",
  spear: "Enemy Pack/Spear Goblin/Spear Goblin_Avatar.png",
  boarChief: "Enemy Pack/Spear Goblin/Spear Goblin_Avatar.png",
  rampartBull: "Enemy Pack/Spear Goblin/Spear Goblin_Avatar.png",
  thief: "Enemy Pack/Thief/Thief_Avatar.png",
  skull: "Enemy Pack/Skull/Skull_Avatar.png",
  graveTotem: "Enemy Pack/Skull/Skull_Avatar.png",
  gnoll: "Enemy Pack/Gnoll/Gnoll_Avatar.png",
  imp: "Enemy Pack/Imp/Imp_Avatar.png",
  spider: "Enemy Pack/Spider/Spider_Avatar.png",
  weaver: "Enemy Pack/Spider/Spider_Avatar.png",
  snake: "Enemy Pack/Snake/Snake_Avatar.png",
  bat: "Enemy Pack/Giant Bat/Giant Bat_Avatar.png",
  gargoyle: "Enemy Pack/Giant Bat/Giant Bat_Avatar.png",
  stoneWarden: "Enemy Pack/Giant Bat/Giant Bat_Avatar.png",
  bee: "Enemy Pack/Bumblebee/Bumblebee_Avatar.png",
  bear: "Enemy Pack/Bear/Bear_Avatar.png",
  pandaCub: "Enemy Pack/Panda/Panda_Avatar.png",
  oldBamboo: "Enemy Pack/Panda/Panda_Avatar.png",
  lizard: "Enemy Pack/Lizard/Lizard_Avatar.png",
  shaman: "Enemy Pack/Hex Shaman/Hex Shaman_Avatar.png",
  barrowKing: "Enemy Pack/Hex Shaman/Hex Shaman_Avatar.png",
  slingshot: "Enemy Pack/Slingshot Gnome/Slingshot Gnome_Avatar.png",
  troll: "Enemy Pack/Troll/Troll_Avatar.png",
  minotaur: "Enemy Pack/Minotaur/Minotaur__Avatar.png",
  shellBelow: "Enemy Pack/Turtle/Turtle_Avatar.png",
  taken: "UI Elements/UI Elements/Human Avatars/Avatars_21.png",
  warlord: "UI Elements/UI Elements/Human Avatars/Avatars_21.png",
  sunSentinel: "UI Elements/UI Elements/Human Avatars/Avatars_13.png",
};

/** The kinds felled, how many times each. */
export function kills(): Record<string, number> {
  try {
    return JSON.parse(localStorage.getItem("greyfall.bestiary") ?? "{}");
  } catch {
    return {};
  }
}

function Avatar({ kind, size }: { kind: string; size: number }) {
  const a = AVATAR[kind];
  return (
    <span className={`beastAvatar${a?.startsWith("UI") ? " knight" : ""}`} style={{ width: size, height: size }}>
      {a && <img src={packUrl(a)} alt="" />}
    </span>
  );
}

/** Every kind is drawn at one scale to its pixel, so the art's own sizes hold between them: the captain's 1.6, grown
 *  until a goblin stands as tall as the sack's captain, whose figure fills more of its frame. A keeper of a way half
 *  again, up to `MOST`. The canvas is cut to the figure and its shadow, so only a figure too tall for the pane shrinks. */
const MOST = 440;
/** The tallest ordinary kind's canvas (the spear goblin's, spear and all): on a pane too short for it every ordinary
 *  kind shrinks by the same share, so none stands smaller than another. A keeper may shrink further to fit. */
// ponytail: measured by hand; re-measure if a taller ordinary sheet is added.
const TALLEST = 306;
const SCALE = 1.6 * 1.4;

/** The opaque pixels across every frame of `sheet`: what the creature fills, not the empty margin of its frame. */
function body(sheet: HTMLImageElement, frame: number): { x: number; y: number; w: number; h: number } {
  const c = Object.assign(document.createElement("canvas"), { width: sheet.naturalWidth, height: frame });
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.drawImage(sheet, 0, 0);
  const px = g.getImageData(0, 0, c.width, frame).data;
  let [x0, y0, x1, y1] = [frame, frame, 0, 0];
  for (let y = 0; y < frame; y++)
    for (let x = 0; x < c.width; x++)
      if (px[(y * c.width + x) * 4 + 3]! > 16) {
        const fx = x % frame;
        x0 = Math.min(x0, fx);
        x1 = Math.max(x1, fx);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
  return x1 < x0 ? { x: 0, y: 0, w: frame, h: frame } : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

/**
 * The kind's idle sheet looping over its shadow (a flyer's sheet draws its own), centred on its body and sized like every other kind, tinted as the
 * field draws it; only a dark shape until one has been met.
 */
function Stage({ kind, met }: { kind: string; met: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const b = BEAST[kind];
  useEffect(() => {
    const c = ref.current?.getContext("2d");
    if (!b || !c) return;
    const sheet = Object.assign(new Image(), { src: packUrl(b.idle) });
    const sprite = document.createElement("canvas");
    const s = sprite.getContext("2d")!;
    const tint = b.tint === undefined ? undefined : `#${b.tint.toString(16).padStart(6, "0")}`;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let fit: ReturnType<typeof body> | undefined;
    let k = 1;
    let raf = 0;
    const room = c.canvas.parentElement!;
    // Shown at one share of its drawn size for every ordinary kind, set by the room the pane leaves.
    const fitShown = (): void => {
      const ordinary = Math.min(1, room.clientHeight / TALLEST);
      const share = BOSS_KITS[kind] ? Math.min(ordinary, room.clientHeight / c.canvas.height) : ordinary;
      c.canvas.style.height = `${Math.floor(c.canvas.height * share)}px`;
    };
    const watch = new ResizeObserver(() => fit && fitShown());
    watch.observe(room);
    const draw = (t: number): void => {
      const ready = !!sheet.naturalWidth;
      if (ready) {
        if (!fit) {
          fit = body(sheet, b.frame);
          // A keeper's field size is set where it stands (areas.ts), so here each is grown at least half again.
          const grown = BOSS_KITS[kind] ? Math.max(b.scale ?? 1, 1.5) : 1;
          k = Math.min(SCALE * grown, MOST / fit.w, MOST / fit.h);
          sprite.width = Math.round(fit.w * k);
          sprite.height = Math.round(fit.h * k);
          c.canvas.width = sprite.width + 16;
          c.canvas.height = sprite.height + 18;
          c.imageSmoothingEnabled = s.imageSmoothingEnabled = false;
          fitShown();
        }
        const n = Math.max(1, Math.floor(sheet.naturalWidth / b.frame));
        const f = still ? 0 : Math.floor(t / (1000 / 9)) % n;
        const [sw, sh] = [sprite.width, sprite.height];
        const cut = [f * b.frame + fit.x, fit.y, fit.w, fit.h] as const;
        s.globalCompositeOperation = "copy";
        s.drawImage(sheet, ...cut, 0, 0, sw, sh);
        if (tint && met) {
          s.globalCompositeOperation = "multiply";
          s.fillStyle = tint;
          s.fillRect(0, 0, sw, sh);
          s.globalCompositeOperation = "destination-in";
          s.drawImage(sheet, ...cut, 0, 0, sw, sh);
        }
        if (!met) {
          s.globalCompositeOperation = "source-in";
          s.fillStyle = "rgb(46 26 14 / 0.85)";
          s.fillRect(0, 0, sw, sh);
        }
        const [cw, ch] = [c.canvas.width, c.canvas.height];
        const feet = ch - 10;
        c.clearRect(0, 0, cw, ch);
        if (!b.fly) {
          c.fillStyle = "rgb(46 26 14 / 0.25)";
          c.beginPath();
          c.ellipse(cw / 2, feet, sw * 0.42, 9, 0, 0, Math.PI * 2);
          c.fill();
        }
        c.drawImage(sprite, Math.round((cw - sw) / 2), Math.round(feet + 6 - sh));
      }
      if (!still || !ready) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      watch.disconnect();
    };
  }, [b, met, kind]);
  if (!b) return <Avatar kind={kind} size={160} />;
  return <canvas ref={ref} width={1} height={1} className={`beastStage${met ? "" : " unmet"}`} aria-hidden />;
}

/** Every kind with numbers, felled or not: an unmet one keeps its family and nothing else. */
function pages(felled: Record<string, number>): (Page & { met: boolean })[] {
  return Object.entries(BEASTS).flatMap(([kind, b]): (Page & { met: boolean })[] => {
    if (!statsOf(kind)) return [];
    const p = bestiaryPage(kind, felled[kind] ?? 0);
    return p
      ? [{ ...p, met: true }]
      : [{ kind, name: "Unknown", family: FAMILIES[b.family], about: "", lore: [], kills: 0, known: false, facts: [], met: false }];
  });
}

/** The facts the ledger already carries as numbers. */
const NUMBERED = ["Health", "Winds up", "A parry", "No blade"];

/**
 * The bestiary's page of the field menu, after The Witcher 3's: every kind down the left under its family, a dark
 * blurred "Unknown" until one is felled; the picked one alive and large in the middle; its page on the right with its
 * numbers once it has fallen `KNOWN` times, and the oil it is vulnerable to.
 */
export function BestiaryPage() {
  const [pick, setPick] = useState(0);
  useTick(pick);
  const all = pages(kills());
  const families = [...new Set(all.map((b) => b.family))];
  const list = families.flatMap((f) => all.filter((b) => b.family === f));
  const at = Math.min(pick, list.length - 1);
  const p = list[at];
  useEffect(() => {
    const key = (e: KeyboardEvent): void => {
      if (typing(e.target) || e.ctrlKey || e.altKey || e.metaKey) return;
      const d = STEP[e.key.toLowerCase()];
      if (d === undefined) return;
      e.preventDefault();
      setPick((i) => Math.max(0, Math.min(i + d, list.length - 1)));
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [list.length]);
  const oil = p?.met ? oilFor(BEASTS[p.kind]!.family) : undefined;
  const s = p && statsOf(p.kind);
  const need = p && BOSS_KITS[p.kind] ? 1 : KNOWN;
  const numbers: [Stat, string, string | number][] = s
    ? [
        ["hp", "Health", s.hp],
        ["attack", "Blow", s.attack],
        ["agility", "Wind-up", `${s.windup} s`],
        ["stamina", "Parry window", s.parry ? `${s.parry} s` : s.parry === 0 ? "None" : `${PARRY.window} s`],
        ["walk", "Speed", s.speed],
        ["gold", "Gold", s.gold],
      ]
    : [];
  return (
    <>
      <div className="packBody bestiary">
        <nav className="beastList" aria-label="Bestiary">
          {families.map((f) => (
            <section key={f}>
              <h3>
                {f}
                <small>
                  {list.filter((b) => b.family === f && b.met).length}/{list.filter((b) => b.family === f).length}
                </small>
              </h3>
              {list.map((b, i) =>
                b.family !== f ? null : (
                  <button
                    key={b.kind}
                    type="button"
                    ref={i === at ? (el) => el?.scrollIntoView({ block: "nearest" }) : undefined}
                    className={`beastRow${b.met ? "" : " unmet"}`}
                    aria-pressed={i === at}
                    onMouseEnter={() => setPick(i)}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => setPick(i)}
                  >
                    <Avatar kind={b.kind} size={30} />
                    <b>{b.name}</b>
                    {b.met && <span>{b.kills}</span>}
                  </button>
                ),
              )}
            </section>
          ))}
        </nav>
        {p && (
          <section className="sackSheet sackCaptain beastMiddle" key={`${p.kind}-middle`} aria-label={p.name}>
            <header className="sackWho">
              {p.name}
              <small>{p.met ? `${p.family}, felled ${p.kills}` : p.family}</small>
            </header>
            <div className="beastScene" aria-hidden>
              <Stage kind={p.kind} met={p.met} />
            </div>
            {/* Kept in place when there is no oil, so every page leaves the figure the same room. */}
            <figure className="sackGear beastBane" style={oil ? undefined : { visibility: "hidden" }}>
              <span className="sackIcon" title={oil}>
                {oil && <ItemIcon icon={ITEM_ICON[oil]} size={32} />}
              </span>
              <figcaption>Vulnerable to {oil ?? "nothing"}</figcaption>
            </figure>
            <div className="sackAttrs">
              <h3 className="beastNumbersHead">
                Numbers
                {!p.known && (
                  <span className="beastProgress" title={`Felled ${p.kills} of ${need} to learn its numbers`}>
                    {Array.from({ length: need }, (_, i) => (
                      <i key={i} data-on={i < p.kills || undefined} />
                    ))}
                    {p.kills}/{need} felled
                  </span>
                )}
              </h3>
              <dl className="sackStats">
                {numbers.map(([icon, k, v]) => (
                  <div key={k}>
                    <dt>
                      <StatIcon stat={icon} size={20} mono />
                      {k}
                    </dt>
                    <dd>{p.known ? v : "?"}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </section>
        )}
        {p && (
          <article className="beastPage" key={p.kind} aria-live="polite">
            <h3>What is known</h3>
            {p.met ? (
              <>
                <p className="beastAbout">{p.about}</p>
                {p.lore.map((t) => (
                  <p key={t}>{t}</p>
                ))}
                {p.known && (
                  <ul className="beastTraits">
                    {p.facts
                      .filter((f) => !NUMBERED.some((n) => f.startsWith(n)) && !(oil && f.startsWith(oil)))
                      .map((f) => (
                        <li key={f}>{f}</li>
                      ))}
                  </ul>
                )}
              </>
            ) : (
              <p className="beastLearn">Not yet met. Its page is written the first time one falls.</p>
            )}
          </article>
        )}
      </div>
    </>
  );
}
