import { useEffect, useRef } from "react";

type Key = readonly [key: string, code: string, keyCode: number];

const W: Key = ["w", "KeyW", 87];
const A: Key = ["a", "KeyA", 65];
const S: Key = ["s", "KeyS", 83];
const D: Key = ["d", "KeyD", 68];
const E: Key = ["e", "KeyE", 69];
const SPACE: Key = [" ", "Space", 32];
const ESC: Key = ["Escape", "Escape", 27];
const DEAD = 0.5;

// Standard mapping button index to [in play, under a menu]; after Elden Ring on a pad.
const BUTTONS: Record<number, readonly [Key | null, Key | null]> = {
  0: [E, E],
  1: [SPACE, ESC],
  2: [["r", "KeyR", 82], null],
  3: [["q", "KeyQ", 81], ["q", "KeyQ", 81]],
  4: [["o", "KeyO", 79], null],
  5: [["k", "KeyK", 75], null],
  6: [["o", "KeyO", 79], null],
  7: [["l", "KeyL", 76], null],
  8: [["Tab", "Tab", 9], ["Tab", "Tab", 9]],
  9: [ESC, ESC],
  12: [["1", "Digit1", 49], W],
  13: [["3", "Digit3", 51], S],
  10: [["u", "KeyU", 85], null],
  11: [["i", "KeyI", 73], null],
  14: [["p", "KeyP", 80], A],
  15: [["2", "Digit2", 50], D],
};

function send(type: "keydown" | "keyup", [key, code, keyCode]: Key): void {
  const e = new KeyboardEvent(type, { key, code, bubbles: true, cancelable: true });
  // Phaser reads keyCode, which the constructor will not set.
  Object.defineProperties(e, { keyCode: { get: () => keyCode }, which: { get: () => keyCode } });
  window.dispatchEvent(e);
}

/** Turns a standard gamepad into the keys the Atlas already takes; `menu` while a panel holds the keys. */
export function usePad(menu: boolean): void {
  const under = useRef(menu);
  under.current = menu;
  useEffect(() => {
    const held = new Map<string, Key>();
    const press = (id: string, key: Key | null): void => {
      const was = held.get(id);
      if (was === key) return;
      if (was) send("keyup", was), held.delete(id);
      if (key) send("keydown", key), held.set(id, key);
    };
    let frame = 0;
    const poll = (): void => {
      frame = requestAnimationFrame(poll);
      const pad = [...navigator.getGamepads()].find((p) => p?.mapping === "standard");
      if (!pad) return;
      const m = under.current ? 1 : 0;
      // Held through a menu opening or closing, a button keeps the key it went down as: B shutting a menu must not roll.
      for (const [i, keys] of Object.entries(BUTTONS)) press(`b${i}`, pad.buttons[+i]?.pressed ? (held.get(`b${i}`) ?? keys[m]) : null);
      const [x = 0, y = 0] = pad.axes;
      press("x", x < -DEAD ? A : x > DEAD ? D : null);
      press("y", y < -DEAD ? W : y > DEAD ? S : null);
    };
    frame = requestAnimationFrame(poll);
    return () => {
      cancelAnimationFrame(frame);
      for (const id of [...held.keys()]) press(id, null);
    };
  }, []);
}
