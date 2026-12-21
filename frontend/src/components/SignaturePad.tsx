import { useEffect, useRef, useState, type PointerEvent } from 'react';

type Point = { x: number; y: number };

/** Strokes this long (in CSS pixels, all strokes together) count as a signature; a stray tap does not. */
const MIN_INK_LENGTH = 60;
const INK = '#111111';

interface SignaturePadProps {
  /** Called with a PNG data URL when a stroke ends, or '' when the box is cleared or holds too little to count. */
  onChange: (dataUrl: string) => void;
  /** For the label: "Sign here", read out by screen readers. */
  label: string;
  invalid?: boolean;
  id?: string;
}

/**
 * A box to sign in with a finger, stylus or mouse. Strokes are kept as points, so the drawing survives the box being
 * resized (a phone turned sideways). The PNG sent on is cropped to the ink and transparent around it.
 */
export function SignaturePad({ onChange, label, invalid, id }: SignaturePadProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const strokes = useRef<Point[][]>([]);
  const drawing = useRef(false);
  const [empty, setEmpty] = useState(true);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  // Size the drawing surface to the box (sharp on high-density screens) and redraw on resize.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resize = () => {
      const ratio = window.devicePixelRatio || 1;
      const { width, height } = canvas.getBoundingClientRect();
      if (!width || !height) return;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      redraw(canvas, strokes.current, ratio);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  const pointAt = (e: PointerEvent<HTMLCanvasElement>): Point => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  function start(e: PointerEvent<HTMLCanvasElement>) {
    if (e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    drawing.current = true;
    strokes.current.push([pointAt(e)]);
    redraw(e.currentTarget, strokes.current, window.devicePixelRatio || 1);
  }

  function move(e: PointerEvent<HTMLCanvasElement>) {
    if (!drawing.current) return;
    e.preventDefault();
    const stroke = strokes.current[strokes.current.length - 1];
    // Coalesced events give the in-between points on fast strokes, for smoother lines.
    const events = e.nativeEvent.getCoalescedEvents?.() ?? [e.nativeEvent];
    const rect = e.currentTarget.getBoundingClientRect();
    for (const ev of events) stroke.push({ x: ev.clientX - rect.left, y: ev.clientY - rect.top });
    redraw(e.currentTarget, strokes.current, window.devicePixelRatio || 1);
  }

  function end() {
    if (!drawing.current) return;
    drawing.current = false;
    const signed = inkLength(strokes.current) >= MIN_INK_LENGTH;
    setEmpty(strokes.current.length === 0);
    onChangeRef.current(signed ? exportPng(strokes.current) : '');
  }

  function clear() {
    strokes.current = [];
    setEmpty(true);
    const canvas = canvasRef.current;
    if (canvas) redraw(canvas, [], window.devicePixelRatio || 1);
    onChangeRef.current('');
  }

  return (
    <div className={`sigpad${invalid ? ' is-invalid' : ''}`}>
      <div className="sigpad__box">
        <canvas
          ref={canvasRef}
          id={id}
          className="sigpad__canvas"
          role="img"
          aria-label={empty ? `${label}: empty` : `${label}: signed`}
          tabIndex={0}
          onPointerDown={start}
          onPointerMove={move}
          onPointerUp={end}
          onPointerCancel={end}
          onLostPointerCapture={end}
        />
        <span className="sigpad__line" aria-hidden="true">
          <span className="sigpad__x">&times;</span>
        </span>
        {empty && <span className="sigpad__placeholder" aria-hidden="true">Sign here</span>}
      </div>
      <div className="sigpad__bar">
        <span className="sigpad__hint">Use your finger, a stylus or the mouse.</span>
        <button className="link-btn" type="button" onClick={clear} disabled={empty}>Clear</button>
      </div>
    </div>
  );
}

function drawStroke(ctx: CanvasRenderingContext2D, stroke: Point[]) {
  if (stroke.length === 1) {
    ctx.beginPath();
    ctx.arc(stroke[0].x, stroke[0].y, ctx.lineWidth / 2, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  // Curves through the midpoints between points: smooth, without the corners of straight segments.
  ctx.beginPath();
  ctx.moveTo(stroke[0].x, stroke[0].y);
  for (let i = 1; i < stroke.length - 1; i++) {
    const mid = { x: (stroke[i].x + stroke[i + 1].x) / 2, y: (stroke[i].y + stroke[i + 1].y) / 2 };
    ctx.quadraticCurveTo(stroke[i].x, stroke[i].y, mid.x, mid.y);
  }
  const last = stroke[stroke.length - 1];
  ctx.lineTo(last.x, last.y);
  ctx.stroke();
}

function setInk(ctx: CanvasRenderingContext2D, width: number) {
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.fillStyle = INK;
}

function redraw(canvas: HTMLCanvasElement, strokes: Point[][], ratio: number) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  setInk(ctx, 2.6);
  strokes.forEach((s) => drawStroke(ctx, s));
}

function inkLength(strokes: Point[][]) {
  let total = 0;
  for (const s of strokes) {
    for (let i = 1; i < s.length; i++) total += Math.hypot(s[i].x - s[i - 1].x, s[i].y - s[i - 1].y);
  }
  return total;
}

/** The signature cropped to its ink with a margin, drawn at up to 2x for print, as a transparent PNG. */
function exportPng(strokes: Point[][]) {
  const all = strokes.flat();
  const pad = 12;
  const minX = Math.min(...all.map((p) => p.x)) - pad;
  const minY = Math.min(...all.map((p) => p.y)) - pad;
  const width = Math.max(...all.map((p) => p.x)) + pad - minX;
  const height = Math.max(...all.map((p) => p.y)) + pad - minY;
  const scale = Math.min(2, 1200 / width, 600 / height);
  const out = document.createElement('canvas');
  out.width = Math.max(1, Math.round(width * scale));
  out.height = Math.max(1, Math.round(height * scale));
  const ctx = out.getContext('2d');
  if (!ctx) return '';
  ctx.setTransform(scale, 0, 0, scale, -minX * scale, -minY * scale);
  setInk(ctx, 2.6);
  strokes.forEach((s) => drawStroke(ctx, s));
  return out.toDataURL('image/png');
}
