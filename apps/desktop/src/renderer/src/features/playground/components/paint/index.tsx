import { cssVars } from "@pond/ui";
import { useEffect, useRef, useState } from "react";
import type { PointerEvent } from "react";
import styles from "./styles.module.css";

/** One brush stroke. Points and size are fractions of the image width and height, so any scale replays it. */
export interface Stroke {
  size: number;
  points: Array<[number, number]>;
}

/** Shown over the image while painting; the mask itself is pure white on black. */
const INK = "rgba(255, 64, 129, 0.5)";

function trace(
  context: CanvasRenderingContext2D,
  strokes: ReadonlyArray<Stroke>,
  width: number,
  height: number,
) {
  context.lineCap = "round";
  context.lineJoin = "round";
  for (const stroke of strokes) {
    const [first, ...rest] = stroke.points;
    if (!first) continue;
    context.lineWidth = stroke.size * width;
    context.beginPath();
    context.moveTo(first[0] * width, first[1] * height);
    for (const [x, y] of rest.length ? rest : [first]) {
      context.lineTo(x * width, y * height);
    }
    context.stroke();
  }
}

/** Draws the strokes at the image's own size, white where Nano Banana 3 may change it. */
export async function maskFor(
  src: string,
  strokes: ReadonlyArray<Stroke>,
): Promise<string | null> {
  if (!strokes.length) return null;
  const image = new Image();
  image.src = src;
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const context = canvas.getContext("2d");
  if (!context) return null;
  context.fillStyle = "#000";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.strokeStyle = "#fff";
  trace(context, strokes, canvas.width, canvas.height);
  return canvas.toDataURL("image/png");
}

/** Where the pointer is, as a fraction of the frame. */
function point(event: PointerEvent<HTMLDivElement>): [number, number] {
  const rect = event.currentTarget.getBoundingClientRect();
  return [
    Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width)),
    Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height)),
  ];
}

/** The image with a brush over it. Dragging paints the area to repaint. */
export function PaintCanvas({
  src,
  ratio,
  brush,
  strokes,
  onStrokes,
  alt,
}: {
  src: string;
  ratio: number;
  brush: number;
  strokes: ReadonlyArray<Stroke>;
  onStrokes: (next: Array<Stroke>) => void;
  alt: string;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawing = useRef<Stroke | null>(null);
  const [cursor, setCursor] = useState<{ x: number; y: number } | null>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const node = frame.current;
    if (!node) return;
    const observer = new ResizeObserver(() => setWidth(node.clientWidth));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const node = canvas.current;
    const box = frame.current;
    if (!node || !box) return;
    const scale = window.devicePixelRatio || 1;
    node.width = Math.round(box.clientWidth * scale);
    node.height = Math.round(box.clientHeight * scale);
    const context = node.getContext("2d");
    if (!context) return;
    context.clearRect(0, 0, node.width, node.height);
    context.strokeStyle = INK;
    trace(context, strokes, node.width, node.height);
  }, [strokes, width]);

  return (
    <div
      ref={frame}
      className={styles.frame}
      style={cssVars({ "--ratio": ratio })}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        drawing.current = { size: brush, points: [point(event)] };
        onStrokes([...strokes, drawing.current]);
      }}
      onPointerMove={(event) => {
        const rect = event.currentTarget.getBoundingClientRect();
        setCursor({
          x: event.clientX - rect.left,
          y: event.clientY - rect.top,
        });
        const stroke = drawing.current;
        if (!stroke || !event.buttons) return;
        stroke.points = [...stroke.points, point(event)];
        onStrokes([...strokes.slice(0, -1), { ...stroke }]);
      }}
      onPointerUp={() => {
        drawing.current = null;
      }}
      onPointerLeave={() => setCursor(null)}
    >
      <img className={styles.image} src={src} alt={alt} draggable={false} />
      <canvas ref={canvas} className={styles.ink} />
      {cursor ? (
        <span
          className={styles.cursor}
          style={cssVars({
            "--x": `${cursor.x}px`,
            "--y": `${cursor.y}px`,
            "--size": `${brush * width}px`,
          })}
        />
      ) : null}
    </div>
  );
}
