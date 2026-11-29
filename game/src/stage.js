// EMBER CLASH — the arena and its background.
// A sunset fighting pit: gradient sky, a low sun, distant rooftops,
// torch flames on pillars and a crowd of silhouettes. The stage is
// deliberately darker and flatter than the fighters so the sprites
// always read first.
import { CONFIG } from './config.js';

let torchFlicker = 0;

export function drawStage(ctx, frame) {
  const w = CONFIG.canvasWidth;
  const h = CONFIG.canvasHeight;
  const groundY = CONFIG.groundY;
  torchFlicker = frame;

  // Sky gradient: deep violet down to ember orange.
  const sky = ctx.createLinearGradient(0, 0, 0, groundY);
  sky.addColorStop(0, CONFIG.stageSkyTop);
  sky.addColorStop(0.55, CONFIG.stageSkyMid);
  sky.addColorStop(1, CONFIG.stageSkyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, groundY + 2);

  // Low sun with a soft halo.
  const sunX = w / 2;
  const sunY = 330;
  const halo = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
  halo.addColorStop(0, 'rgba(255, 210, 62, 0.85)');
  halo.addColorStop(0.45, 'rgba(255, 150, 60, 0.35)');
  halo.addColorStop(1, 'rgba(255, 150, 60, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = CONFIG.stageSun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 58, 0, Math.PI * 2);
  ctx.fill();

  // Distant rooftops and towers, dark silhouettes against the sky.
  ctx.fillStyle = '#241038';
  drawRooftops(ctx, groundY);

  // Crowd silhouettes along the back of the arena.
  ctx.fillStyle = '#1a0b2e';
  drawCrowd(ctx, groundY, frame);

  // Arena floor: warm stone slabs with a glowing centre line.
  const floor = ctx.createLinearGradient(0, groundY, 0, h);
  floor.addColorStop(0, '#5a2e1a');
  floor.addColorStop(0.12, '#4a2416');
  floor.addColorStop(1, '#2a130c');
  ctx.fillStyle = floor;
  ctx.fillRect(0, groundY, w, h - groundY);
  ctx.strokeStyle = 'rgba(255, 180, 90, 0.25)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    const x = i * 160 + 20;
    ctx.beginPath();
    ctx.moveTo(x, groundY);
    ctx.lineTo(x - 60, h);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255, 210, 62, 0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, groundY + 2);
  ctx.lineTo(w, groundY + 2);
  ctx.stroke();

  // Torch pillars at both ends, flames flickering.
  drawTorch(ctx, 70, groundY);
  drawTorch(ctx, w - 70, groundY);
}

function drawRooftops(ctx, groundY) {
  const shapes = [
    [0, 420, 120, 130], [110, 380, 90, 170], [190, 440, 140, 110],
    [320, 400, 80, 150], [390, 450, 160, 100], [540, 390, 100, 160],
    [630, 445, 130, 105], [750, 405, 90, 145], [830, 450, 150, 100],
    [970, 395, 95, 155], [1050, 445, 140, 105], [1180, 410, 100, 140],
  ];
  for (const [x, y, rw, rh] of shapes) {
    ctx.fillRect(x, y, rw, groundY - y);
    // A few lit windows, scattered by a cheap hash so they never grid up.
    ctx.fillStyle = 'rgba(255, 200, 90, 0.75)';
    for (let wy = y + 18; wy < groundY - 16; wy += 34) {
      for (let wx = x + 14; wx < x + rw - 14; wx += 30) {
        if ((wx * 7 + wy * 13) % 5 === 0) ctx.fillRect(wx, wy, 10, 14);
      }
    }
    ctx.fillStyle = '#241038';
  }
}

function drawCrowd(ctx, groundY, frame) {
  // Heads bobbing gently; a cheap loop of arcs reads as a crowd.
  for (let x = 24; x < CONFIG.canvasWidth; x += 34) {
    const bob = Math.sin(frame * 0.05 + x * 0.35) * 3;
    ctx.beginPath();
    ctx.arc(x, groundY - 8 + bob, 11, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(x - 13, groundY - 8 + bob, 26, 10);
  }
}

function drawTorch(ctx, x, groundY) {
  // Stone pillar.
  ctx.fillStyle = '#3a2230';
  ctx.fillRect(x - 14, groundY - 150, 28, 150);
  ctx.fillStyle = '#57324a';
  ctx.fillRect(x - 20, groundY - 158, 40, 12);
  // Flame: three layered teardrops, flicker from the frame counter.
  const f = Math.sin(torchFlicker * 0.22 + x) * 4;
  drawFlame(ctx, x, groundY - 162, 16 + f * 0.4, '#ff5e1a');
  drawFlame(ctx, x, groundY - 158, 10 + f * 0.3, '#ffb347');
  drawFlame(ctx, x, groundY - 154, 5, '#ffe98a');
}

function drawFlame(ctx, x, y, size, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.quadraticCurveTo(x + size * 0.7, y - size * 0.2, x, y + size * 0.5);
  ctx.quadraticCurveTo(x - size * 0.7, y - size * 0.2, x, y - size);
  ctx.fill();
}
