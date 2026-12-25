// Sky and weather: the day/night cycle, dawn and dusk tints, stars,
// drifting clouds, rain, fireflies, birds, dust and celebration sparks.

export function nightAmount(dayTime) {
  // dayTime 0..1, 0.3 = morning, 0.5 = noon, 0.72 = dusk, 0.9 = night
  const sun = Math.sin((dayTime - 0.25) * Math.PI * 2);
  return Math.max(0, Math.min(1, (0.25 - sun) / 0.75));
}

export function clockLabel(dayTime) {
  const hours = (dayTime * 24) % 24;
  const h = Math.floor(hours);
  const m = Math.floor((hours - h) * 60);
  const names = [[5, 'Night'], [7, 'Dawn'], [11, 'Morning'], [14, 'Midday'], [17, 'Afternoon'], [20, 'Dusk'], [24, 'Night']];
  const name = names.find(([limit]) => h < limit)?.[1] ?? 'Night';
  return { name, time: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}` };
}

export class Effects {
  constructor() {
    this.particles = [];
    this.birds = Array.from({ length: 9 }, (_, i) => ({
      x: 400 + i * 380, y: 300 + (i % 4) * 420, phase: i * 1.7, speed: 26 + i * 3,
    }));
    this.clouds = Array.from({ length: 14 }, (_, i) => ({
      x: (i * 613) % 3800, y: (i * 389) % 2800, s: 0.8 + (i % 5) * 0.28, speed: 7 + (i % 4) * 3,
    }));
    this.rainDrops = Array.from({ length: 180 }, () => ({
      x: Math.random(), y: Math.random(), v: 0.7 + Math.random() * 0.6,
    }));
  }

  burst(x, y, color, n = 22, speed = 190) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.35 + Math.random() * 0.85);
      this.particles.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 70,
        life: 0.7 + Math.random() * 0.7, age: 0, color, size: 3 + Math.random() * 4, gravity: 260,
      });
    }
  }

  dust(x, y, n = 1) {
    for (let i = 0; i < n; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 18, y,
        vx: (Math.random() - 0.5) * 36, vy: -14 - Math.random() * 22,
        life: 0.55 + Math.random() * 0.4, age: 0, color: 'rgba(216,192,147,0.75)',
        size: 5 + Math.random() * 7, gravity: -30,
      });
    }
  }

  sparkle(x, y, color = '#ffd97a') {
    this.particles.push({
      x, y, vx: (Math.random() - 0.5) * 30, vy: -34 - Math.random() * 30,
      life: 0.8, age: 0, color, size: 3.2, gravity: -18,
    });
  }

  update(dt, state) {
    for (const p of this.particles) {
      p.age += dt;
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    this.particles = this.particles.filter((p) => p.age < p.life);
    for (const bird of this.birds) {
      bird.x += bird.speed * dt;
      bird.y += Math.sin(state.time * 0.8 + bird.phase) * 14 * dt;
      if (bird.x > 3800) { bird.x = -120; bird.y = 240 + Math.random() * 1900; }
    }
    for (const cloud of this.clouds) {
      cloud.x += cloud.speed * dt * (state.weather === 'rain' ? 2.4 : 1);
      if (cloud.x > 4000) cloud.x = -320;
    }
  }

  drawParticles(ctx) {
    for (const p of this.particles) {
      const alpha = 1 - p.age / p.life;
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.6 + alpha * 0.6), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawBirds(ctx, time, night) {
    if (night > 0.75) return;
    ctx.strokeStyle = 'rgba(43,51,80,0.75)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (const bird of this.birds) {
      const flap = Math.sin(time * 9 + bird.phase * 4) * 7;
      ctx.beginPath();
      ctx.moveTo(bird.x - 15, bird.y + flap);
      ctx.quadraticCurveTo(bird.x - 5, bird.y - 5, bird.x, bird.y);
      ctx.quadraticCurveTo(bird.x + 5, bird.y - 5, bird.x + 15, bird.y + flap);
      ctx.stroke();
    }
  }

  drawCloudShadows(ctx) {
    for (const cloud of this.clouds) {
      ctx.fillStyle = 'rgba(35,50,70,0.13)';
      for (const [dx, dy, r] of [[0, 0, 120], [-90, 18, 82], [95, 14, 88], [10, -34, 76]]) {
        ctx.beginPath();
        ctx.ellipse(cloud.x + dx * cloud.s, cloud.y + dy * cloud.s, r * cloud.s, r * 0.42 * cloud.s, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  drawSkyTint(ctx, w, h, dayTime, night) {
    // dawn / dusk warmth
    const sun = Math.sin((dayTime - 0.25) * Math.PI * 2);
    const golden = Math.max(0, 1 - Math.abs(sun) * 2.6) * (night < 0.9 ? 1 : 0);
    if (golden > 0.02) {
      ctx.fillStyle = `rgba(255,150,70,${golden * 0.16})`;
      ctx.fillRect(0, 0, w, h);
    }
    if (night > 0.02) {
      ctx.fillStyle = `rgba(18,26,58,${night * 0.46})`;
      ctx.fillRect(0, 0, w, h);
      // stars
      ctx.fillStyle = `rgba(255,250,230,${night * 0.85})`;
      for (let i = 0; i < 110; i++) {
        const x = ((i * 733) % 1280) / 1280 * w;
        const y = ((i * 397) % 720) / 720 * h * 0.7;
        const tw = 0.6 + Math.abs(Math.sin(i * 2.7)) * 1.5;
        ctx.beginPath();
        ctx.arc(x, y, tw, 0, Math.PI * 2);
        ctx.fill();
      }
      // moon
      const mx = w - 130, my = 92;
      ctx.fillStyle = `rgba(253,246,227,${night})`;
      ctx.beginPath(); ctx.arc(mx, my, 27, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = `rgba(18,26,58,${night * 0.85})`;
      ctx.beginPath(); ctx.arc(mx + 13, my - 7, 23, 0, Math.PI * 2); ctx.fill();
    }
  }

  drawRain(ctx, w, h, dt, time) {
    ctx.strokeStyle = 'rgba(190,220,240,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (const drop of this.rainDrops) {
      drop.y += drop.v * dt * 1.5;
      drop.x += dt * 0.12;
      if (drop.y > 1) { drop.y = -0.02; drop.x = Math.random(); }
      if (drop.x > 1) drop.x -= 1;
      const x = drop.x * w, y = drop.y * h;
      ctx.moveTo(x, y);
      ctx.lineTo(x - 5, y + 17);
    }
    ctx.stroke();
    ctx.fillStyle = 'rgba(70,95,125,0.16)';
    ctx.fillRect(0, 0, w, h);
  }

  drawFireflies(ctx, view, time, night) {
    if (night < 0.3) return;
    for (let i = 0; i < 46; i++) {
      const seed = i * 127.1;
      const x = view.x + ((seed * 37) % Math.max(1, view.w)) + Math.sin(time * 0.7 + seed) * 34;
      const y = view.y + ((seed * 91) % Math.max(1, view.h)) + Math.cos(time * 0.9 + seed * 2) * 26;
      const glow = (0.35 + 0.65 * Math.abs(Math.sin(time * 1.8 + seed))) * night;
      ctx.fillStyle = `rgba(255,232,150,${glow})`;
      ctx.beginPath();
      ctx.arc(x, y, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
