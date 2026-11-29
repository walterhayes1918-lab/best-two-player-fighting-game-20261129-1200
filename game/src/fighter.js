// EMBER CLASH — the Fighter class.
// One fighter is a small state machine: idle / walk / jump / attack /
// block / hit / ko. Attacks run through startup -> active -> recovery,
// and the active window is when the hitbox exists. The fighter knows
// nothing about the match; game.js owns rounds, timer and KO.
import { CONFIG, MOVES } from './config.js';

export const FIGHTER_STATES = {
  IDLE: 'idle',
  WALK: 'walk',
  JUMP: 'jump',
  ATTACK: 'attack',
  BLOCK: 'block',
  HIT: 'hit',
  KO: 'ko',
};

export class Fighter {
  constructor(def) {
    this.name = def.name;
    this.player = def.player; // 1 or 2
    this.colour = def.colour;
    this.secondary = def.secondary;
    this.dark = def.dark;
    this.walkSpeed = def.walkSpeed;
    this.jumpVelocity = def.jumpVelocity;
    this.moves = def.moves; // { light, heavy, special }
    this.x = def.x;
    this.y = CONFIG.groundY;
    this.vx = 0;
    this.vy = 0;
    this.width = CONFIG.fighterWidth;
    this.height = CONFIG.fighterHeight;
    this.facing = def.player === 1 ? 1 : -1; // 1 = right, -1 = left
    this.health = 100;
    this.meter = 0;
    this.roundsWon = 0;
    this.state = FIGHTER_STATES.IDLE;
    this.stateFrame = 0;
    this.currentMove = null;
    this.moveHasHit = false;
    this.hitstunFrames = 0;
    this.onGround = true;
    this.blocking = false;
    this.walkCycle = 0;
    this.flashFrames = 0; // white flash while being hit
    this.projectiles = [];
  }

  reset(x) {
    this.x = x;
    this.y = CONFIG.groundY;
    this.vx = 0;
    this.vy = 0;
    this.health = 100;
    this.meter = 0;
    this.state = FIGHTER_STATES.IDLE;
    this.stateFrame = 0;
    this.currentMove = null;
    this.moveHasHit = false;
    this.hitstunFrames = 0;
    this.onGround = true;
    this.blocking = false;
    this.flashFrames = 0;
    this.projectiles = [];
    this.facing = this.player === 1 ? 1 : -1;
  }

  // The fighter's body box, used for projectile hits and push-out.
  bodyBox() {
    return {
      x: this.x - this.width / 2,
      y: this.y - this.height,
      w: this.width,
      h: this.height,
    };
  }

  // The attack hitbox, only while the current move is in its active frames.
  attackBox() {
    if (this.state !== FIGHTER_STATES.ATTACK || !this.currentMove) return null;
    const move = this.currentMove;
    const frame = this.stateFrame;
    if (frame < move.startup || frame >= move.startup + move.active) return null;
    const reach = move.range;
    const x = this.facing === 1 ? this.x + this.width / 2 : this.x - this.width / 2 - reach;
    return { x, y: this.y - this.height + 18, w: reach, h: 62 };
  }

  canAct() {
    return (
      this.state === FIGHTER_STATES.IDLE ||
      this.state === FIGHTER_STATES.WALK ||
      this.state === FIGHTER_STATES.JUMP
    );
  }

  startMove(kind) {
    const move = this.moves[kind];
    if (!move) return false;
    if (kind === 'special') {
      if (this.meter < move.cost) return false;
      this.meter -= move.cost;
    }
    this.currentMove = move;
    this.moveHasHit = false;
    this.state = FIGHTER_STATES.ATTACK;
    this.stateFrame = 0;
    this.blocking = false;
    return true;
  }

  // One simulation step. `input` is this fighter's intent for the frame.
  update(input, opponent) {
    if (this.flashFrames > 0) this.flashFrames -= 1;
    this.stateFrame += 1;

    // Always face the opponent while standing.
    if (this.state !== FIGHTER_STATES.KO) {
      this.facing = opponent.x >= this.x ? 1 : -1;
    }

    if (this.state === FIGHTER_STATES.KO) {
      this.applyPhysics();
      return;
    }

    if (this.state === FIGHTER_STATES.HIT) {
      if (this.stateFrame >= this.hitstunFrames) {
        this.state = FIGHTER_STATES.IDLE;
        this.stateFrame = 0;
      }
      this.applyPhysics();
      return;
    }

    // Blockstun: a blocked hit freezes the defender for its blockstun.
    if (this.state === FIGHTER_STATES.BLOCK && this.hitstunFrames > 0) {
      if (this.stateFrame >= this.hitstunFrames) {
        this.state = FIGHTER_STATES.IDLE;
        this.stateFrame = 0;
        this.hitstunFrames = 0;
      }
      this.applyPhysics();
      return;
    }

    if (this.state === FIGHTER_STATES.ATTACK) {
      const move = this.currentMove;
      const total = move.startup + move.active + move.recovery;
      if (kindIsSpecial(move) && this.stateFrame === move.startup && !this.specialSpawned) {
        this.specialSpawned = true;
        this.spawnProjectile();
      }
      if (this.stateFrame >= total) {
        this.state = FIGHTER_STATES.IDLE;
        this.stateFrame = 0;
        this.currentMove = null;
        this.specialSpawned = false;
      }
      this.applyPhysics();
      return;
    }

    // Blocking: hold down-back style — here block is its own key.
    this.blocking = Boolean(input.block) && this.onGround;
    if (this.blocking) {
      this.state = FIGHTER_STATES.BLOCK;
      this.vx = 0;
      this.applyPhysics();
      return;
    }

    // Attacks from any grounded, actionable state.
    if (input.light && this.canAct()) { this.startMove('light'); this.applyPhysics(); return; }
    if (input.heavy && this.canAct()) { this.startMove('heavy'); this.applyPhysics(); return; }
    if (input.special && this.canAct()) { this.startMove('special'); this.applyPhysics(); return; }

    // Movement.
    let moveDir = 0;
    if (input.left) moveDir -= 1;
    if (input.right) moveDir += 1;
    this.vx = moveDir * this.walkSpeed;
    if (moveDir !== 0 && this.onGround) {
      this.state = FIGHTER_STATES.WALK;
      this.walkCycle += 1;
    } else if (this.onGround) {
      this.state = FIGHTER_STATES.IDLE;
    }

    if (input.jump && this.onGround) {
      this.vy = this.jumpVelocity;
      this.onGround = false;
      this.state = FIGHTER_STATES.JUMP;
    }

    this.applyPhysics();
  }

  applyPhysics() {
    this.x += this.vx;
    this.y += this.vy;
    if (!this.onGround) {
      this.vy += CONFIG.gravity;
      if (this.y >= CONFIG.groundY) {
        this.y = CONFIG.groundY;
        this.vy = 0;
        this.onGround = true;
        if (this.state === FIGHTER_STATES.JUMP) {
          this.state = FIGHTER_STATES.IDLE;
          this.stateFrame = 0;
        }
      }
    }
    const half = this.width / 2 + 8;
    this.x = Math.max(half, Math.min(CONFIG.canvasWidth - half, this.x));
  }

  // Called by game.js when this fighter's attack connects.
  takeHit(move, attacker, blocked) {
    if (this.state === FIGHTER_STATES.KO) return 0;
    let damage = move.damage;
    if (blocked) {
      damage = Math.max(1, Math.floor(move.damage / 5));
      this.state = FIGHTER_STATES.BLOCK;
      this.stateFrame = 0;
      this.hitstunFrames = move.blockstun;
      this.vx = move.knockback * (attacker.facing || 1) * 0.5;
    } else {
      this.health = Math.max(0, this.health - damage);
      this.state = FIGHTER_STATES.HIT;
      this.stateFrame = 0;
      this.hitstunFrames = move.hitstun;
      this.flashFrames = 6;
      this.vx = move.knockback * (attacker.facing || 1);
      this.blocking = false;
      if (this.health <= 0) this.knockOut();
    }
    this.meter = Math.min(100, this.meter + CONFIG.meterPerTakenHit);
    attacker.meter = Math.min(100, attacker.meter + move.meterGain);
    return damage;
  }

  knockOut() {
    this.state = FIGHTER_STATES.KO;
    this.stateFrame = 0;
    this.vx = 6 * (this.facing === 1 ? -1 : 1);
    this.vy = -6;
    this.onGround = false;
  }

  spawnProjectile() {
    const move = this.currentMove;
    this.projectiles.push({
      x: this.x + this.facing * (this.width / 2 + 14),
      y: this.y - this.height * 0.62,
      vx: move.projectileSpeed * this.facing,
      damage: move.damage,
      hitstun: move.hitstun,
      blockstun: move.blockstun,
      knockback: move.knockback,
      colour: move.colour,
      radius: 14,
      alive: true,
      owner: this,
    });
  }

  updateProjectiles(opponent, onHit) {
    for (const p of this.projectiles) {
      if (!p.alive) continue;
      p.x += p.vx;
      if (p.x < -30 || p.x > CONFIG.canvasWidth + 30) { p.alive = false; continue; }
      const box = opponent.bodyBox();
      if (p.x > box.x && p.x < box.x + box.w && p.y > box.y && p.y < box.y + box.h) {
        p.alive = false;
        onHit(p, opponent);
      }
    }
    this.projectiles = this.projectiles.filter((p) => p.alive);
  }
}

function kindIsSpecial(move) {
  return move.projectileSpeed !== undefined;
}

// Fighter definitions: two original characters, distinct in silhouette,
// speed, reach and damage — the match-up the player has to learn.
export function makeKira(x) {
  return new Fighter({
    name: 'KIRA', player: 1, x,
    colour: CONFIG.kiraPrimary, secondary: CONFIG.kiraSecondary, dark: CONFIG.kiraDark,
    walkSpeed: CONFIG.walkSpeedKira, jumpVelocity: CONFIG.jumpVelocityKira,
    moves: { light: MOVES.kiraLight, heavy: MOVES.kiraHeavy, special: MOVES.kiraSpecial },
  });
}

export function makeRook(x) {
  return new Fighter({
    name: 'ROOK', player: 2, x,
    colour: CONFIG.rookPrimary, secondary: CONFIG.rookSecondary, dark: CONFIG.rookDark,
    walkSpeed: CONFIG.walkSpeedRook, jumpVelocity: CONFIG.jumpVelocityRook,
    moves: { light: MOVES.rookLight, heavy: MOVES.rookHeavy, special: MOVES.rookSpecial },
  });
}
