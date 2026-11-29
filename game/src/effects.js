// EMBER CLASH — particles, hit sparks, floating damage text, screen shake.
// Effects are pure visuals: they never decide a hit, they only sell one.
export class Effects {
  constructor() {
    this.particles = [];
    this.texts = [];
    this.shakeMagnitude = 0;
    this.shakeX = 0;
    this.shakeY = 0;
  }

  clear() {
    this.particles = [];
    this.texts = [];
    this.shakeMagnitude = 0;
    this.shakeX = 0;
    this.shakeY = 0;
  }

  addShake(magnitude) {
    this.shakeMagnitude = Math.max(this.shakeMagnitude, magnitude);
  }

  // A starburst of sparks where a blow lands.
  hitSpark(x, y, colour, count = 16, power = 6) {
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.6;
      const speed = power * (0.4 + Math.random() * 0.8);
      this.particles.push({
        kind: 'spark', x, y,
        vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 1.5,
        life: 14 + Math.floor(Math.random() * 10), maxLife: 24,
        size: 2 + Math.random() * 3, colour,
      });
    }
    // One bright core flash.
    this.particles.push({
      kind: 'flash', x, y, vx: 0, vy: 0, life: 5, maxLife: 5,
      size: 26, colour: '#ffffff',
    });
  }

  // A small ring that expands from a blocked hit.
  blockSpark(x, y) {
    this.particles.push({
      kind: 'ring', x, y, vx: 0, vy: 0, life: 10, maxLife: 10,
      size: 8, colour: '#cfe6ff',
    });
  }

  // Dust kicked up by a landing jump or a heavy slam.
  dust(x, y, count = 8) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        kind: 'dust', x: x + (Math.random() - 0.5) * 30, y: y - Math.random() * 4,
        vx: (Math.random() - 0.5) * 2.4, vy: -Math.random() * 1.6,
        life: 18 + Math.floor(Math.random() * 8), maxLife: 26,
        size: 4 + Math.random() * 5, colour: 'rgba(190, 150, 110, 0.7)',
      });
    }
  }

  // Ember trail behind a projectile.
  trail(x, y, colour) {
    this.particles.push({
      kind: 'ember', x, y, vx: (Math.random() - 0.5) * 1.2, vy: (Math.random() - 0.5) * 1.2,
      life: 12, maxLife: 12, size: 3 + Math.random() * 3, colour,
    });
  }

  damageNumber(x, y, amount, colour = '#ffffff') {
    this.texts.push({
      x: x + (Math.random() - 0.5) * 16, y: y - 8,
      vy: -1.6, life: 40, maxLife: 40,
      text: String(amount), colour,
    });
  }

  update() {
    for (const p of this.particles) {
      p.x += p.vx;
      p.y += p.vy;
      if (p.kind === 'spark' || p.kind === 'dust') p.vy += 0.22;
      p.life -= 1;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    // Cap the particle list so a long brawl can never grow it without bound.
    if (this.particles.length > 400) this.particles.splice(0, this.particles.length - 400);
    for (const t of this.texts) {
      t.y += t.vy;
      t.life -= 1;
    }
    this.texts = this.texts.filter((t) => t.life > 0);
    // Shake decays and re-rolls its offset each frame.
    if (this.shakeMagnitude > 0.3) {
      this.shakeX = (Math.random() - 0.5) * 2 * this.shakeMagnitude;
      this.shakeY = (Math.random() - 0.5) * 2 * this.shakeMagnitude;
      this.shakeMagnitude *= 0.82;
    } else {
      this.shakeMagnitude = 0;
      this.shakeX = 0;
      this.shakeY = 0;
    }
  }

  draw(ctx) {
    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      if (p.kind === 'spark' || p.kind === 'ember') {
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.colour;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * alpha + 0.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'flash') {
        ctx.globalAlpha = alpha * 0.9;
        ctx.fillStyle = p.colour;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1.6 - alpha * 0.6), 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'ring') {
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = p.colour;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size + (p.maxLife - p.life) * 4, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.kind === 'dust') {
        ctx.globalAlpha = alpha * 0.8;
        ctx.fillStyle = p.colour;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    for (const t of this.texts) {
      const alpha = Math.max(0, t.life / t.maxLife);
      ctx.globalAlpha = alpha;
      ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(0,0,0,0.7)';
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillStyle = t.colour;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;
  }
}
