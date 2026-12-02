// Everything the eye sees, drawn on one canvas: the void garden, the ship, the HUD
// (score across the top, hearts in the top-left corner, wave in the top-right), and
// the title, pause and game-over screens. All art is vector shapes drawn here.

import { FIELD, FONT, PALETTE, PLAYER } from './config.js';
import { waveQuota } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** Draw a five-petalled flower centred at (x, y), rotated by `angle`. */
function drawFlower(ctx, x, y, radius, angle, colour, glow) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.shadowColor = colour;
  ctx.shadowBlur = glow;
  ctx.fillStyle = colour;
  for (let i = 0; i < 5; i += 1) {
    ctx.save();
    ctx.rotate((i / 5) * Math.PI * 2);
    ctx.beginPath();
    ctx.ellipse(0, -radius * 0.62, radius * 0.42, radius * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff8e0';
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Draw a jagged thorn comet: a spiked ball with a dark core. */
function drawThorn(ctx, x, y, radius, angle, colour, core) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.shadowColor = colour;
  ctx.shadowBlur = 14;
  ctx.fillStyle = colour;
  ctx.beginPath();
  const spikes = 9;
  for (let i = 0; i < spikes * 2; i += 1) {
    const a = (i / (spikes * 2)) * Math.PI * 2;
    const r = i % 2 === 0 ? radius : radius * 0.55;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.arc(-radius * 0.16, -radius * 0.18, radius * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHeart(ctx, x, y, size, colour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-11, -4, -6, -12, 0, -6);
  ctx.bezierCurveTo(6, -12, 11, -4, 0, 5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawShip(ctx, x, y, angle, radius, colour, invuln, time) {
  ctx.save();
  ctx.translate(x, y);
  // A hit ship blinks while it is invulnerable.
  if (invuln > 0 && Math.floor(time * 14) % 2 === 0) ctx.globalAlpha = 0.35;
  ctx.rotate(angle);
  ctx.shadowColor = colour;
  ctx.shadowBlur = 18;
  // Seed body.
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(radius + 6, 0);
  ctx.quadraticCurveTo(0, -radius * 0.85, -radius * 0.8, -radius * 0.35);
  ctx.quadraticCurveTo(-radius * 0.4, 0, -radius * 0.8, radius * 0.35);
  ctx.quadraticCurveTo(0, radius * 0.85, radius + 6, 0);
  ctx.closePath();
  ctx.fill();
  // Three petals fanning from the tail.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = -1; i <= 1; i += 1) {
    ctx.save();
    ctx.rotate(i * 0.5);
    ctx.beginPath();
    ctx.ellipse(-radius * 0.9, 0, radius * 0.55, radius * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Bright core and eye.
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.playerCore;
  ctx.beginPath();
  ctx.arc(radius * 0.25, 0, radius * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#123b2e';
  ctx.beginPath();
  ctx.arc(radius * 0.45, 0, radius * 0.13, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fit() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    ctx.setTransform((canvas.width / FIELD.width), 0, 0, (canvas.height / FIELD.height), 0, 0);
  }

  function drawBackground(state) {
    const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    grad.addColorStop(0, PALETTE.backdropTop);
    grad.addColorStop(1, PALETTE.backdropBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Two soft nebulae, fixed in the field.
    ctx.globalAlpha = 0.5;
    let neb = ctx.createRadialGradient(300, 160, 20, 300, 160, 320);
    neb.addColorStop(0, PALETTE.nebulaA);
    neb.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = neb;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    neb = ctx.createRadialGradient(1020, 560, 20, 1020, 560, 340);
    neb.addColorStop(0, PALETTE.nebulaB);
    neb.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = neb;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.globalAlpha = 1;
    // Twinkling stars, three depths.
    for (const star of state.stars) {
      const twinkle = 0.55 + 0.45 * Math.sin(state.time * 2 + star.phase);
      ctx.globalAlpha = twinkle * (0.5 + star.layer * 0.2);
      ctx.fillStyle = PALETTE.star;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawPetals(state) {
    for (const petal of state.petals) {
      const blink = petal.life < 2.5 ? (Math.floor(state.time * 8) % 2 === 0 ? 0.35 : 1) : 1;
      ctx.globalAlpha = blink;
      if (petal.kind === 'bloom') {
        drawFlower(ctx, petal.x, petal.y, petal.radius + Math.sin(state.time * 4 + petal.phase) * 2, petal.phase, PALETTE.bloom, 22);
      } else {
        drawFlower(ctx, petal.x, petal.y, petal.radius, petal.phase, petal.colour, 12);
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawComets(state) {
    for (const comet of state.comets) {
      if (comet.kind === 'stalker') {
        drawThorn(ctx, comet.x, comet.y, comet.radius, comet.angle, PALETTE.stalker, '#4a0e1c');
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(comet.x + Math.cos(comet.angle) * 4, comet.y + Math.sin(comet.angle) * 4, 3, 0, Math.PI * 2);
        ctx.fill();
      } else if (comet.kind === 'splinter' || comet.kind === 'mini') {
        drawThorn(ctx, comet.x, comet.y, comet.radius, comet.angle, PALETTE.splinter, '#2a0a4a');
      } else {
        drawThorn(ctx, comet.x, comet.y, comet.radius, comet.angle, PALETTE.comet, PALETTE.cometCore);
      }
    }
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.colour;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawPopups(state) {
    ctx.textAlign = 'center';
    for (const p of state.popups) {
      ctx.globalAlpha = Math.min(1, p.life);
      ctx.font = `bold ${p.size}px ${FONT}`;
      ctx.fillStyle = p.colour;
      ctx.fillText(p.text, p.x, p.y);
    }
    ctx.globalAlpha = 1;
  }

  function drawHud(state, screen, best) {
    // Score across the top, big and centred.
    ctx.textAlign = 'center';
    ctx.font = `bold 34px ${FONT}`;
    ctx.fillStyle = PALETTE.text;
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 6;
    ctx.fillText(`${state.score}`, FIELD.width / 2, 44);
    ctx.shadowBlur = 0;
    ctx.font = `bold 13px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('SCORE', FIELD.width / 2, 62);
    // Lives (hearts) in the top-left corner.
    for (let i = 0; i < 3; i += 1) {
      drawHeart(ctx, 34 + i * 32, 36, 15, i < state.lives ? PALETTE.heart : 'rgba(255,255,255,0.18)');
    }
    ctx.textAlign = 'left';
    ctx.font = `bold 13px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('LIVES', 28, 66);
    // Wave in the top-right corner, with the harvest progress under it.
    ctx.textAlign = 'right';
    ctx.font = `bold 26px ${FONT}`;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(`WAVE ${state.wave}`, FIELD.width - 28, 42);
    ctx.font = `bold 13px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`HARVEST ${state.petalsThisWave}/${waveQuota(state.wave)}`, FIELD.width - 28, 64);
    // Best score, small, under the wave.
    ctx.fillText(`BEST ${Math.max(best, state.score)}`, FIELD.width - 28, 82);
    // Combo, when it is paying.
    if (state.combo > 1 && screen === SCREEN_PLAY) {
      const frac = state.comboTimer / 3.5;
      ctx.textAlign = 'center';
      ctx.font = `bold 20px ${FONT}`;
      ctx.fillStyle = '#ffd166';
      ctx.fillText(`COMBO x${state.combo}`, FIELD.width / 2, 92);
      ctx.fillStyle = 'rgba(255,255,255,0.2)';
      ctx.fillRect(FIELD.width / 2 - 60, 100, 120, 5);
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(FIELD.width / 2 - 60, 100, 120 * Math.max(0, frac), 5);
    }
    // Dash cooldown, a small bar at the bottom.
    const dashFrac = 1 - Math.max(0, state.player.dashCooldown) / 1.5;
    ctx.textAlign = 'center';
    ctx.font = `bold 12px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('DASH', FIELD.width / 2, FIELD.height - 34);
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.fillRect(FIELD.width / 2 - 50, FIELD.height - 28, 100, 6);
    ctx.fillStyle = dashFrac >= 1 ? PALETTE.dash : 'rgba(125,249,216,0.45)';
    ctx.fillRect(FIELD.width / 2 - 50, FIELD.height - 28, 100 * dashFrac, 6);
  }

  function drawBanner(state) {
    if (!state.banner || state.bannerTimer <= 0) return;
    const alpha = Math.min(1, state.bannerTimer);
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.font = `bold 54px ${FONT}`;
    ctx.fillStyle = '#ffe066';
    ctx.shadowColor = '#ffe066';
    ctx.shadowBlur = 24;
    ctx.fillText(state.banner.text, FIELD.width / 2, FIELD.height / 2 - 120);
    ctx.shadowBlur = 0;
    ctx.font = `bold 22px ${FONT}`;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(state.banner.sub, FIELD.width / 2, FIELD.height / 2 - 84);
    ctx.globalAlpha = 1;
  }

  function panel(x, y, w, h) {
    ctx.fillStyle = 'rgba(10,6,28,0.82)';
    ctx.strokeStyle = 'rgba(125,249,216,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 18);
    ctx.fill();
    ctx.stroke();
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(5,2,16,0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // The ship hovers over the title panel, bobbing gently.
    const bobY = FIELD.height / 2 - 150 + Math.sin(state.time * 1.6) * 10;
    drawShip(ctx, FIELD.width / 2, bobY, -Math.PI / 2 + Math.sin(state.time * 0.8) * 0.2, PLAYER.radius + 6, PALETTE.player, 0, state.time);
    panel(FIELD.width / 2 - 330, 250, 660, 300);
    ctx.textAlign = 'center';
    ctx.font = `bold 64px ${FONT}`;
    ctx.fillStyle = PALETTE.player;
    ctx.shadowColor = PALETTE.player;
    ctx.shadowBlur = 26;
    ctx.fillText('VOIDBLOOM', FIELD.width / 2, 322);
    ctx.shadowBlur = 0;
    ctx.font = `20px ${FONT}`;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText('Harvest the star-petals. Dodge the thorn comets.', FIELD.width / 2, 360);
    ctx.font = `17px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('WASD / Arrows or hold the mouse to fly  •  SPACE to dash through thorns', FIELD.width / 2, 398);
    ctx.fillText('Dash shatters thorns for bonus points  •  Near misses pay too', FIELD.width / 2, 424);
    ctx.fillText('Clear each wave by harvesting the petals it asks for', FIELD.width / 2, 450);
    ctx.font = `bold 18px ${FONT}`;
    ctx.fillStyle = '#ffd166';
    // Pulsing alpha, never fully off: the prompt must read in any screenshot.
    ctx.globalAlpha = 0.6 + 0.4 * Math.sin(state.time * 3);
    ctx.fillText('PRESS ENTER OR CLICK TO PLAY', FIELD.width / 2, 496);
    ctx.globalAlpha = 1;
    if (best > 0) {
      ctx.font = `16px ${FONT}`;
      ctx.fillStyle = PALETTE.muted;
      ctx.fillText(`Best score: ${best}`, FIELD.width / 2, 528);
    }
    ctx.font = `14px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('P pause  •  M mute  •  R restart', FIELD.width / 2, 660);
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(5,2,16,0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.font = `bold 52px ${FONT}`;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2 - 10);
    ctx.font = `19px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('Press P or click to keep flying', FIELD.width / 2, FIELD.height / 2 + 30);
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(20,2,10,0.62)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(FIELD.width / 2 - 300, 170, 600, 330);
    ctx.textAlign = 'center';
    ctx.font = `bold 56px ${FONT}`;
    ctx.fillStyle = PALETTE.danger;
    ctx.shadowColor = PALETTE.danger;
    ctx.shadowBlur = 22;
    ctx.fillText('GAME OVER', FIELD.width / 2, 248);
    ctx.shadowBlur = 0;
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('FINAL SCORE', FIELD.width / 2, 292);
    ctx.font = `bold 52px ${FONT}`;
    ctx.fillStyle = '#ffd166';
    ctx.fillText(`${state.score}`, FIELD.width / 2, 348);
    ctx.font = `18px ${FONT}`;
    ctx.fillStyle = PALETTE.text;
    const bestLine = state.score >= best && state.score > 0 ? `NEW BEST!` : `Best: ${best}`;
    ctx.fillText(`${bestLine}   •   Wave ${state.wave}   •   ${state.petalsTotal} petals   •   ${state.shattered} thorns shattered`, FIELD.width / 2, 392);
    ctx.font = `bold 18px ${FONT}`;
    ctx.fillStyle = PALETTE.player;
    ctx.globalAlpha = 0.6 + 0.4 * Math.sin(state.time * 3);
    ctx.fillText('PRESS ENTER OR CLICK TO FLY AGAIN', FIELD.width / 2, 452);
    ctx.globalAlpha = 1;
  }

  function draw(state, screen, best) {
    fit();
    ctx.save();
    if (state.shake > 0) {
      ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
    }
    drawBackground(state);
    drawPetals(state);
    drawComets(state);
    if (screen !== SCREEN_TITLE) {
      drawShip(ctx, state.player.x, state.player.y, state.player.angle, PLAYER.radius, PALETTE.player, state.player.invuln, state.time);
    }
    drawParticles(state);
    drawPopups(state);
    drawHud(state, screen, best);
    drawBanner(state);
    if (state.flash > 0) {
      ctx.fillStyle = `rgba(255,40,70,${state.flash * 0.35})`;
      ctx.fillRect(-20, -20, FIELD.width + 40, FIELD.height + 40);
    }
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(state, best);
    ctx.restore();
  }

  return { draw, fit };
}
