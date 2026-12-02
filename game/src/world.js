// The world: one ship, drifting petals, thorn comets, and the wave that ties them
// together. Everything is circles and fixed steps, so a seed replays the same game.

import {
  BLOOM,
  COMBO,
  COMET,
  FIELD,
  LIVES,
  PARTICLE_MAX,
  PETAL,
  PLAYER,
  POPUP_MAX,
  WAVE,
} from './config.js';

export const EVENT_NONE = 0;
export const EVENT_PICKUP = 1;
export const EVENT_BLOOM = 2;
export const EVENT_SHATTER = 4;
export const EVENT_NEAR_MISS = 8;
export const EVENT_HIT = 16;
export const EVENT_OVER = 32;
export const EVENT_WAVE = 64;
export const EVENT_DASH = 128;

const KIND_PETAL = 'petal';
const KIND_BLOOM = 'bloom';
const KIND_THORN = 'thorn';
const KIND_SPLINTER = 'splinter';
const KIND_STALKER = 'stalker';
const KIND_MINI = 'mini';

const PETAL_COLOURS = ['#ffd166', '#ff8fb3', '#8be9ff'];

/** The petals a wave asks for before it clears. */
export function waveQuota(wave) {
  return WAVE.quotaBase + WAVE.quotaPerWave * (wave - 1);
}

export function createWorld(random) {
  const state = {
    score: 0,
    lives: LIVES,
    wave: 1,
    combo: 0,
    comboTimer: 0,
    petalsThisWave: 0,
    petalsTotal: 0,
    blooms: 0,
    shattered: 0,
    nearMisses: 0,
    time: 0,
    shake: 0,
    flash: 0,
    banner: null,
    bannerTimer: 0,
    player: { x: FIELD.width / 2, y: FIELD.height / 2, vx: 0, vy: 0, angle: -Math.PI / 2, dashTimer: 0, dashCooldown: 0, invuln: 0 },
    petals: [],
    comets: [],
    particles: [],
    popups: [],
    stars: [],
  };

  let petalTimer = 0.4;
  let cometTimer = 1.2;
  let petalsSinceBloom = 0;

  function makeStars() {
    state.stars = [];
    for (let layer = 0; layer < 3; layer += 1) {
      const count = 34 - layer * 8;
      for (let i = 0; i < count; i += 1) {
        state.stars.push({
          x: random.range(0, FIELD.width),
          y: random.range(0, FIELD.height),
          layer,
          size: random.range(0.8, 2.2 - layer * 0.4),
          phase: random.range(0, Math.PI * 2),
        });
      }
    }
  }

  function burst(x, y, colour, count, speed) {
    for (let i = 0; i < count; i += 1) {
      if (state.particles.length >= PARTICLE_MAX) return;
      const angle = random.range(0, Math.PI * 2);
      const v = random.range(speed * 0.3, speed);
      state.particles.push({
        x, y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v,
        life: random.range(0.35, 0.8),
        maxLife: 0.8,
        size: random.range(2, 5),
        colour,
      });
    }
  }

  function popup(x, y, text, colour, size = 18) {
    if (state.popups.length >= POPUP_MAX) state.popups.shift();
    state.popups.push({ x, y, text, colour, size, life: 1.1 });
  }

  function spawnPetal(kind) {
    const isBloom = kind === KIND_BLOOM;
    state.petals.push({
      kind,
      x: random.range(60, FIELD.width - 60),
      y: random.range(80, FIELD.height - 60),
      vx: random.range(-PETAL.drift, PETAL.drift),
      vy: random.range(-14, 14),
      radius: isBloom ? BLOOM.radius : PETAL.radius,
      colour: isBloom ? '#ffe066' : PETAL_COLOURS[random.int(0, PETAL_COLOURS.length - 1)],
      phase: random.range(0, Math.PI * 2),
      life: PETAL.lifetime,
    });
  }

  function spawnComet() {
    const wave = state.wave;
    const edge = random.int(0, 3);
    let x;
    let y;
    if (edge === 0) { x = random.range(0, FIELD.width); y = -40; }
    else if (edge === 1) { x = FIELD.width + 40; y = random.range(0, FIELD.height); }
    else if (edge === 2) { x = random.range(0, FIELD.width); y = FIELD.height + 40; }
    else { x = -40; y = random.range(0, FIELD.height); }
    // Aim roughly at the ship, with a spread that grows with the wave.
    const tx = state.player.x + random.range(-220, 220);
    const ty = state.player.y + random.range(-220, 220);
    const dx = tx - x;
    const dy = ty - y;
    const dist = Math.hypot(dx, dy) || 1;
    const speed = COMET.baseSpeed + COMET.speedPerWave * (wave - 1) + random.range(0, COMET.speedJitter);
    let kind = KIND_THORN;
    if (wave >= 4 && random.chance(0.22)) kind = KIND_STALKER;
    else if (wave >= 3 && random.chance(0.25)) kind = KIND_SPLINTER;
    const radius = kind === KIND_STALKER
      ? random.range(16, 22)
      : random.range(COMET.minRadius, COMET.maxRadius);
    state.comets.push({
      kind,
      x, y,
      vx: (dx / dist) * speed,
      vy: (dy / dist) * speed,
      radius,
      spin: random.range(-1.6, 1.6),
      angle: random.range(0, Math.PI * 2),
      prevDist: Infinity,
      nearMissed: false,
    });
  }

  function shatterComet(index, events) {
    const comet = state.comets[index];
    state.comets.splice(index, 1);
    state.shattered += 1;
    const points = COMET.shatterPoints * Math.max(1, state.combo);
    state.score += points;
    popup(comet.x, comet.y, `SHATTER +${points}`, '#c77dff', 17);
    burst(comet.x, comet.y, '#b388ff', 16, 260);
    burst(comet.x, comet.y, '#e9d5ff', 8, 160);
    if (comet.kind === KIND_SPLINTER) {
      // A splinter bursts into two fast minis: the reward for dashing has teeth.
      for (let i = 0; i < 2; i += 1) {
        const angle = random.range(0, Math.PI * 2);
        state.comets.push({
          kind: KIND_MINI,
          x: comet.x,
          y: comet.y,
          vx: Math.cos(angle) * 300,
          vy: Math.sin(angle) * 300,
          radius: 10,
          spin: random.range(-3, 3),
          angle: random.range(0, Math.PI * 2),
          prevDist: Infinity,
          nearMissed: false,
        });
      }
    }
    return events | EVENT_SHATTER;
  }

  function hitPlayer(events) {
    const player = state.player;
    state.lives -= 1;
    state.combo = 0;
    state.comboTimer = 0;
    state.shake = 16;
    state.flash = 0.4;
    player.invuln = PLAYER.invulnerable;
    player.vx = 0;
    player.vy = 0;
    burst(player.x, player.y, '#ff5d73', 26, 320);
    burst(player.x, player.y, '#7df9d8', 12, 200);
    events |= EVENT_HIT;
    if (state.lives <= 0) events |= EVENT_OVER;
    return events;
  }

  function clearWave(events) {
    const bonus = WAVE.clearBonusPerWave * state.wave;
    state.score += bonus;
    state.wave += 1;
    state.petalsThisWave = 0;
    state.banner = { text: `WAVE ${state.wave}`, sub: `Wave bonus +${bonus}` };
    state.bannerTimer = 2.2;
    // Clearing a wave shatters every thorn on screen for a small bounty each.
    for (let i = state.comets.length - 1; i >= 0; i -= 1) {
      const comet = state.comets[i];
      burst(comet.x, comet.y, '#b388ff', 8, 200);
      state.comets.splice(i, 1);
      state.score += 5;
    }
    return events | EVENT_WAVE;
  }

  function reset() {
    state.score = 0;
    state.lives = LIVES;
    state.wave = 1;
    state.combo = 0;
    state.comboTimer = 0;
    state.petalsThisWave = 0;
    state.petalsTotal = 0;
    state.blooms = 0;
    state.shattered = 0;
    state.nearMisses = 0;
    state.time = 0;
    state.shake = 0;
    state.flash = 0;
    state.banner = null;
    state.bannerTimer = 0;
    state.player.x = FIELD.width / 2;
    state.player.y = FIELD.height / 2;
    state.player.vx = 0;
    state.player.vy = 0;
    state.player.angle = -Math.PI / 2;
    state.player.dashTimer = 0;
    state.player.dashCooldown = 0;
    state.player.invuln = 0;
    state.petals = [];
    state.comets = [];
    state.particles = [];
    state.popups = [];
    petalTimer = 0.4;
    cometTimer = 1.2;
    petalsSinceBloom = 0;
    makeStars();
    for (let i = 0; i < 5; i += 1) spawnPetal(KIND_PETAL);
  }

  /** The title screen's drift: petals float, a few comets cross, nothing can hurt. */
  function stepAmbient(dt) {
    state.time += dt;
    petalTimer -= dt;
    if (petalTimer <= 0 && state.petals.length < 9) {
      petalTimer = 1.4;
      spawnPetal(KIND_PETAL);
    }
    cometTimer -= dt;
    if (cometTimer <= 0 && state.comets.length < 3) {
      cometTimer = 3.2;
      spawnComet();
    }
    updatePetals(dt);
    updateComets(dt, true);
    updateParticles(dt);
  }

  function updatePetals(dt) {
    for (let i = state.petals.length - 1; i >= 0; i -= 1) {
      const petal = state.petals[i];
      petal.life -= dt;
      petal.phase += dt * 2;
      petal.x += petal.vx * dt + Math.sin(petal.phase) * 12 * dt;
      petal.y += petal.vy * dt + Math.cos(petal.phase * 0.7) * 10 * dt;
      if (petal.life <= 0 || petal.x < -40 || petal.x > FIELD.width + 40 || petal.y < -40 || petal.y > FIELD.height + 40) {
        state.petals.splice(i, 1);
      }
    }
  }

  function updateComets(dt, ambient) {
    for (let i = state.comets.length - 1; i >= 0; i -= 1) {
      const comet = state.comets[i];
      if (comet.kind === KIND_STALKER && !ambient) {
        // A stalker bends its course a little toward the ship each step.
        const dx = state.player.x - comet.x;
        const dy = state.player.y - comet.y;
        const dist = Math.hypot(dx, dy) || 1;
        const turn = 55 * dt;
        comet.vx += (dx / dist) * turn;
        comet.vy += (dy / dist) * turn;
        const speed = Math.hypot(comet.vx, comet.vy) || 1;
        const cap = COMET.baseSpeed + COMET.speedPerWave * (state.wave - 1) + 40;
        if (speed > cap) {
          comet.vx = (comet.vx / speed) * cap;
          comet.vy = (comet.vy / speed) * cap;
        }
      }
      comet.x += comet.vx * dt;
      comet.y += comet.vy * dt;
      comet.angle += comet.spin * dt;
      if (comet.x < -120 || comet.x > FIELD.width + 120 || comet.y < -120 || comet.y > FIELD.height + 120) {
        state.comets.splice(i, 1);
      }
    }
  }

  function updateParticles(dt) {
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const p = state.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 1 - 2.4 * dt;
      p.vy *= 1 - 2.4 * dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.popups.length - 1; i >= 0; i -= 1) {
      const p = state.popups[i];
      p.life -= dt;
      p.y -= 34 * dt;
      if (p.life <= 0) state.popups.splice(i, 1);
    }
  }

  /**
   * One fixed step of play. `steering` is input.steering(); `dash` is true on the frame the
   * dash key was pressed. Returns the events bitmask for sounds and announcements.
   */
  function step(dt, steering, dash) {
    state.time += dt;
    let events = EVENT_NONE;
    const player = state.player;

    // Combo fades if the harvest stalls.
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 0;
    }
    if (state.bannerTimer > 0) {
      state.bannerTimer -= dt;
      if (state.bannerTimer <= 0) state.banner = null;
    }
    if (state.shake > 0) state.shake = Math.max(0, state.shake - 40 * dt);
    if (state.flash > 0) state.flash = Math.max(0, state.flash - dt * 1.6);
    if (player.invuln > 0) player.invuln -= dt;
    if (player.dashCooldown > 0) player.dashCooldown -= dt;

    // Steering: keys push, the held mouse pulls toward the pointer.
    let ax = 0;
    let ay = 0;
    if (steering.mouse) {
      const dx = steering.x - player.x;
      const dy = steering.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 10) {
        ax = (dx / dist) * PLAYER.accel;
        ay = (dy / dist) * PLAYER.accel;
      }
    } else {
      ax = steering.x * PLAYER.accel;
      ay = steering.y * PLAYER.accel;
    }

    if (dash && player.dashCooldown <= 0 && player.dashTimer <= 0) {
      // Dash in the direction being steered, or the way the ship faces.
      let dx = ax;
      let dy = ay;
      if (dx === 0 && dy === 0) {
        dx = Math.cos(player.angle);
        dy = Math.sin(player.angle);
      }
      const len = Math.hypot(dx, dy) || 1;
      player.vx = (dx / len) * PLAYER.dashSpeed;
      player.vy = (dy / len) * PLAYER.dashSpeed;
      player.dashTimer = PLAYER.dashTime;
      player.dashCooldown = PLAYER.dashCooldown;
      player.invuln = Math.max(player.invuln, PLAYER.dashTime + 0.08);
      burst(player.x, player.y, '#7df9d8', 10, 180);
      events |= EVENT_DASH;
    }

    if (player.dashTimer > 0) {
      player.dashTimer -= dt;
    } else {
      player.vx += ax * dt;
      player.vy += ay * dt;
      const drag = Math.exp(-PLAYER.damping * dt);
      player.vx *= drag;
      player.vy *= drag;
      const speed = Math.hypot(player.vx, player.vy);
      if (speed > PLAYER.maxSpeed) {
        player.vx = (player.vx / speed) * PLAYER.maxSpeed;
        player.vy = (player.vy / speed) * PLAYER.maxSpeed;
      }
    }
    player.x += player.vx * dt;
    player.y += player.vy * dt;
    if (player.x < PLAYER.radius) { player.x = PLAYER.radius; player.vx = 0; }
    if (player.x > FIELD.width - PLAYER.radius) { player.x = FIELD.width - PLAYER.radius; player.vx = 0; }
    if (player.y < PLAYER.radius) { player.y = PLAYER.radius; player.vy = 0; }
    if (player.y > FIELD.height - PLAYER.radius) { player.y = FIELD.height - PLAYER.radius; player.vy = 0; }
    if (Math.hypot(player.vx, player.vy) > 40) {
      player.angle = Math.atan2(player.vy, player.vx);
    }
    // Thrust sparkle while moving fast.
    if (Math.hypot(player.vx, player.vy) > 240 && state.particles.length < PARTICLE_MAX - 4) {
      state.particles.push({
        x: player.x - Math.cos(player.angle) * 18,
        y: player.y - Math.sin(player.angle) * 18,
        vx: -player.vx * 0.12 + (Math.random() - 0.5) * 40,
        vy: -player.vy * 0.12 + (Math.random() - 0.5) * 40,
        life: 0.35,
        maxLife: 0.35,
        size: 2.5,
        colour: '#7df9d8',
      });
    }

    // Spawning: petals on a beat, comets faster and thicker as waves rise.
    petalTimer -= dt;
    if (petalTimer <= 0) {
      petalTimer = PETAL.spawnInterval;
      petalsSinceBloom += 1;
      if (petalsSinceBloom >= BLOOM.spawnEveryPetals) {
        petalsSinceBloom = 0;
        spawnPetal(KIND_BLOOM);
      } else {
        spawnPetal(KIND_PETAL);
      }
    }
    cometTimer -= dt;
    const cometCap = Math.min(6 + state.wave * 2, 24);
    if (cometTimer <= 0 && state.comets.length < cometCap) {
      cometTimer = Math.max(COMET.minInterval, COMET.spawnInterval * Math.pow(COMET.intervalScale, state.wave - 1));
      spawnComet();
    }

    updatePetals(dt);
    updateComets(dt, false);
    updateParticles(dt);

    // Harvest: petals feed the combo, and the combo multiplies the points.
    for (let i = state.petals.length - 1; i >= 0; i -= 1) {
      const petal = state.petals[i];
      const dx = petal.x - player.x;
      const dy = petal.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist < petal.radius + PLAYER.radius) {
        state.petals.splice(i, 1);
        state.combo = Math.min(state.combo + 1, COMBO.max);
        state.comboTimer = COMBO.window;
        state.petalsTotal += 1;
        state.petalsThisWave += 1;
        if (petal.kind === KIND_BLOOM) {
          state.blooms += 1;
          const points = BLOOM.points * Math.max(1, state.combo);
          state.score += points;
          popup(petal.x, petal.y, `BLOOM +${points}`, '#ffe066', 22);
          burst(petal.x, petal.y, '#ffe066', 24, 300);
          events |= EVENT_BLOOM;
        } else {
          const points = PETAL.points * Math.max(1, state.combo);
          state.score += points;
          popup(petal.x, petal.y, `+${points}`, petal.colour, 16);
          burst(petal.x, petal.y, petal.colour, 10, 170);
          events |= EVENT_PICKUP;
        }
      }
    }

    // Thorns: dash through one to shatter it, touch one to lose a life, brush past
    // one for a near-miss bonus.
    const dashing = player.dashTimer > 0;
    for (let i = state.comets.length - 1; i >= 0; i -= 1) {
      const comet = state.comets[i];
      const dx = comet.x - player.x;
      const dy = comet.y - player.y;
      const dist = Math.hypot(dx, dy);
      const touch = comet.radius + PLAYER.radius;
      if (dist < touch) {
        if (dashing) {
          events = shatterComet(i, events);
          continue;
        }
        if (player.invuln <= 0) {
          events = hitPlayer(events);
          if (events & EVENT_OVER) return events;
          // One hit per step: the invulnerability window covers the rest.
          break;
        }
      } else if (!comet.nearMissed && dist < touch + COMET.nearMissRange && dist > comet.prevDist) {
        // It came close and is now pulling away: a near miss.
        comet.nearMissed = true;
        state.nearMisses += 1;
        state.score += COMET.nearMissPoints;
        popup(player.x, player.y - 30, `CLOSE +${COMET.nearMissPoints}`, '#8be9ff', 15);
        events |= EVENT_NEAR_MISS;
      }
      comet.prevDist = dist;
    }

    if (state.petalsThisWave >= waveQuota(state.wave)) {
      events = clearWave(events);
    }
    return events;
  }

  reset();
  return { state, step, stepAmbient, reset, waveQuota };
}
