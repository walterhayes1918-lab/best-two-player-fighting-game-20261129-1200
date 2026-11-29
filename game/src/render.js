// EMBER CLASH — drawing the fighters and the HUD.
// Fighters are drawn from paths and rectangles only: no image assets.
// Kira is a slim ember swordsman with a headband and a flaming blade;
// Rook is a broad stone brawler with blocky shoulders and stone fists.
import { CONFIG } from './config.js';
import { FIGHTER_STATES } from './fighter.js';

export function drawFighter(ctx, fighter, frame) {
  const { x, y } = fighter;
  const w = fighter.width;
  const h = fighter.height;
  const dir = fighter.facing;
  const flash = fighter.flashFrames > 0;

  ctx.save();
  ctx.translate(x, y);

  if (fighter.state === FIGHTER_STATES.KO) {
    // Lying flat on the ground, knocked out.
    ctx.rotate(dir * 0.12);
    ctx.translate(0, -14);
    drawBodyLying(ctx, fighter, w, h, flash);
    ctx.restore();
    return;
  }

  // Walk bob and jump squash.
  let bob = 0;
  if (fighter.state === FIGHTER_STATES.WALK) bob = Math.abs(Math.sin(fighter.walkCycle * 0.35)) * 3;
  if (fighter.state === FIGHTER_STATES.JUMP) bob = -2;
  ctx.translate(0, -bob);

  // Lean into movement and attacks.
  let lean = 0;
  if (fighter.state === FIGHTER_STATES.WALK) lean = dir * 0.06;
  if (fighter.state === FIGHTER_STATES.ATTACK && fighter.currentMove) {
    const move = fighter.currentMove;
    const t = fighter.stateFrame / (move.startup + move.active + move.recovery);
    lean = dir * (0.12 + Math.sin(t * Math.PI) * 0.18);
  }
  if (fighter.state === FIGHTER_STATES.HIT) lean = -dir * 0.16;
  ctx.rotate(lean);

  const main = flash ? '#ffffff' : fighter.colour;
  const secondary = flash ? '#ffffff' : fighter.secondary;
  const dark = flash ? '#dddddd' : fighter.dark;

  if (fighter.player === 1) drawKira(ctx, fighter, main, secondary, dark, dir, frame);
  else drawRook(ctx, fighter, main, secondary, dark, dir, frame);

  // The slash arc of an active attack: a bright crescent at the move's reach.
  if (fighter.state === FIGHTER_STATES.ATTACK && fighter.currentMove) {
    drawAttackArc(ctx, fighter, dir);
  }
  ctx.restore();

  // Block shield shimmer, drawn in world space.
  if (fighter.state === FIGHTER_STATES.BLOCK || fighter.blocking) {
    ctx.save();
    ctx.globalAlpha = 0.35 + 0.1 * Math.sin(frame * 0.3);
    ctx.fillStyle = fighter.secondary;
    ctx.beginPath();
    ctx.ellipse(x + dir * (w / 2 + 6), y - h / 2, 14, h / 2 + 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawKira(ctx, fighter, main, secondary, dark, dir, frame) {
  const h = fighter.height;
  const legSwing = fighter.state === FIGHTER_STATES.WALK
    ? Math.sin(fighter.walkCycle * 0.35) * 10 : 0;
  // Legs.
  ctx.fillStyle = dark;
  ctx.fillRect(-14 + legSwing, -34, 12, 34);
  ctx.fillRect(2 - legSwing, -34, 12, 34);
  // Boots.
  ctx.fillStyle = '#2b1608';
  ctx.fillRect(-16 + legSwing, -8, 16, 8);
  ctx.fillRect(0 - legSwing, -8, 16, 8);
  // Torso: slim gi jacket.
  ctx.fillStyle = main;
  ctx.beginPath();
  ctx.moveTo(-18, -92);
  ctx.lineTo(18, -92);
  ctx.lineTo(14, -34);
  ctx.lineTo(-14, -34);
  ctx.closePath();
  ctx.fill();
  // Belt sash.
  ctx.fillStyle = secondary;
  ctx.fillRect(-16, -42, 32, 8);
  // Arms: one back, one forward holding the blade hilt.
  ctx.fillStyle = main;
  ctx.fillRect(-24, -88, 10, 34);
  ctx.fillRect(14, -88, 10, 30);
  // Head with headband and trailing ties.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(0, -104, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = secondary;
  ctx.fillRect(-13, -114, 26, 5);
  ctx.fillRect(-16 - dir * 4, -112, 4, 18 + Math.sin(frame * 0.2) * 2);
  ctx.fillRect(-20 - dir * 6, -110, 4, 14);
  // Eyes looking toward the opponent.
  ctx.fillStyle = '#1a1a1a';
  ctx.fillRect(dir * 4, -106, 3, 4);
  // Ember blade: drawn during attacks and idle, angled by state.
  drawBlade(ctx, fighter, secondary, dir);
}

function drawBlade(ctx, fighter, colour, dir) {
  let angle = -0.5;
  if (fighter.state === FIGHTER_STATES.ATTACK && fighter.currentMove) {
    const move = fighter.currentMove;
    const total = move.startup + move.active + move.recovery;
    const t = fighter.stateFrame / total;
    angle = -1.6 + t * 2.6;
  } else if (fighter.state === FIGHTER_STATES.IDLE) {
    angle = -0.7 + Math.sin(fighter.stateFrame * 0.04) * 0.08;
  }
  ctx.save();
  ctx.translate(dir * 16, -72);
  ctx.rotate(dir * angle);
  // Hilt.
  ctx.fillStyle = '#3a2410';
  ctx.fillRect(-3, 0, 6, 14);
  // Glowing blade.
  const grad = ctx.createLinearGradient(0, 0, 0, -64);
  grad.addColorStop(0, colour);
  grad.addColorStop(1, '#fff3c4');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-4, 0);
  ctx.lineTo(4, 0);
  ctx.lineTo(2, -58);
  ctx.lineTo(0, -66);
  ctx.lineTo(-2, -58);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawRook(ctx, fighter, main, secondary, dark, dir, frame) {
  const h = fighter.height;
  const legSwing = fighter.state === FIGHTER_STATES.WALK
    ? Math.sin(fighter.walkCycle * 0.3) * 7 : 0;
  // Heavy legs.
  ctx.fillStyle = dark;
  ctx.fillRect(-20 + legSwing, -36, 18, 36);
  ctx.fillRect(2 - legSwing, -36, 18, 36);
  ctx.fillStyle = '#1c2733';
  ctx.fillRect(-22 + legSwing, -9, 22, 9);
  ctx.fillRect(0 - legSwing, -9, 22, 9);
  // Broad torso with stone plates.
  ctx.fillStyle = main;
  ctx.beginPath();
  ctx.moveTo(-26, -96);
  ctx.lineTo(26, -96);
  ctx.lineTo(22, -36);
  ctx.lineTo(-22, -36);
  ctx.closePath();
  ctx.fill();
  // Shoulder plates — the silhouette that makes Rook read at a glance.
  ctx.fillStyle = secondary;
  ctx.beginPath();
  ctx.arc(-26, -92, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(26, -92, 14, 0, Math.PI * 2);
  ctx.fill();
  // Chest plate seam.
  ctx.fillStyle = dark;
  ctx.fillRect(-2, -96, 4, 58);
  // Massive stone fists.
  const punch = fighter.state === FIGHTER_STATES.ATTACK && fighter.currentMove
    ? Math.sin((fighter.stateFrame / (fighter.currentMove.startup + fighter.currentMove.active)) * Math.PI) * 26
    : 0;
  ctx.fillStyle = '#8fa3b8';
  ctx.beginPath();
  ctx.arc(-30, -66, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(30 + dir * punch, -66, 15, 0, Math.PI * 2);
  ctx.fill();
  // Arms.
  ctx.fillStyle = main;
  ctx.fillRect(-34, -88, 12, 26);
  ctx.fillRect(22 + dir * punch * 0.5, -88, 12, 26);
  // Square jawed head with a stone brow.
  ctx.fillStyle = '#d8c49a';
  ctx.fillRect(-12, -122, 24, 26);
  ctx.fillStyle = dark;
  ctx.fillRect(-12, -124, 24, 7);
  ctx.fillStyle = '#1a1a1a';
  ctx.fillRect(dir * 4 - 2, -112, 4, 5);
  ctx.fillRect(dir * 4 + 4, -112, 4, 5);
}

function drawBodyLying(ctx, fighter, w, h, flash) {
  const main = flash ? '#ffffff' : fighter.colour;
  const dark = flash ? '#dddddd' : fighter.dark;
  // Body stretched along the ground.
  ctx.fillStyle = main;
  ctx.fillRect(-w * 0.9, -22, w * 1.8, 22);
  ctx.fillStyle = dark;
  ctx.fillRect(-w * 0.9, -6, 26, 6);
  // Head at the far end, with dizzy stars.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(-w * 0.95, -14, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd23e';
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.5;
    ctx.beginPath();
    ctx.arc(-w * 0.95 + Math.cos(a) * 20, -30 + Math.sin(a) * 8, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawAttackArc(ctx, fighter, dir) {
  const move = fighter.currentMove;
  const frame = fighter.stateFrame;
  if (frame < move.startup || frame >= move.startup + move.active + 2) return;
  const progress = (frame - move.startup) / move.active;
  const alpha = 1 - progress * 0.55;
  const radius = move.range + 20;
  const startAngle = dir === 1 ? -1.3 : Math.PI - 1.3;
  const sweep = 1.5;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = move.colour;
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(dir * 10, -70, radius, startAngle, startAngle + (dir === 1 ? sweep : -sweep), dir === -1);
  ctx.stroke();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(dir * 10, -70, radius - 6, startAngle, startAngle + (dir === 1 ? sweep : -sweep), dir === -1);
  ctx.stroke();
  ctx.restore();
}

export function drawProjectiles(ctx, fighters) {
  for (const fighter of fighters) {
    for (const p of fighter.projectiles) {
      ctx.save();
      ctx.translate(p.x, p.y);
      const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, p.radius * 2);
      glow.addColorStop(0, '#ffffff');
      glow.addColorStop(0.4, p.colour);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, p.radius * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}

// --- HUD -------------------------------------------------------------------

export function drawHUD(ctx, game) {
  const w = CONFIG.canvasWidth;
  const f1 = game.fighter1;
  const f2 = game.fighter2;
  drawHealthBar(ctx, 40, 24, 480, 28, f1, false);
  drawHealthBar(ctx, w - 520, 24, 480, 28, f2, true);
  drawFighterName(ctx, 40, 76, f1, false);
  drawFighterName(ctx, w - 40, 76, f2, true);
  // Round pips sit under the names.
  drawPips(ctx, 40, 106, f1.roundsWon, f1.colour);
  drawPips(ctx, w - 40, 106, f2.roundsWon, f2.colour);
  // Timer in the middle.
  ctx.fillStyle = 'rgba(10, 6, 24, 0.72)';
  ctx.beginPath();
  ctx.arc(w / 2, 50, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(Math.max(0, Math.ceil(game.timer))), w / 2, 52);
  // Meter bars below the names.
  drawMeter(ctx, 40, 86, 200, 9, f1, false);
  drawMeter(ctx, w - 240, 86, 200, 9, f2, true);
  // Controls reminder, small, at the bottom.
  ctx.font = '13px "Trebuchet MS", sans-serif';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.textAlign = 'left';
  ctx.fillText('P1: A/D move · W jump · S block · F/G slash · H ember bolt', 40, 700);
  ctx.textAlign = 'right';
  ctx.fillText('P2: ←/→ move · ↑ jump · ↓ block · ,/. punch · / stone shot', w - 40, 700);
  ctx.textBaseline = 'alphabetic';
}

function drawHealthBar(ctx, x, y, w, h, fighter, mirrored) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
  ctx.fillStyle = '#3a0d0d';
  ctx.fillRect(x, y, w, h);
  const frac = Math.max(0, fighter.health / 100);
  const fillW = w * frac;
  const colour = frac > 0.5 ? CONFIG.healthFull : frac > 0.25 ? '#ffc93e' : CONFIG.healthLow;
  ctx.fillStyle = colour;
  if (mirrored) ctx.fillRect(x + w - fillW, y, fillW, h);
  else ctx.fillRect(x, y, fillW, h);
  // Damage flash: the pale ghost of recent damage.
  if (fighter.displayHealth !== undefined && fighter.displayHealth > fighter.health) {
    const ghostW = w * (fighter.displayHealth / 100);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    if (mirrored) ctx.fillRect(x + w - ghostW, y, ghostW - fillW, h);
    else ctx.fillRect(x + fillW, y, ghostW - fillW, h);
  }
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 3, y - 3, w + 6, h + 6);
}

function drawFighterName(ctx, x, y, fighter, rightAligned) {
  ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
  ctx.fillStyle = fighter.colour;
  const label = fighter.player === 1 ? 'PLAYER 1' : 'PLAYER 2';
  if (rightAligned) {
    ctx.textAlign = 'right';
    ctx.fillText(fighter.name, x, y);
    const nameWidth = ctx.measureText(fighter.name).width;
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '13px "Trebuchet MS", sans-serif';
    ctx.fillText(label, x - nameWidth - 12, y);
  } else {
    ctx.textAlign = 'left';
    ctx.fillText(fighter.name, x, y);
    const nameWidth = ctx.measureText(fighter.name).width;
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '13px "Trebuchet MS", sans-serif';
    ctx.fillText(label, x + nameWidth + 12, y);
  }
  ctx.textAlign = 'left';
}

function drawPips(ctx, x, y, wins, colour) {
  for (let i = 0; i < CONFIG.roundsToWin; i++) {
    ctx.beginPath();
    ctx.arc(x + i * 22, y, 8, 0, Math.PI * 2);
    ctx.fillStyle = i < wins ? colour : 'rgba(255,255,255,0.2)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

function drawMeter(ctx, x, y, w, h, fighter, mirrored) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x, y, w, h);
  const fillW = w * (fighter.meter / 100);
  ctx.fillStyle = fighter.meter >= CONFIG.specialCost ? fighter.secondary : 'rgba(255,255,255,0.4)';
  if (mirrored) ctx.fillRect(x + w - fillW, y, fillW, h);
  else ctx.fillRect(x, y, fillW, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);
}

// --- Banners ---------------------------------------------------------------

export function drawBanner(ctx, text, subtext, colour = '#ffd23e') {
  const w = CONFIG.canvasWidth;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(10, 4, 20, 0.55)';
  ctx.fillRect(0, 250, w, 130);
  ctx.font = 'bold 84px "Trebuchet MS", sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(0,0,0,0.75)';
  ctx.strokeText(text, w / 2, 320);
  ctx.fillStyle = colour;
  ctx.fillText(text, w / 2, 320);
  if (subtext) {
    ctx.font = 'bold 28px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(subtext, w / 2, 362);
  }
  ctx.restore();
}

export function drawTitleScreen(ctx, frame, mouse) {
  const w = CONFIG.canvasWidth;
  const h = CONFIG.canvasHeight;
  // Dark veil so the posed fighters behind stay visible but the text reads.
  ctx.fillStyle = 'rgba(12, 4, 28, 0.62)';
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';
  // Title with an ember glow.
  ctx.font = 'bold 96px "Trebuchet MS", sans-serif';
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(0,0,0,0.8)';
  ctx.strokeText('EMBER CLASH', w / 2, 150);
  const grad = ctx.createLinearGradient(0, 80, 0, 160);
  grad.addColorStop(0, '#ffd23e');
  grad.addColorStop(0.55, '#ff7a1a');
  grad.addColorStop(1, '#ff3d00');
  ctx.fillStyle = grad;
  ctx.fillText('EMBER CLASH', w / 2, 150);
  ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('A TWO-PLAYER FIGHTING GAME · BEST OF 3 ROUNDS', w / 2, 192);

  // Versus card.
  ctx.font = 'bold 30px "Trebuchet MS", sans-serif';
  ctx.fillStyle = CONFIG.kiraPrimary;
  ctx.fillText('KIRA', w / 2 - 150, 250);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('VS', w / 2, 250);
  ctx.fillStyle = CONFIG.rookPrimary;
  ctx.fillText('ROOK', w / 2 + 150, 250);
  ctx.font = '17px "Trebuchet MS", sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText('fast ember swordsman', w / 2 - 150, 278);
  ctx.fillText('slow stone brawler', w / 2 + 150, 278);

  // Controls table.
  drawControlsTable(ctx, w);

  // Start button.
  const btn = { x: w / 2 - 130, y: 560, w: 260, h: 62 };
  const hover = mouse.x >= btn.x && mouse.x <= btn.x + btn.w && mouse.y >= btn.y && mouse.y <= btn.y + btn.h;
  ctx.fillStyle = hover ? '#ff9d2e' : '#ff7a1a';
  ctx.fillRect(btn.x, btn.y, btn.w, btn.h);
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 3;
  ctx.strokeRect(btn.x, btn.y, btn.w, btn.h);
  ctx.font = 'bold 30px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#1a0b00';
  ctx.fillText('FIGHT!', w / 2, btn.y + 42);
  ctx.font = '15px "Trebuchet MS", sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillText('or press Enter · P pause · M mute', w / 2, 650);
  return btn;
}

function drawControlsTable(ctx, w) {
  const y0 = 330;
  ctx.textAlign = 'left';
  ctx.font = 'bold 18px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffd23e';
  ctx.fillText('PLAYER 1 — KIRA', 300, y0);
  ctx.fillStyle = '#9fd0ff';
  ctx.fillText('PLAYER 2 — ROOK', 700, y0);
  ctx.font = '16px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffffff';
  const p1 = ['A / D — move', 'W — jump', 'S — block (hold)', 'F — ember slash', 'G — flame arc', 'H — ember bolt (30 meter)'];
  const p2 = ['← / → — move', '↑ — jump', '↓ — block (hold)', ', — stone jab', '. — quake slam', '/ — stone shot (30 meter)'];
  p1.forEach((line, i) => ctx.fillText(line, 300, y0 + 26 + i * 24));
  p2.forEach((line, i) => ctx.fillText(line, 700, y0 + 26 + i * 24));
  ctx.textAlign = 'center';
}

export function drawPauseScreen(ctx) {
  ctx.fillStyle = 'rgba(8, 4, 20, 0.7)';
  ctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
  ctx.textAlign = 'center';
  ctx.font = 'bold 64px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('PAUSED', CONFIG.canvasWidth / 2, 350);
  ctx.font = '22px "Trebuchet MS", sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fillText('Press P to resume', CONFIG.canvasWidth / 2, 395);
}

export function drawMatchEnd(ctx, winner, mouse) {
  const w = CONFIG.canvasWidth;
  ctx.fillStyle = 'rgba(12, 4, 28, 0.66)';
  ctx.fillRect(0, 0, w, CONFIG.canvasHeight);
  ctx.textAlign = 'center';
  ctx.font = 'bold 72px "Trebuchet MS", sans-serif';
  ctx.fillStyle = winner.colour;
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(0,0,0,0.8)';
  ctx.strokeText(`${winner.name} WINS!`, w / 2, 300);
  ctx.fillText(`${winner.name} WINS!`, w / 2, 300);
  ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Match over — best of 3 rounds', w / 2, 350);
  const btn = { x: w / 2 - 130, y: 420, w: 260, h: 62 };
  const hover = mouse.x >= btn.x && mouse.x <= btn.x + btn.w && mouse.y >= btn.y && mouse.y <= btn.y + btn.h;
  ctx.fillStyle = hover ? '#ff9d2e' : '#ff7a1a';
  ctx.fillRect(btn.x, btn.y, btn.w, btn.h);
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 3;
  ctx.strokeRect(btn.x, btn.y, btn.w, btn.h);
  ctx.font = 'bold 28px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#1a0b00';
  ctx.fillText('REMATCH', w / 2, btn.y + 41);
  ctx.font = '16px "Trebuchet MS", sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillText('or press R / Enter', w / 2, 520);
  return btn;
}
