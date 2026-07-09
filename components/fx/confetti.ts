/** Lightweight canvas confetti burst — no dependencies. */
export function burstConfetti() {
  if (typeof window === "undefined") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const canvas = document.createElement("canvas");
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = window.innerWidth * dpr;
  canvas.height = window.innerHeight * dpr;
  canvas.style.cssText =
    "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:120";
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    canvas.remove();
    return;
  }
  ctx.scale(dpr, dpr);

  const colors = ["#22d3ee", "#6366f1", "#a78bfa", "#34d399", "#fbbf24", "#fb7185"];
  const W = window.innerWidth;
  const H = window.innerHeight;

  interface P {
    x: number; y: number; vx: number; vy: number;
    size: number; rot: number; vr: number; color: string; shape: number;
  }
  const parts: P[] = Array.from({ length: 150 }, (_, i) => {
    const fromLeft = i % 2 === 0;
    return {
      x: fromLeft ? -12 : W + 12,
      y: H * (0.55 + Math.random() * 0.25),
      vx: (fromLeft ? 1 : -1) * (5 + Math.random() * 8),
      vy: -(8 + Math.random() * 8),
      size: 4 + Math.random() * 5,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.35,
      color: colors[i % colors.length],
      shape: i % 3,
    };
  });

  let frame = 0;
  const maxFrames = 120;
  const tick = () => {
    ctx.clearRect(0, 0, W, H);
    const alpha = Math.max(0, 1 - Math.pow(frame / maxFrames, 2));
    for (const p of parts) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.28;
      p.vx *= 0.988;
      p.rot += p.vr;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      if (p.shape === 0) ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      else if (p.shape === 1) {
        ctx.beginPath();
        ctx.arc(0, 0, p.size / 2.4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(0, -p.size / 2);
        ctx.lineTo(p.size / 2, p.size / 2);
        ctx.lineTo(-p.size / 2, p.size / 2);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
    frame++;
    if (frame < maxFrames) requestAnimationFrame(tick);
    else canvas.remove();
  };
  requestAnimationFrame(tick);
}
