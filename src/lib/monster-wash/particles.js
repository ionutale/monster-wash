// A small canvas field for foam, water, sparkles, mud and dryer droplets.
// One rAF loop, capped per kind, and it sleeps as soon as the field empties.

const COLORS = {
  foam: ['#eaf7ff', '#c9f1ff', '#ffffff'],
  water: ['#6fd8ff', '#9fe7ff', '#3fb8e8'],
  sparkle: ['#ffe082', '#fff3c4', '#ffc14d'],
  mud: ['#4a2b1a', '#5e3a22', '#3a2114'],
  dry: ['#9fe7ff', '#eaf7ff', '#6fd8ff']
};

const BASE_COUNT = { foam: 16, water: 24, sparkle: 14, mud: 8, dry: 18 };

function rand(min, max) {
  return min + Math.random() * (max - min);
}

function pick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

export function createParticleField(canvas, { reduced = false, budget = {} } = {}) {
  const ctx = canvas.getContext('2d');
  let particles = [];
  let raf = 0;
  let last = 0;
  let width = 1;
  let height = 1;
  let dpr = 1;

  function sizeFor(kind) {
    const key = kind === 'dry' ? 'water' : kind;
    return budget[key] ?? 60;
  }

  function draw(p) {
    const t = p.age / p.life;
    const fade = p.kind === 'sparkle'
      ? Math.sin(Math.min(1, t) * Math.PI)
      : 1 - t;
    ctx.globalAlpha = Math.max(0, Math.min(1, fade * p.alpha));

    if (p.kind === 'foam') {
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size);
      g.addColorStop(0, 'rgba(255,255,255,0.95)');
      g.addColorStop(0.55, 'rgba(210,244,255,0.7)');
      g.addColorStop(1, 'rgba(170,230,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath();
      ctx.arc(p.x - p.size * 0.28, p.y - p.size * 0.3, p.size * 0.24, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    if (p.kind === 'water' || p.kind === 'dry') {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.size, p.size * 1.7, 0, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    if (p.kind === 'mud') {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(24,13,8,0.35)';
      ctx.beginPath();
      ctx.arc(p.x + p.size * 0.25, p.y + p.size * 0.2, p.size * 0.45, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    // sparkle: a four-point star
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.moveTo(0, -p.size);
    ctx.lineTo(p.size * 0.28, -p.size * 0.28);
    ctx.lineTo(p.size, 0);
    ctx.lineTo(p.size * 0.28, p.size * 0.28);
    ctx.lineTo(0, p.size);
    ctx.lineTo(-p.size * 0.28, p.size * 0.28);
    ctx.lineTo(-p.size, 0);
    ctx.lineTo(-p.size * 0.28, -p.size * 0.28);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function frame(now) {
    raf = 0;
    const dt = Math.min(40, now - last);
    last = now;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    for (const p of particles) {
      p.age += dt;
      p.x += (p.vx * dt) / 1000;
      p.y += (p.vy * dt) / 1000;
      if (p.kind === 'water' || p.kind === 'mud') p.vy += 700 * (dt / 1000);
      if (p.kind === 'dry') p.vy -= 140 * (dt / 1000);
      if (p.age < p.life) draw(p);
    }
    ctx.globalAlpha = 1;

    particles = particles.filter((p) => p.age < p.life);
    if (particles.length) {
      raf = requestAnimationFrame(frame);
    } else {
      ctx.clearRect(0, 0, width, height);
    }
  }

  function start() {
    if (raf) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  function burst(kind, { x = 0.5, y = 0.5, count } = {}) {
    const cap = sizeFor(kind);
    const live = particles.reduce((n, p) => n + (p.kind === kind ? 1 : 0), 0);
    const base = count ?? BASE_COUNT[kind] ?? 12;
    const n = Math.min(Math.max(0, cap - live), Math.max(1, Math.round(base * (reduced ? 0.5 : 1))));
    if (n <= 0) return;

    for (let i = 0; i < n; i += 1) {
      const px = (x + rand(-0.06, 0.06)) * width;
      const py = (y + rand(-0.05, 0.05)) * height;
      const colors = COLORS[kind] ?? COLORS.water;
      const p = {
        kind,
        x: px,
        y: py,
        vx: 0,
        vy: 0,
        size: 4,
        rot: 0,
        life: 700,
        age: 0,
        alpha: 0.9,
        color: pick(colors)
      };

      if (kind === 'foam') {
        p.vx = rand(-26, 26);
        p.vy = rand(-38, -8);
        p.size = rand(5, 13);
        p.life = rand(750, 1300);
      } else if (kind === 'water') {
        p.vx = rand(-28, 28);
        p.vy = rand(40, 150);
        p.size = rand(2, 5.5);
        p.life = rand(480, 900);
      } else if (kind === 'dry') {
        p.vx = rand(-70, 70);
        p.vy = rand(-95, -30);
        p.size = rand(1.5, 4);
        p.life = rand(380, 650);
      } else if (kind === 'mud') {
        p.vx = rand(-55, 55);
        p.vy = rand(-90, -20);
        p.size = rand(2.5, 6.5);
        p.life = rand(450, 800);
      } else {
        p.vx = rand(-24, 24);
        p.vy = rand(-26, 26);
        p.size = rand(3, 8);
        p.life = rand(600, 1000);
        p.rot = rand(0, Math.PI);
      }

      particles.push(p);
    }
    start();
  }

  return {
    resize(nextWidth, nextHeight, nextDpr = 1) {
      width = Math.max(1, nextWidth);
      height = Math.max(1, nextHeight);
      dpr = Math.max(1, nextDpr);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      if (particles.length) start();
    },
    burst,
    clear() {
      particles = [];
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
    },
    stop() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    }
  };
}
