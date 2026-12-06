import { BEASTS, KNOWN, bestiary, oilFor, type BestiaryPage as Page } from "@greyfall/engine";
import { useEffect, useRef, useState } from "react";

import { packUrl } from "../../game/art";
import { BEAST } from "../../game/beasts";
import { ITEM_ICON } from "../../game/itemIcons";
import { ItemIcon } from "./ItemIcon";
import { useTick } from "../sound";
import { typing } from "./Sack";
import { KeyHints } from "./SidePanel";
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

/** The scene's canvas, the pack's tiles drawn at `TILE` (half again their size), and the ledge's tiles across. */
const SCENE = { w: 520, h: 440 };
const TILE = 96;
const LEDGE = 4;
/** The one-row ledge on the tilemap: its grass, then the cliff under it; columns are its left, middle and right. */
const ROWS = [192, 256];
const COLS = [320, 384, 448];
/** Every kind is drawn to about this size (the side of a square of its body's area), so a bat's wingspan counts as much
 *  as a troll's height; in half steps of its pixels so they stay square. */
const BODY = 160;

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
 * The kind's idle sheet looping on a ledge of the field's own grass, centred on its body and sized like every other
 * kind, tinted as the field draws it; only its shape until it is known.
 */
function Stage({ kind, known }: { kind: string; known: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const b = BEAST[kind];
  useEffect(() => {
    const c = ref.current?.getContext("2d");
    if (!b || !c) return;
    const load = (file: string): HTMLImageElement => Object.assign(new Image(), { src: packUrl(file) });
    const sheet = load(b.idle);
    const ground = load("Terrain/Tileset/Tilemap_color1.png");
    const bush = load("Terrain/Decorations/Bushes/Bushe1.png");
    const rock = load("Terrain/Decorations/Rocks/Rock2.png");
    const sprite = document.createElement("canvas");
    const s = sprite.getContext("2d")!;
    const tint = b.tint === undefined ? undefined : `#${b.tint.toString(16).padStart(6, "0")}`;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const lx = (SCENE.w - LEDGE * TILE) / 2;
    const ly = SCENE.h - ROWS.length * TILE - 16;
    const feet = ly + TILE * 0.66;
    let fit: ReturnType<typeof body> | undefined;
    let k = 1;
    let raf = 0;
    const draw = (t: number): void => {
      const ready = [sheet, ground, bush, rock].every((i) => i.naturalWidth);
      if (ready) {
        if (!fit) {
          fit = body(sheet, b.frame);
          k = Math.min(3, Math.max(1, Math.round((BODY / Math.sqrt(fit.w * fit.h)) * 2) / 2));
          sprite.width = Math.round(fit.w * k);
          sprite.height = Math.round(fit.h * k);
          c.imageSmoothingEnabled = s.imageSmoothingEnabled = false;
        }
        const n = Math.max(1, Math.floor(sheet.naturalWidth / b.frame));
        const f = still ? 0 : Math.floor(t / (1000 / 9)) % n;
        const [sw, sh] = [sprite.width, sprite.height];
        const cut = [f * b.frame + fit.x, fit.y, fit.w, fit.h] as const;
        s.globalCompositeOperation = "copy";
        s.drawImage(sheet, ...cut, 0, 0, sw, sh);
        if (tint && known) {
          s.globalCompositeOperation = "multiply";
          s.fillStyle = tint;
          s.fillRect(0, 0, sw, sh);
          s.globalCompositeOperation = "destination-in";
          s.drawImage(sheet, ...cut, 0, 0, sw, sh);
        }
        if (!known) {
          s.globalCompositeOperation = "source-in";
          s.fillStyle = "rgb(46 26 14 / 0.6)";
          s.fillRect(0, 0, sw, sh);
        }
        c.clearRect(0, 0, SCENE.w, SCENE.h);
        ROWS.forEach((sy, r) => {
          for (let i = 0; i < LEDGE; i++) {
            const sx = COLS[i === 0 ? 0 : i === LEDGE - 1 ? 2 : 1]!;
            c.drawImage(ground, sx, sy, 64, 64, lx + i * TILE, ly + r * TILE, TILE, TILE);
          }
        });
        c.drawImage(bush, (Math.floor(t / 120) % 8) * 128, 0, 128, 128, lx - 4, ly - 62, 112, 112);
        c.drawImage(rock, lx + LEDGE * TILE - 76, ly - 6, 64, 64);
        c.drawImage(sprite, Math.round((SCENE.w - sw) / 2), Math.round(feet - sh));
      }
      if (!still || !ready) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [b, known]);
  if (!b) return <Avatar kind={kind} size={160} />;
  return <canvas ref={ref} width={SCENE.w} height={SCENE.h} className="beastStage" aria-hidden />;
}

/**
 * The bestiary's page of the field menu, after The Witcher 3's: the kinds felled down the left under their families,
 * the picked one alive and large in the middle, its page on the right with its numbers once it has fallen `KNOWN`
 * times, and the oil it is vulnerable to.
 */
export function BestiaryPage() {
  const [pick, setPick] = useState(0);
  useTick(pick);
  const felled = bestiary(kills());
  const families = [...new Set(felled.map((b) => b.family))];
  const pages = families.flatMap((f) => felled.filter((b) => b.family === f));
  const at = Math.min(pick, pages.length - 1);
  const p: Page | undefined = pages[at];
  useEffect(() => {
    const key = (e: KeyboardEvent): void => {
      if (typing(e.target) || e.ctrlKey || e.altKey || e.metaKey) return;
      const d = STEP[e.key.toLowerCase()];
      if (d === undefined) return;
      e.preventDefault();
      setPick((i) => Math.max(0, Math.min(i + d, pages.length - 1)));
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [pages.length]);
  const oil = p && oilFor(BEASTS[p.kind]!.family);
  return (
    <>
      <div className="packBody bestiary">
        <nav className="beastList" aria-label="Bestiary">
          {families.map((f) => (
            <section key={f}>
              <h3>{f}</h3>
              {pages.map((b, i) =>
                b.family !== f ? null : (
                  <button
                    key={b.kind}
                    type="button"
                    ref={i === at ? (el) => el?.scrollIntoView({ block: "nearest" }) : undefined}
                    className="beastRow"
                    aria-pressed={i === at}
                    onMouseEnter={() => setPick(i)}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => setPick(i)}
                  >
                    <Avatar kind={b.kind} size={30} />
                    <b>{b.name}</b>
                    <span>{b.kills}</span>
                  </button>
                ),
              )}
            </section>
          ))}
          {pages.length === 0 && <p className="beastLearn">Nothing felled yet. Each kind gets a page the first time one falls.</p>}
        </nav>
        <div className="beastScene" aria-hidden>
          {p && <Stage key={p.kind} kind={p.kind} known={p.known} />}
        </div>
        {p && (
          <article className="beastPage" key={p.kind} aria-live="polite">
            <h2>{p.name}</h2>
            <p>{p.about}</p>
            {p.known ? (
              <ul>
                {p.facts
                  .filter((f) => !oil || !f.startsWith(oil))
                  .map((f) => (
                    <li key={f}>{f}</li>
                  ))}
              </ul>
            ) : (
              <p className="beastLearn">
                Felled {p.kills} of {KNOWN}: fell more to learn its numbers.
              </p>
            )}
            {oil && (
              <>
                <h3>Vulnerable against</h3>
                <span className="beastBane">
                  <ItemIcon icon={ITEM_ICON[oil]} size={40} />
                  {oil}
                </span>
              </>
            )}
          </article>
        )}
      </div>
      <KeyHints className="sackKeys" keys="W/S pick   Esc close" />
    </>
  );
}
