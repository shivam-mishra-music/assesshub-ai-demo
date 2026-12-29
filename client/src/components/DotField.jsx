import { useEffect, useRef } from "react";

const MAX = 500;
/** One bubble per person, until there are too many to draw. */
export const perBubble = (count) => {
  if (count <= MAX) return 1;
  const raw = count / MAX;
  const power = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 5, 10].map((n) => n * power).find((n) => n >= raw);
};

export default function DotField({ count, className = "" }) {
  const ref = useRef(null);
  const shown = useRef(0);
  const target = Math.min(MAX, Math.ceil((count || 0) / perBubble(count || 0)));

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext("2d");
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let frame;

    const draw = () => {
      const { width: w, height: h } = canvas.getBoundingClientRect();
      if (!w || !h) return;
      const dpr = Math.min(devicePixelRatio || 1, 2);
      if (canvas.width !== Math.round(w * dpr)) canvas.width = Math.round(w * dpr);
      if (canvas.height !== Math.round(h * dpr)) canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // The grid always holds MAX bubbles, so 150 and 500 are comparable by eye.
      let cols = Math.max(1, Math.round(Math.sqrt((MAX * w) / h)));
      while (Math.ceil(MAX / cols) * (w / cols) > h && cols < MAX) cols++;
      const cell = w / cols;
      const r = cell * 0.36;
      ctx.lineWidth = Math.max(1, cell * 0.045);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `600 ${cell * 0.32}px "Archivo Variable", sans-serif`;
      for (let i = 0; i < MAX; i++) {
        const x = (i % cols) * cell + cell / 2;
        const y = Math.floor(i / cols) * cell + cell / 2;
        const grow = Math.max(0, Math.min(1, shown.current - i));
        if (grow < 1) {
          ctx.strokeStyle = ctx.fillStyle = "rgb(255 255 255 / .42)";
          ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
          ctx.fillText("ABCD"[(i % cols) % 4], x, y + cell * 0.02);
        }
        if (grow > 0) {
          ctx.fillStyle = "#fff";
          ctx.beginPath(); ctx.arc(x, y, (r + 0.5) * grow, 0, Math.PI * 2); ctx.fill();
        }
      }
    };

    const from = shown.current;
    const start = performance.now();
    const run = (now) => {
      const t = motion.matches ? 1 : Math.min(1, (now - start) / 900);
      shown.current = from + (target - from) * (1 - (1 - t) ** 3);
      draw();
      if (t < 1) frame = requestAnimationFrame(run);
    };
    frame = requestAnimationFrame(run);
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    document.fonts?.ready.then(draw);
    return () => { cancelAnimationFrame(frame); observer.disconnect(); };
  }, [target]);

  return <canvas ref={ref} aria-hidden="true" className={`block size-full ${className}`} />;
}
