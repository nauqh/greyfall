"use client";

import { useEffect, useRef } from "react";

import { swell } from "../sound";

const RISE_MS = 1700;
const DRAIN_MS = 2300;
/** Screen pixels to one of the water's, near the size the game's own art is drawn at. */
const PIXEL = 4;
/** The deep water, as the shader's own; painted flat where the shader does not run. */
const DEEP = "#0d1f29";

const VERT = "attribute vec2 at; void main() { gl_Position = vec4(at, 0.0, 1.0); }";
const FRAG = `
precision highp float;
uniform vec2 size;
uniform float time;
uniform float level;
uniform float drain;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}

void main() {
  vec2 p = floor(gl_FragCoord.xy);
  float swellAt = 0.5 * sin(p.x * 0.035 + time * 1.6) + 0.8 * sin(p.x * 0.012 - time * 0.9) + 1.2 * (noise(vec2(p.x * 0.06, time * 0.8)) - 0.5);
  // How far under the waterline, in screen heights and in the water's own pixels.
  float under = mix(-0.3, 1.12, level) + swellAt * 0.04 - p.y / size.y;
  float px = floor(under * size.y);

  if (px < 0.0) {
    // Above it, the damp the water leaves: a thin edge on the paper, long runs down the rock as it drains.
    float runs = noise(vec2(p.x * 0.22, p.y * 0.05 + time * 0.7));
    float damp = 1.0 + under / mix(0.05, 0.2 + 0.18 * runs, drain);
    float a = floor(clamp(damp, 0.0, 1.0) * mix(0.25, 0.6, drain) * 8.0) / 8.0;
    gl_FragColor = vec4(vec3(0.05, 0.12, 0.16) * a, a);
    return;
  }

  // Deeper with the distance under, and darker all through once it covers the screen.
  float depth = floor(clamp(under / 0.5 + smoothstep(0.7, 1.0, level), 0.0, 1.0) * 8.0) / 8.0;
  vec3 colour = mix(vec3(0.26, 0.60, 0.61), vec3(0.11, 0.29, 0.36), smoothstep(0.0, 0.45, depth));
  colour = mix(colour, vec3(0.051, 0.122, 0.161), smoothstep(0.35, 1.0, depth));
  float light = noise(vec2(p.x * 0.028 + time * 0.25, p.y * 0.11 - time * 0.3));
  // Fainter once it is all water, for the title to read clear on it.
  colour += vec3(0.02, 0.05, 0.055) * step(0.7, light) * (1.0 - 0.6 * smoothstep(0.8, 1.0, level));

  float a = mix(0.8, 1.0, smoothstep(0.0, 0.35, depth));
  float trail = 6.0 + floor(5.0 * noise(vec2(p.x * 0.05, time)));
  bool foam = px < 2.0 || (abs(px - trail) < 1.0 && noise(vec2(p.x * 0.13, time * 1.3)) > 0.42);
  if (foam) { colour = vec3(0.90, 0.96, 0.93); a = 1.0; }
  gl_FragColor = vec4(colour * a, a);
}`;

/** The water's shader on `canvas`, as a paint of one frame; undefined where WebGL is not to be had. */
function water(canvas: HTMLCanvasElement): { paint: (time: number, level: number, drain: boolean) => void; free: () => void } | undefined {
  const gl = canvas.getContext("webgl", { alpha: true, antialias: false, depth: false });
  if (!gl) return undefined;
  const program = gl.createProgram()!;
  for (const [type, source] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return undefined;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  // One triangle, past the screen's corners.
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(program, "at");
  gl.enableVertexAttribArray(at);
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  const [size, time, level, drain] = ["size", "time", "level", "drain"].map((name) => gl.getUniformLocation(program, name));
  return {
    paint: (t, l, d) => {
      const [w, h] = [Math.ceil(canvas.clientWidth / PIXEL), Math.ceil(canvas.clientHeight / PIXEL)];
      if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
      gl.viewport(0, 0, w, h);
      gl.uniform2f(size!, w, h);
      gl.uniform1f(time!, t);
      gl.uniform1f(level!, l);
      gl.uniform1f(drain!, d ? 1 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    free: () => gl.getExtension("WEBGL_lose_context")?.loseContext(),
  };
}

const ease = (k: number): number => k * k * (3 - 2 * k);

/** The tide over the prologue's paper: it rises till it covers the screen, holds there, and once `out` drains away down
 *  it onto whatever is behind. Without WebGL, or with motion reduced, the same deep colour fades in and out instead. */
export function Tide({ out, onCovered, onGone }: { out: boolean; onCovered: () => void; onGone: () => void }) {
  const host = useRef<HTMLDivElement>(null);
  const now = useRef({ out, onCovered, onGone });
  useEffect(() => {
    now.current = { out, onCovered, onGone };
  });

  useEffect(() => {
    // Made here and not in the markup: a freed context is lost to its canvas for good, and effects run twice in dev.
    const canvas = document.createElement("canvas");
    host.current!.append(canvas);
    const shader = matchMedia("(prefers-reduced-motion: reduce)").matches ? undefined : water(canvas);
    if (!shader) canvas.style.background = DEEP;
    let raf = 0;
    let start: number | undefined;
    let outAt: number | undefined;
    let covered = false;
    swell(RISE_MS);
    const tick = (t: number): void => {
      start ??= t;
      if (covered && now.current.out && outAt === undefined) {
        outAt = t;
        swell(DRAIN_MS);
      }
      const k = Math.min(1, outAt === undefined ? (t - start) / RISE_MS : (t - outAt) / DRAIN_MS);
      const level = outAt === undefined ? ease(k) : 1 - ease(k);
      if (shader) shader.paint((t - start) / 1000, level, outAt !== undefined);
      else canvas.style.opacity = String(level);
      if (k === 1 && outAt !== undefined) return now.current.onGone();
      if (k === 1 && !covered) {
        covered = true;
        now.current.onCovered();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      shader?.free();
      canvas.remove();
    };
  }, []);

  return <div ref={host} className="prologueTide" aria-hidden="true" />;
}
