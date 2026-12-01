const MAX = 72;
const NOODLES = ["#7a6a5c", "#6a5b4e", "#8d7b6a", "#5e5146", "#948270"];

export function createFx(canvas) {
  const ctx = canvas.getContext("2d");
  const particles = [];
  let w = 1;
  let h = 1;
  let dpr = 1;

  function resize(width, height) {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    w = Math.max(1, Math.round(width));
    h = Math.max(1, Math.round(height));
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function push(particle) {
    if (particles.length >= MAX) return;
    particle.max = particle.life;
    particles.push(particle);
  }

  function spawn(kind, x, y, dx, dy) {
    const dist = Math.hypot(dx, dy) || 1;
    const nx = dx / dist;
    const ny = dy / dist;
    if (kind === "bubble") {
      push({
        kind,
        x,
        y,
        vx: nx * 36 + (Math.random() - 0.5) * 46,
        vy: -90 - Math.random() * 80,
        life: 0.75 + Math.random() * 0.35,
        size: 3.2 + Math.random() * 4.2
      });
      return;
    }
    if (kind === "drop") {
      push({
        kind,
        x,
        y,
        vx: nx * 50 + (Math.random() - 0.5) * 50,
        vy: -70 - Math.random() * 90,
        life: 0.55 + Math.random() * 0.25,
        size: 2 + Math.random() * 2.2,
        color: Math.random() < 0.5 ? "#e7f7ff" : "#9fd4ea"
      });
      return;
    }
    push({
      kind: "noodle",
      x,
      y,
      vx: nx * (70 + Math.random() * 130) + (Math.random() - 0.5) * 70,
      vy: Math.min(-30, ny * 70) - 110 - Math.random() * 150,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 12,
      life: 0.72 + Math.random() * 0.38,
      size: 4.5 + Math.random() * 4.5,
      w: 2 + Math.random() * 1.3,
      color: NOODLES[(Math.random() * NOODLES.length) | 0]
    });
  }

  function burst(cx, cy) {
    for (let i = 0; i < 20; i += 1) {
      if (particles.length >= MAX) break;
      const angle = Math.random() * Math.PI * 2;
      const speed = 90 + Math.random() * 240;
      push({
        kind: "splash",
        x: cx + Math.cos(angle) * 8,
        y: cy + Math.sin(angle) * 6,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 90,
        life: 0.42 + Math.random() * 0.32,
        size: 2.2 + Math.random() * 3.6,
        color: i % 3 === 0 ? "#ffffff" : "#8fd4f5"
      });
    }
  }

  function tick(dt) {
    if (w < 2) return;
    ctx.clearRect(0, 0, w, h);
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      const gravity = p.kind === "bubble" ? 90 : p.kind === "drop" ? 780 : p.kind === "splash" ? 980 : 1500;
      p.vy += gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === "noodle") {
        p.rot += p.vr * dt;
        if (p.y > h - 10 && p.vy > 0) {
          p.y = h - 10;
          p.vy *= -0.28;
          p.vx *= 0.62;
          p.vr *= 0.6;
        }
      }
      draw(p);
    }
  }

  function draw(p) {
    const alpha = Math.max(0, p.life / p.max);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.globalAlpha = alpha;
    if (p.kind === "noodle") {
      ctx.rotate(p.rot);
      ctx.strokeStyle = p.color;
      ctx.lineWidth = p.w;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(0, 0, p.size, 0.35, 2.7);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(p.size * 0.5, p.size * 0.1, p.size * 0.62, 2.1, 5.2);
      ctx.stroke();
    } else if (p.kind === "bubble") {
      ctx.strokeStyle = "#e6b422";
      ctx.lineWidth = 1.5;
      ctx.fillStyle = "rgba(255, 226, 140, 0.42)";
      ctx.beginPath();
      ctx.arc(0, 0, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,.95)";
      ctx.beginPath();
      ctx.arc(-p.size * 0.28, -p.size * 0.32, Math.max(0.7, p.size * 0.28), 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(0, 0, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,.85)";
      ctx.beginPath();
      ctx.arc(-p.size * 0.28, -p.size * 0.3, Math.max(0.7, p.size * 0.35), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function clear() {
    particles.length = 0;
    if (w > 1) ctx.clearRect(0, 0, w, h);
  }

  return {
    resize,
    spawn,
    burst,
    tick,
    clear,
    size() {
      return { w, h };
    }
  };
}
