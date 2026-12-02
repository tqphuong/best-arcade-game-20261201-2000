// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, steered by a simple autopilot
// (chase the nearest petal, keep clear of thorns, dash through one when cornered), so
// the frame is what a short game really looks like and the same seed always gives the
// same frame. The end scene's pilot is careless, so it is caught out once the thorns
// speed up, as a hurried player is.

import { FIELD, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 34;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;
/** How far ahead, in seconds, the autopilot checks each way it could move. */
const HORIZON_PLAY = 0.8;
const HORIZON_END = 0.22;

/** Seconds until moving in `direction` runs the ship into a thorn; Infinity if never. */
function timeToHit(state, dx, dy, horizon) {
  const player = state.player;
  const len = Math.hypot(dx, dy) || 1;
  const vx = (dx / len) * 430;
  const vy = (dy / len) * 430;
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    const x = Math.min(FIELD.width - 16, Math.max(16, player.x + vx * t));
    const y = Math.min(FIELD.height - 16, Math.max(16, player.y + vy * t));
    for (const comet of state.comets) {
      const cx = comet.x + comet.vx * t;
      const cy = comet.y + comet.vy * t;
      const dist = Math.hypot(cx - x, cy - y);
      if (dist < comet.radius + 16 + 6) return t;
    }
  }
  return Infinity;
}

/**
 * Steer toward the nearest petal, unless a thorn is close — then take the direction
 * that stays clear longest. Returns {x, y, dash}.
 */
function autopilot(state, horizon, bold) {
  const player = state.player;
  let petal = null;
  for (const p of state.petals) {
    if (!petal || Math.hypot(p.x - player.x, p.y - player.y) < Math.hypot(petal.x - player.x, petal.y - player.y)) petal = p;
  }
  let dx = 0;
  let dy = 0;
  if (petal) {
    const len = Math.hypot(petal.x - player.x, petal.y - player.y) || 1;
    dx = (petal.x - player.x) / len;
    dy = (petal.y - player.y) / len;
  }
  // The nearest thorn decides whether the petal chase is safe.
  let nearest = null;
  let nearestDist = Infinity;
  for (const comet of state.comets) {
    const dist = Math.hypot(comet.x - player.x, comet.y - player.y);
    if (dist < nearestDist) {
      nearestDist = dist;
      nearest = comet;
    }
  }
  let dash = false;
  if (nearest && nearestDist < 130) {
    // Flee: blend the away-direction with the petal chase, then pick the safest of
    // the eight compass directions by looking ahead.
    const awayX = (player.x - nearest.x) / nearestDist;
    const awayY = (player.y - nearest.y) / nearestDist;
    const dirs = [
      [1, 0], [-1, 0], [0, 1], [0, -1],
      [0.707, 0.707], [0.707, -0.707], [-0.707, 0.707], [-0.707, -0.707],
    ];
    let best = null;
    let bestTime = -1;
    for (const [x, y] of dirs) {
      // Prefer directions that also move away from the thorn.
      const awayScore = x * awayX + y * awayY;
      const t = timeToHit(state, x, y, horizon);
      const score = t + awayScore * 0.4;
      if (score > bestTime) {
        bestTime = score;
        best = [x, y];
      }
    }
    if (best) {
      dx = best[0];
      dy = best[1];
    }
    if (bold && nearestDist < 62 && player.dashCooldown <= 0) dash = true;
  }
  return { mouse: false, x: dx, y: dy, dash };
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and
 * return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.stepAmbient(STEP);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const horizon = name === 'end' ? HORIZON_END : HORIZON_PLAY;
  const bold = name === 'play';
  for (let i = 0; i < limit / STEP; i += 1) {
    const steering = autopilot(world.state, horizon, bold);
    const events = world.step(STEP, steering, steering.dash);
    if (events & EVENT_OVER) break;
  }
  const over = world.state.lives === 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
