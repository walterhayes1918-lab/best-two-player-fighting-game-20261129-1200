// EMBER CLASH — deterministic screenshot scenes.
// Each scene puts the game in one fixed, readable state and freezes the
// simulation, so a screenshot taken from ?shot=<name> is the same every
// run. The scenes are real states of the live game, not mock renders.
import { CONFIG } from './config.js';
import { PHASES } from './game.js';
import { FIGHTER_STATES } from './fighter.js';

export const SHOT_NAMES = ['midfight', 'special', 'knockout', 'title'];

// Freeze a live Game into a chosen scene. Called once at load when the
// page carries ?shot=<name>. The game then renders the frozen frame.
export function applyShot(game, name) {
  const f1 = game.fighter1;
  const f2 = game.fighter2;
  game.sounds.muted = true;
  game.frozen = true;

  if (name === 'title') {
    game.phase = PHASES.TITLE;
    game.phaseFrame = 0;
    f1.x = 470;
    f2.x = 810;
    f1.state = FIGHTER_STATES.IDLE;
    f2.state = FIGHTER_STATES.IDLE;
    return;
  }

  // Every fight scene starts from a fresh round.
  game.startMatch();
  game.round = 1;
  game.timer = 47;

  if (name === 'midfight') {
    game.phase = PHASES.FIGHT;
    game.phaseFrame = 0;
    f1.x = 560;
    f2.x = 700;
    f1.health = 82;
    f2.health = 64;
    f1.displayHealth = 82;
    f2.displayHealth = 64;
    f1.meter = 45;
    f2.meter = 20;
    f1.facing = 1;
    f2.facing = -1;
    // Kira is mid-swing: heavy slash at its first active frame.
    f1.currentMove = f1.moves.heavy;
    f1.state = FIGHTER_STATES.ATTACK;
    f1.stateFrame = f1.moves.heavy.startup;
    f2.state = FIGHTER_STATES.IDLE;
    f2.stateFrame = 12;
    // Sparks where the blade is about to land.
    game.effects.hitSpark(690, 470, '#ff5e1a', 12, 5);
    game.effects.dust(560, CONFIG.groundY, 5);
    return;
  }

  if (name === 'special') {
    game.phase = PHASES.FIGHT;
    game.phaseFrame = 0;
    f1.x = 380;
    f2.x = 880;
    f1.health = 91;
    f2.health = 58;
    f1.displayHealth = 91;
    f2.displayHealth = 58;
    f1.meter = 12;
    f2.meter = 55;
    f1.facing = 1;
    f2.facing = -1;
    // Kira has just thrown the ember bolt; it is mid-flight.
    f1.currentMove = f1.moves.special;
    f1.state = FIGHTER_STATES.ATTACK;
    f1.stateFrame = f1.moves.special.startup + 1;
    f1.meter = 12;
    f1.projectiles.push({
      x: 640, y: 470, vx: 9, damage: 10, hitstun: 18, blockstun: 11,
      knockback: 5, colour: '#ff9d00', radius: 14, alive: true, owner: f1,
    });
    // A stone shot already flying back the other way.
    f2.currentMove = f2.moves.special;
    f2.state = FIGHTER_STATES.ATTACK;
    f2.stateFrame = f2.moves.special.startup + 1;
    f2.projectiles.push({
      x: 720, y: 480, vx: -7, damage: 11, hitstun: 19, blockstun: 12,
      knockback: 6, colour: '#b8d4ff', radius: 14, alive: true, owner: f2,
    });
    // Hit spark where the ember bolt grazed Rook's guard.
    game.effects.hitSpark(838, 468, '#ff9d00', 14, 6);
    game.effects.damageNumber(838, 430, 10, '#ff9d00');
    game.effects.trail(600, 470, '#ff9d00');
    game.effects.trail(580, 470, '#ff9d00');
    return;
  }

  if (name === 'knockout') {
    game.phase = PHASES.ROUND_END;
    game.phaseFrame = 30;
    f1.x = 600;
    f2.x = 760;
    f1.health = 34;
    f2.health = 0;
    f1.displayHealth = 34;
    f2.displayHealth = 0;
    f1.meter = 60;
    f2.meter = 10;
    f1.roundsWon = 1;
    f2.roundsWon = 0;
    f1.facing = 1;
    f2.facing = -1;
    f1.state = FIGHTER_STATES.IDLE;
    f1.stateFrame = 20;
    // Rook is down, knocked out.
    f2.state = FIGHTER_STATES.KO;
    f2.stateFrame = 12;
    f2.y = CONFIG.groundY;
    game.roundWinner = f1;
    // A smaller burst at the fallen fighter: the KO banner carries the scene.
    game.effects.hitSpark(760, 500, '#ff5e1a', 10, 4);
    game.effects.dust(760, CONFIG.groundY, 12);
    game.effects.addShake(0);
    return;
  }

  // Unknown ?shot value: fall back to the title screen.
  game.phase = PHASES.TITLE;
  game.phaseFrame = 0;
}
