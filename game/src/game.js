// EMBER CLASH — match flow: rounds, timer, KO, winner, rematch.
// game.js owns the match state machine (title -> intro -> fight ->
// roundEnd -> matchEnd) and the hit resolution between the fighters.
// The fighters themselves own only their own state machines.
import { CONFIG } from './config.js';
import { FIGHTER_STATES, makeKira, makeRook } from './fighter.js';
import { Effects } from './effects.js';
import { SoundBank } from './audio.js';
import { drawStage } from './stage.js';
import {
  drawFighter, drawProjectiles, drawHUD, drawBanner,
  drawTitleScreen, drawPauseScreen, drawMatchEnd,
} from './render.js';
import { held, mouse, wasPressed, wasConfirmPressed, readPlayerInput, SYSTEM_KEYS } from './input.js';

export const PHASES = {
  TITLE: 'title',
  INTRO: 'intro',
  FIGHT: 'fight',
  ROUND_END: 'roundEnd',
  MATCH_END: 'matchEnd',
};

const INTRO_FRAMES = 100; // "ROUND 1" then "FIGHT!" before control unlocks.
const ROUND_END_FRAMES = 170;

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.fighter1 = makeKira(430);
    this.fighter2 = makeRook(850);
    this.effects = new Effects();
    this.sounds = new SoundBank();
    this.phase = PHASES.TITLE;
    this.phaseFrame = 0;
    this.frame = 0;
    this.round = 1;
    this.timer = CONFIG.roundTime;
    this.timerAccumulator = 0;
    this.hitstopFrames = 0;
    this.koSlowmo = 0;
    this.roundWinner = null;
    this.matchWinner = null;
    this.paused = false;
    this.frozen = false; // Screenshot scenes set this: render but never step.
    this.startButton = null;
    this.rematchButton = null;
  }

  startMatch() {
    this.fighter1.roundsWon = 0;
    this.fighter2.roundsWon = 0;
    this.round = 1;
    this.matchWinner = null;
    this.startRound();
  }

  startRound() {
    this.fighter1.reset(430);
    this.fighter2.reset(850);
    this.effects.clear();
    this.timer = CONFIG.roundTime;
    this.timerAccumulator = 0;
    this.hitstopFrames = 0;
    this.koSlowmo = 0;
    this.roundWinner = null;
    this.phase = PHASES.INTRO;
    this.phaseFrame = 0;
  }

  // --- per-frame update ----------------------------------------------------

  update() {
    this.frame += 1;
    this.phaseFrame += 1;

    if (this.frozen) return;

    // Global keys: mute anywhere, pause during a fight.
    if (wasPressed(SYSTEM_KEYS.mute)) this.sounds.toggleMute();
    if (this.phase === PHASES.FIGHT && wasPressed(SYSTEM_KEYS.pause)) {
      this.paused = !this.paused;
    }

    if (this.paused) return;

    if (this.phase === PHASES.TITLE) {
      this.updateTitle();
      return;
    }
    if (this.phase === PHASES.MATCH_END) {
      this.updateMatchEnd();
      return;
    }
    if (this.phase === PHASES.INTRO) {
      if (this.phaseFrame === 1) this.sounds.roundStart();
      if (this.phaseFrame >= INTRO_FRAMES) {
        this.phase = PHASES.FIGHT;
        this.phaseFrame = 0;
      }
      return;
    }
    if (this.phase === PHASES.ROUND_END) {
      this.effects.update();
      this.fighter1.update({ left: false, right: false, jump: false, block: false, light: false, heavy: false, special: false }, this.fighter2);
      this.fighter2.update({ left: false, right: false, jump: false, block: false, light: false, heavy: false, special: false }, this.fighter1);
      if (this.phaseFrame >= ROUND_END_FRAMES) {
        if (this.matchWinner) {
          this.phase = PHASES.MATCH_END;
          this.phaseFrame = 0;
        } else {
          this.round += 1;
          this.startRound();
        }
      }
      return;
    }

    // FIGHT phase.
    if (this.hitstopFrames > 0) {
      this.hitstopFrames -= 1;
      return;
    }
    if (this.koSlowmo > 0) {
      this.koSlowmo -= 1;
      // During KO slow-mo the world crawls at one step per three frames.
      if (this.frame % 3 !== 0) return;
    }

    this.updateTimer();
    const input1 = readPlayerInput(1);
    const input2 = readPlayerInput(2);
    // Swing whoosh on attack start.
    if ((input1.light || input1.heavy || input1.special) && this.fighter1.canAct()) this.sounds.swing();
    if ((input2.light || input2.heavy || input2.special) && this.fighter2.canAct()) this.sounds.swing();
    if (input1.jump && this.fighter1.onGround) this.sounds.jump();
    if (input2.jump && this.fighter2.onGround) this.sounds.jump();

    this.fighter1.update(input1, this.fighter2);
    this.fighter2.update(input2, this.fighter1);
    this.separateFighters();
    this.resolveHits(this.fighter1, this.fighter2);
    this.resolveHits(this.fighter2, this.fighter1);
    this.fighter1.updateProjectiles(this.fighter2, (p, target) => this.resolveProjectileHit(p, target));
    this.fighter2.updateProjectiles(this.fighter1, (p, target) => this.resolveProjectileHit(p, target));
    // Ember trails behind live projectiles.
    for (const f of [this.fighter1, this.fighter2]) {
      for (const p of f.projectiles) this.effects.trail(p.x, p.y, p.colour);
    }
    this.effects.update();
    this.updateDisplayHealth();
  }

  updateTitle() {
    this.sounds.ensure();
    if (wasConfirmPressed()) {
      this.sounds.ensure();
      this.startMatch();
      return;
    }
    if (mouse.clicked && this.startButton) {
      const b = this.startButton;
      if (mouse.clickX >= b.x && mouse.clickX <= b.x + b.w && mouse.clickY >= b.y && mouse.clickY <= b.y + b.h) {
        this.sounds.ensure();
        this.startMatch();
      }
    }
  }

  updateMatchEnd() {
    if (wasPressed(SYSTEM_KEYS.rematch) || wasConfirmPressed()) {
      this.startMatch();
      return;
    }
    if (mouse.clicked && this.rematchButton) {
      const b = this.rematchButton;
      if (mouse.clickX >= b.x && mouse.clickX <= b.x + b.w && mouse.clickY >= b.y && mouse.clickY <= b.y + b.h) {
        this.startMatch();
      }
    }
  }

  updateTimer() {
    this.timerAccumulator += 1;
    if (this.timerAccumulator >= 60) {
      this.timerAccumulator = 0;
      this.timer -= 1;
      if (this.timer <= 0) {
        this.timer = 0;
        this.endRoundByTimeout();
      }
    }
  }

  updateDisplayHealth() {
    // The pale ghost on the health bar chases the real value down.
    for (const f of [this.fighter1, this.fighter2]) {
      if (f.displayHealth === undefined) f.displayHealth = f.health;
      if (f.displayHealth > f.health) f.displayHealth = Math.max(f.health, f.displayHealth - 0.6);
      else f.displayHealth = f.health;
    }
  }

  // --- hit resolution ------------------------------------------------------

  separateFighters() {
    const a = this.fighter1;
    const b = this.fighter2;
    const minGap = (a.width + b.width) / 2 - 6;
    const overlap = minGap - Math.abs(a.x - b.x);
    if (overlap > 0 && a.y > CONFIG.groundY - a.height && b.y > CONFIG.groundY - b.height) {
      const push = overlap / 2;
      const dir = a.x < b.x ? -1 : 1;
      a.x += dir * push;
      b.x -= dir * push;
    }
  }

  resolveHits(attacker, defender) {
    const box = attacker.attackBox();
    if (!box || attacker.moveHasHit) return;
    const body = defender.bodyBox();
    if (box.x < body.x + body.w && box.x + box.w > body.x &&
        box.y < body.y + body.h && box.y + box.h > body.y) {
      attacker.moveHasHit = true;
      this.applyHit(attacker, defender, attacker.currentMove, box);
    }
  }

  resolveProjectileHit(projectile, defender) {
    const attacker = projectile.owner;
    const blocked = defender.blocking && defender.state !== FIGHTER_STATES.HIT;
    const move = {
      damage: projectile.damage, hitstun: projectile.hitstun,
      blockstun: projectile.blockstun, knockback: projectile.knockback,
      meterGain: 8, colour: projectile.colour,
    };
    const damage = defender.takeHit(move, attacker, blocked);
    const hx = projectile.x;
    const hy = projectile.y;
    if (blocked) {
      this.effects.blockSpark(hx, hy);
      this.sounds.block();
    } else {
      this.effects.hitSpark(hx, hy, projectile.colour, 18, 7);
      this.effects.damageNumber(hx, hy - 20, damage, projectile.colour);
      this.effects.addShake(5);
      this.hitstopFrames = Math.max(this.hitstopFrames, CONFIG.hitstopSpecial);
      this.sounds.heavyHit();
      this.checkKO(defender, attacker);
    }
  }

  applyHit(attacker, defender, move, box) {
    const blocked = defender.blocking && defender.state !== FIGHTER_STATES.HIT;
    const hitX = defender.facing === 1 ? box.x : box.x + box.w;
    const hitY = box.y + box.h / 2;
    const damage = defender.takeHit(move, attacker, blocked);
    if (blocked) {
      this.effects.blockSpark(hitX, hitY);
      this.sounds.block();
      return;
    }
    this.effects.hitSpark(hitX, hitY, move.colour, move.damage >= 12 ? 22 : 14, move.damage >= 12 ? 7 : 5);
    this.effects.damageNumber(hitX, hitY - 24, damage, move.colour);
    this.effects.addShake(move.damage >= 12 ? CONFIG.shakeOnHeavy : 3);
    this.hitstopFrames = Math.max(this.hitstopFrames, move.hitstop);
    if (move.damage >= 12) this.sounds.heavyHit();
    else this.sounds.lightHit();
    this.checkKO(defender, attacker);
  }

  checkKO(loser, winner) {
    if (loser.health > 0 || loser.state !== FIGHTER_STATES.KO) return;
    this.roundWinner = winner;
    winner.roundsWon += 1;
    this.koSlowmo = CONFIG.koSlowmoFrames;
    this.effects.addShake(CONFIG.shakeOnKO);
    this.effects.dust(loser.x, CONFIG.groundY, 14);
    this.sounds.ko();
    if (winner.roundsWon >= CONFIG.roundsToWin) {
      this.matchWinner = winner;
    }
    this.phase = PHASES.ROUND_END;
    this.phaseFrame = 0;
  }

  endRoundByTimeout() {
    const f1 = this.fighter1;
    const f2 = this.fighter2;
    let winner = null;
    if (f1.health > f2.health) winner = f1;
    else if (f2.health > f1.health) winner = f2;
    if (!winner) {
      // A drawn round: replay it, nobody takes the point.
      this.roundWinner = null;
      this.phase = PHASES.ROUND_END;
      this.phaseFrame = 0;
      return;
    }
    const loser = winner === f1 ? f2 : f1;
    loser.health = Math.max(0, loser.health);
    this.roundWinner = winner;
    winner.roundsWon += 1;
    if (winner.roundsWon >= CONFIG.roundsToWin) this.matchWinner = winner;
    this.phase = PHASES.ROUND_END;
    this.phaseFrame = 0;
  }

  // --- rendering -----------------------------------------------------------

  draw() {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(this.effects.shakeX, this.effects.shakeY);
    drawStage(ctx, this.frame);
    // Shadows under the fighters.
    for (const f of [this.fighter1, this.fighter2]) {
      drawShadow(ctx, f);
    }
    drawFighter(ctx, this.fighter1, this.frame);
    drawFighter(ctx, this.fighter2, this.frame);
    drawProjectiles(ctx, [this.fighter1, this.fighter2]);
    this.effects.draw(ctx);
    ctx.restore();

    if (this.phase === PHASES.TITLE) {
      this.startButton = drawTitleScreen(ctx, this.frame, mouse);
      return;
    }
    drawHUD(ctx, this);
    if (this.phase === PHASES.INTRO) {
      if (this.phaseFrame < 60) {
        drawBanner(ctx, `ROUND ${this.round}`, this.roundWinner === null && this.round > 1 ? 'draw — replaying the round' : null, '#ffffff');
      } else {
        drawBanner(ctx, 'FIGHT!', null, '#ff5340');
      }
    }
    if (this.phase === PHASES.FIGHT && this.paused) {
      drawPauseScreen(ctx);
    }
    if (this.phase === PHASES.ROUND_END) {
      if (this.roundWinner) {
        drawBanner(ctx, 'K.O.', `${this.roundWinner.name} WINS THE ROUND`, this.roundWinner.colour);
      } else {
        drawBanner(ctx, 'DRAW', 'nobody takes the round', '#ffffff');
      }
    }
    if (this.phase === PHASES.MATCH_END) {
      this.rematchButton = drawMatchEnd(ctx, this.matchWinner, mouse);
    }
    if (this.phase === PHASES.FIGHT && this.sounds.muted && !this.frozen) {
      ctx.font = '14px "Trebuchet MS", sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.textAlign = 'right';
      ctx.fillText('muted (M)', CONFIG.canvasWidth - 40, 120);
      ctx.textAlign = 'left';
    }
  }
}

function drawShadow(ctx, fighter) {
  const groundGap = CONFIG.groundY - fighter.y;
  const scale = Math.max(0.3, 1 - groundGap / 500);
  ctx.fillStyle = `rgba(0, 0, 0, ${0.35 * scale})`;
  ctx.beginPath();
  ctx.ellipse(fighter.x, CONFIG.groundY + 6, 42 * scale, 7 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
}
