"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

import { Clouds } from "./Clouds";
import { LOADING_ART, TIPS } from "./tips";

/** Holds one Phaser game at the scene's own ratio. Children render over the
 *  canvas, inside it - the intro's HTML menu lives here. */
export function GameCanvas({
  start,
  onReady,
  bare = false,
  children,
}: {
  start: (el: HTMLElement) => Promise<{ destroy: () => void; ready: Promise<void> }>;
  onReady?: () => void;
  /** No cover of its own: the page has one for the whole screen. */
  bare?: boolean;
  children?: ReactNode;
}) {
  const holder = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [loaderGone, setLoaderGone] = useState(false);
  // Picked after mount, so the server's render and the client's first agree.
  const [pick, setPick] = useState<{ art: string; tip: (typeof TIPS)[number] } | null>(null);
  useEffect(() => {
    const any = <T,>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)]!;
    setPick({ art: any(LOADING_ART), tip: any(TIPS) });
  }, []);

  useEffect(() => {
    const el = holder.current;
    if (!el) return;
    let cancelled = false;
    let game: { destroy: () => void; ready: Promise<void> } | null = null;

    // The scenes themselves are dynamically imported by the page, so Phaser
    // never runs on the server.
    void Promise.resolve()
      .then(() => {
        if (cancelled) return null;
        return start(el);
      })
      .then((g) => {
        if (!g) return;
        if (cancelled) g.destroy();
        else {
          void g.ready.then(() => {
            if (cancelled) return;
            setReady(true);
            onReady?.();
          });
          game = g;
        }
      })
      // Without this a scene that throws on the way up leaves an empty holder
      // and a silent page, which is a long way from looking like an error.
      .catch((err: unknown) => {
        console.error("[canvas] the scene failed to start", err);
      });

    return () => {
      cancelled = true;
      game?.destroy();
    };
    // Mounts once and stays: later rounds are the scene restarting itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="canvas" ref={holder}>
      {/* While the scene boots: a painting and a tip over the clouds. On
          create() the clouds go at once (the scene's own lie under them) and
          the painting fades off over the opening. */}
      {!bare && !loaderGone && (
        <div
          className={`loader${ready ? " done" : ""}`}
          aria-hidden
          onAnimationEnd={(e) => {
            if (e.target === e.currentTarget) setLoaderGone(true);
          }}
        >
          {/* The cloud bank the scenes open and close on, so a page change
              reads as one sky: close, load, part. */}
          <Clouds mode="cover" />
          {pick && (
            <div className="loaderArt" style={{ backgroundImage: `url("${pick.art}")` }}>
              <p className="loaderTip">
                {pick.tip.keys?.map((k) => (
                  <kbd key={k} className={k.length > 1 ? "keyCap wide" : "keyCap"}>
                    {k}
                  </kbd>
                ))}{" "}
                {pick.tip.text}
              </p>
              <div className="loaderText">Loading...</div>
            </div>
          )}
        </div>
      )}
      {children}
    </div>
  );
}
