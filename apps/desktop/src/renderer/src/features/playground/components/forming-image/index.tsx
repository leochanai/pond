/*
 * Adapted from Bencho's Generate (https://bencho.dev, MIT License), rewritten with CSS Modules and Pond tokens.
 * The resolve curve is Bencho's; driving it by real elapsed time instead of a percentage is Pond's.
 */
import { cn } from "@pond/ui";
import { useReducedMotionConfig } from "motion/react";
import { useEffect, useId, useState } from "react";
import styles from "./styles.module.css";

/** Highlights land a little under white, so the first forms read as print, not glare. */
const PAPER = 0.9;
/** How far the wait alone carries the picture: the rest belongs to the real result. */
const WAIT_CAP = 0.4;
/** Where the result takes over, and how long it takes to come sharp. */
const LAND_FROM = 0.35;
const LAND_MS = 1400;
/** A result this new still lands; an older one is just shown. */
const FRESH_MS = 1500;

const clamp = (value: number, min = 0, max = 1) =>
  Math.min(max, Math.max(min, value));
const smooth = (from: number, to: number, value: number) => {
  const x = clamp((value - from) / (to - from));
  return x * x * (3 - 2 * x);
};
const mix = (from: number, to: number, f: number) => from + (to - from) * f;

interface Nodes {
  noise: SVGFETurbulenceElement | null;
  warp: SVGFEDisplacementMapElement | null;
  blur: SVGFEGaussianBlurElement | null;
  tones: Array<Element>;
  face: HTMLElement | null;
  print: HTMLElement | null;
}

/** Writes one frame of the resolve: `t` from 0 (fog) to 1 (sharp), `seconds` for the drift. */
function paint(nodes: Nodes, t: number, seconds: number, tone: boolean) {
  const haze = smooth(0, 0.3, t);
  const form = smooth(0.1, 0.82, t);
  const grain = smooth(0.7, 1, t);
  const sd = mix(20, 1.6, 1 - (1 - form) ** 2.2);
  const k = tone ? mix(2.4, 1, form) : 1;
  const warp = 16 * (1 - smooth(0.05, 0.9, t)) ** 1.5;
  const f = 0.006 + 0.0018 * Math.sin(seconds * 0.9);
  nodes.noise?.setAttribute(
    "baseFrequency",
    `${f.toFixed(4)} ${(f * 1.3).toFixed(4)}`,
  );
  nodes.warp?.setAttribute("scale", warp.toFixed(2));
  nodes.blur?.setAttribute("stdDeviation", sd.toFixed(2));
  for (const node of nodes.tones) {
    node.setAttribute("slope", k.toFixed(3));
    node.setAttribute("intercept", (PAPER - PAPER * k).toFixed(3));
  }
  if (nodes.face) {
    nodes.face.style.opacity = String(haze * mix(0.7, 1, form));
    nodes.face.style.transform = `scale(${mix(1.04, 1, smooth(0, 0.9, t))})`;
  }
  if (nodes.print) {
    nodes.print.style.opacity = String(grain);
    nodes.print.style.filter = `blur(${mix(1.6, 0, grain).toFixed(2)}px)`;
  }
}

/** Finds the filter's moving parts and the pictures it runs on, all named after the filter's id. */
function nodesOf(id: string): Nodes {
  const filter = document.getElementById(id);
  return {
    noise: filter?.querySelector("feTurbulence") ?? null,
    warp: filter?.querySelector("feDisplacementMap") ?? null,
    blur: filter?.querySelector("feGaussianBlur") ?? null,
    tones: filter
      ? Array.from(filter.querySelectorAll("feFuncR, feFuncG, feFuncB"))
      : [],
    face: document.getElementById(`${id}-face`),
    print: document.getElementById(`${id}-print`),
  };
}

/** Turbulence, then displacement, blur and a contrast lift: the fog a picture forms out of. */
function Fog({ id }: { id: string }) {
  return (
    <svg className={styles.defs} aria-hidden="true">
      <filter
        id={id}
        x="-10%"
        y="-10%"
        width="120%"
        height="120%"
        colorInterpolationFilters="sRGB"
      >
        <feTurbulence
          type="fractalNoise"
          baseFrequency="0.006 0.0078"
          numOctaves={2}
          seed={7}
          result="noise"
        />
        <feDisplacementMap
          in="SourceGraphic"
          in2="noise"
          scale="16"
          xChannelSelector="R"
          yChannelSelector="G"
          result="warped"
        />
        <feGaussianBlur in="warped" stdDeviation="20" result="soft" />
        <feComponentTransfer in="soft">
          <feFuncR type="linear" slope="1" intercept="0" />
          <feFuncG type="linear" slope="1" intercept="0" />
          <feFuncB type="linear" slope="1" intercept="0" />
        </feComponentTransfer>
      </filter>
    </svg>
  );
}

/**
 * What a running job shows: the reference it edits, or a wash of Pond's accents, drifting in fog that
 * clears a little as the wait goes on. It never claims a percentage; the real result finishes the clearing.
 */
export function FormingSurface({
  src,
  startedAt,
  tau,
}: {
  src: string | null;
  startedAt: number;
  /** Seconds this kind of job usually takes to get most of the way. */
  tau: number;
}) {
  const id = `forming-${useId().replaceAll(":", "")}`;
  const reduced = useReducedMotionConfig() ?? false;

  useEffect(() => {
    const at = () => (Date.now() - startedAt) / 1000;
    const progress = () => WAIT_CAP * (1 - Math.exp(-at() / tau));
    const nodes = nodesOf(id);
    if (reduced) {
      paint(nodes, WAIT_CAP * 0.6, 0, Boolean(src));
      return;
    }
    let raf = 0;
    const tick = () => {
      paint(nodes, progress(), at(), Boolean(src));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [id, reduced, src, startedAt, tau]);

  return (
    <span className={styles.root} aria-hidden="true">
      <Fog id={id} />
      {src ? (
        <img
          id={`${id}-face`}
          className={styles.face}
          style={{ filter: `url(#${id})` }}
          src={src}
          alt=""
        />
      ) : (
        <span
          id={`${id}-face`}
          className={cn(styles.face, styles.wash)}
          style={{ filter: `url(#${id})` }}
        />
      )}
    </span>
  );
}

/**
 * A finished image. When it has only just arrived it comes sharp out of the fog, large shapes first and
 * fine detail last; otherwise, and with reduced motion, it is simply shown.
 */
export function LandingImage({
  src,
  alt,
  className,
  finishedAt,
}: {
  src: string;
  alt: string;
  className?: string;
  finishedAt: number | null;
}) {
  const reduced = useReducedMotionConfig() ?? false;
  const [landing, setLanding] = useState(
    () => finishedAt !== null && Date.now() - finishedAt < FRESH_MS,
  );
  const id = `landing-${useId().replaceAll(":", "")}`;

  useEffect(() => {
    if (!landing || reduced) return;
    const start = performance.now();
    const nodes = nodesOf(id);
    let raf = 0;
    const tick = (now: number) => {
      const f = clamp((now - start) / LAND_MS);
      paint(nodes, mix(LAND_FROM, 1, f), now / 1000, true);
      if (f < 1) raf = requestAnimationFrame(tick);
      else setLanding(false);
    };
    paint(nodes, LAND_FROM, start / 1000, true);
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [id, landing, reduced]);

  if (!landing) {
    return <img className={className} src={src} alt={alt} decoding="async" />;
  }
  if (reduced) {
    return (
      <img
        className={cn(className, styles.fade)}
        src={src}
        alt={alt}
        decoding="async"
        onAnimationEnd={() => setLanding(false)}
      />
    );
  }
  return (
    <>
      <Fog id={id} />
      <img
        id={`${id}-face`}
        className={className}
        style={{ filter: `url(#${id})`, opacity: 0 }}
        src={src}
        alt=""
      />
      <img
        id={`${id}-print`}
        className={className}
        style={{ opacity: 0 }}
        src={src}
        alt={alt}
      />
    </>
  );
}
