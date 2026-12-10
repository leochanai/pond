import { useReducedMotionConfig } from "motion/react";
/*
 * Adapted from Cilo's voice-glow, its "think" state (https://cilo.sh, MIT License, © Preline Labs).
 * Only thinking is kept; the inks come from Pond's purple, cyan and pink tokens.
 */
import { useEffect, useLayoutEffect, useRef } from "react";
import styles from "./styles.module.css";

type Ink = [number, number, number];

interface Memory {
  /** 0 when hidden, 1 when fully lit; eases toward `active`. */
  on: number;
  /** Seconds the crossing light has travelled. */
  cross: number;
  /** Seconds since mount, for the slow slide of the colours. */
  t: number;
  fall: CanvasGradient | null;
  band: CanvasGradient | null;
}

const TAU = Math.PI * 2;
/** A glow has no edge to keep sharp: it is drawn at half size and scaled up. */
const QUALITY = 0.5;
/** Columns this many of its own pixels wide, each as tall as the glow stands there. */
const COLUMN = 2;
/** One crossing and back, in seconds. */
const SWEEP = 2.4;
const STRENGTH = 0.7;
/** How the light falls away up a column: a curve that lands flat, since a straight ramp reads as an edge. */
const FALL: ReadonlyArray<readonly [number, number]> = [
  [0, 1],
  [0.14, 0.8],
  [0.3, 0.55],
  [0.48, 0.3],
  [0.66, 0.12],
  [0.84, 0.03],
  [1, 0],
];
/** The inks across the foot, twice over and ending where they began, so the band slides without a seam. */
const PATH = [0, 1, 2, 1, 0, 1, 2, 1, 0] as const;
const STEPS = 8;
const TOKENS = ["--ds-purple", "--ds-cyan", "--ds-pink"] as const;
const FALLBACK: ReadonlyArray<Ink> = [
  [124, 58, 237],
  [8, 145, 178],
  [219, 39, 119],
];

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/* Between two inks the band travels by hue in OKLCH, so cyan reaches pink through violet, not grey. */
const toLinear = (c: number) =>
  c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4;
const toByte = (c: number) =>
  Math.round(
    255 *
      clamp(c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055, 0, 1),
  );

function toLch([r, g, b]: Ink): Ink {
  const [lr, lg, lb] = [toLinear(r), toLinear(g), toLinear(b)];
  const l = Math.cbrt(
    0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb,
  );
  const m = Math.cbrt(
    0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb,
  );
  const s = Math.cbrt(
    0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb,
  );
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    Math.hypot(a, bb),
    Math.atan2(bb, a),
  ];
}

function toRgb([lightness, chroma, hue]: Ink): string {
  const a = chroma * Math.cos(hue);
  const b = chroma * Math.sin(hue);
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const red = toByte(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s);
  const green = toByte(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s);
  const blue = toByte(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s);
  return `rgb(${red},${green},${blue})`;
}

function between(from: Ink, to: Ink, f: number): Ink {
  const turn = ((((to[2] - from[2]) % TAU) + TAU + Math.PI) % TAU) - Math.PI;
  return [
    from[0] + (to[0] - from[0]) * f,
    from[1] + (to[1] - from[1]) * f,
    from[2] + turn * f,
  ];
}

/** A token's colour as red, green and blue, whatever it is written in, read through a 1px canvas. */
function inkOf(el: Element, name: string, fallback: Ink): Ink {
  const value = getComputedStyle(el).getPropertyValue(name).trim();
  const probe = document.createElement("canvas");
  probe.width = probe.height = 1;
  const context = probe.getContext("2d", { willReadFrequently: true });
  if (!value || !context) return fallback;
  context.fillStyle = value;
  context.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0] = context.getImageData(0, 0, 1, 1).data;
  return [r, g, b];
}

function draw(
  el: HTMLCanvasElement,
  memory: Memory,
  active: boolean,
  dt: number,
  fresh: boolean,
): void {
  const context = el.getContext("2d");
  if (!context) return;
  if (fresh || !memory.fall || !memory.band) {
    memory.fall = context.createLinearGradient(0, 0, 0, -1);
    for (const [at, alpha] of FALL) {
      memory.fall.addColorStop(at, `rgba(255,255,255,${alpha})`);
    }
    const inks = TOKENS.map((name, index) =>
      toLch(inkOf(el, name, FALLBACK[index] ?? [0, 0, 0])),
    );
    memory.band = context.createLinearGradient(0, 0, 2, 0);
    const last = PATH.length - 1;
    for (let i = 0; i < last; i++) {
      const from = inks[PATH[i] ?? 0] ?? [0, 0, 0];
      const to = inks[PATH[i + 1] ?? 0] ?? [0, 0, 0];
      for (let j = 0; j < STEPS; j++) {
        const f = j / STEPS;
        memory.band.addColorStop(
          (i + f) / last,
          toRgb(between(from, to, f * f * (3 - 2 * f))),
        );
      }
    }
    memory.band.addColorStop(1, toRgb(inks[0] ?? [0, 0, 0]));
    el.width = Math.ceil(el.clientWidth * QUALITY);
    el.height = Math.ceil(el.clientHeight * QUALITY);
  }
  memory.t += dt;
  memory.cross += dt;
  memory.on += ((active ? 1 : 0) - memory.on) * Math.min(1, dt * 7);

  const width = el.width;
  const height = el.height;
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.globalCompositeOperation = "source-over";
  context.clearRect(0, 0, width, height);
  if (!width || !height || memory.on < 0.004 || !memory.fall || !memory.band) {
    return;
  }

  /* The light crosses from the middle and back; at least as wide as it is tall, so it is a swell, not a spike. */
  const at = 0.5 + 0.42 * Math.sin((memory.cross * TAU) / SWEEP);
  const wide = Math.max(0.2, (0.38 * height) / width);
  const columns = Math.ceil(width / COLUMN);
  context.fillStyle = memory.fall;
  for (let i = 0; i < columns; i++) {
    const u = ((i + 0.5) * COLUMN) / width;
    const near = Math.exp(-(((u - at) / wide) ** 2));
    const tall = height * (0.2 + 0.42 * near);
    const lit = 1 - Math.exp(-(((u - at) / (wide * 1.6)) ** 2));
    context.globalAlpha = STRENGTH * memory.on * (1 - 0.5 * lit);
    context.setTransform(COLUMN, 0, 0, tall, i * COLUMN, height);
    context.fillRect(0, -1, 1, 1);
  }

  /* The colour, through that shape: the band sliding slowly so the hues are never still. */
  const slide = ((memory.t * 0.03) % 1) * width;
  context.globalAlpha = 1;
  context.globalCompositeOperation = "source-in";
  context.setTransform(width, 0, 0, 1, -slide, 0);
  context.fillStyle = memory.band;
  context.fillRect(slide / width, 0, 1, height);
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.globalCompositeOperation = "source-over";
}

/**
 * Light that rises from the foot of the prompt box while a text model rewrites the prompt:
 * one band crossing back and forth. It fades out when the work ends and asks for no frames at rest.
 */
export function ThinkingGlow({ active }: { active: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const memory = useRef<Memory>({
    on: 0,
    cross: 0,
    t: 0,
    fall: null,
    band: null,
  });
  const reduced = useReducedMotionConfig() ?? false;

  useLayoutEffect(() => {
    const el = canvas.current;
    if (!el) return;
    if (reduced) {
      /* Held still: one frame at the middle, fully lit or cleared. */
      memory.current.on = active ? 1 : 0;
      memory.current.cross = 0;
      draw(el, memory.current, active, 0, true);
    }
  }, [active, reduced]);

  useEffect(() => {
    const el = canvas.current;
    if (!el || reduced) return;
    let raf = 0;
    let last = performance.now();
    let fresh = true;
    if (active && memory.current.on < 0.05) memory.current.cross = 0;
    const tick = (now: number) => {
      const dt = clamp((now - last) / 1000, 0, 0.1);
      last = now;
      draw(el, memory.current, active, dt || 0.001, fresh);
      fresh = false;
      if (active || memory.current.on >= 0.004) {
        raf = requestAnimationFrame(tick);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, reduced]);

  return (
    <span className={styles.box} aria-hidden="true" data-thinking-glow="">
      <canvas ref={canvas} className={styles.canvas} />
    </span>
  );
}
