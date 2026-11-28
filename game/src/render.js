// The painting: a soft night sky, a crescent moon, and the moon dial — eight star tiles on a
// ring that turns, eight hollows waiting on the outer ring. As stars settle, the scene dims:
// a dark veil deepens over everything, and the settled stars glow a little softer. The
// breathing cue is one circle that grows as you breathe in and shrinks as you breathe out.
// Everything is drawn, nothing is an image: the palette stays low-contrast and readable
// even at its darkest, and nothing ever flashes or startles.

import { BREATH, DIAL, DIM, FIELD, FONT, PALETTE } from './config.js';
import { SCREEN_BREATH, SCREEN_GOODNIGHT, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

function degToRad(deg) {
  return (deg * Math.PI) / 180;
}

function pointOnCircle(cx, cy, radius, deg) {
  const r = degToRad(deg - 90);
  return { x: cx + radius * Math.cos(r), y: cy + radius * Math.sin(r) };
}

/** A five-pointed star path, centred at (x, y). */
function starPath(ctx, x, y, outer, inner) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = degToRad((i * 36) - 90);
    const px = x + r * Math.cos(a);
    const py = y + r * Math.sin(a);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
  }
  resize();
  window.addEventListener('resize', resize);

  function drawSky(world) {
    const { width, height } = FIELD;
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, PALETTE.skyTop);
    grad.addColorStop(1, PALETTE.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
    // Faint background stars, twinkling so slowly you would have to watch to notice.
    for (const s of world.state.skyStars) {
      const twinkle = 0.35 + 0.25 * Math.sin(world.state.elapsed * 0.25 + s.phase);
      ctx.globalAlpha = twinkle;
      ctx.fillStyle = '#cdd3ea';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawMoon() {
    // A crescent moon, high and quiet, drawn from two circles.
    ctx.save();
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = PALETTE.moon;
    ctx.beginPath();
    ctx.arc(1050, 110, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(1072, 96, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawDial(world) {
    const { centreX, centreY, starRadius, starSize, hollowSize } = DIAL;
    // The fixed outer ring and its hollows: where the stars belong.
    ctx.strokeStyle = PALETTE.ring;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(centreX, centreY, starRadius + 44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = PALETTE.ringSoft;
    ctx.beginPath();
    ctx.arc(centreX, centreY, starRadius - 44, 0, Math.PI * 2);
    ctx.stroke();
    for (const star of world.state.stars) {
      const p = pointOnCircle(centreX, centreY, starRadius, star.hollow);
      ctx.strokeStyle = star.settled ? PALETTE.starSettled : PALETTE.hollow;
      ctx.lineWidth = star.settled ? 2 : 1.5;
      ctx.globalAlpha = star.settled ? 0.9 : 0.55;
      ctx.beginPath();
      ctx.arc(p.x, p.y, hollowSize, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // The turning ring itself, with its eight star tiles riding it.
    ctx.strokeStyle = PALETTE.ring;
    ctx.lineWidth = 10;
    ctx.globalAlpha = 0.8;
    ctx.beginPath();
    ctx.arc(centreX, centreY, starRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    for (const star of world.state.stars) {
      if (star.settled) continue;
      const angle = world.starAngle(star);
      const p = pointOnCircle(centreX, centreY, starRadius, angle);
      const glow = 0.25 + 0.45 * Math.sin(world.state.elapsed * 0.6 + star.home);
      ctx.globalAlpha = 0.55 + glow * 0.3;
      ctx.fillStyle = PALETTE.star;
      starPath(ctx, p.x, p.y, starSize, starSize * 0.45);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Settled stars rest in their hollows, glowing softly where they belong.
    for (const star of world.state.stars) {
      if (!star.settled) continue;
      const p = pointOnCircle(centreX, centreY, starRadius, star.hollow);
      const glow = 0.5 + 0.3 * star.glow + 0.12 * Math.sin(world.state.elapsed * 0.6 + star.home);
      ctx.globalAlpha = Math.min(1, glow);
      ctx.fillStyle = PALETTE.starSettled;
      starPath(ctx, p.x, p.y, starSize * 0.92, starSize * 0.42);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // The hub: a small moon at the dial's heart.
    ctx.fillStyle = PALETTE.moon;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(centreX, centreY, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    // A thin progress ring around the hub, filling as stars settle — the only number-like
    // thing in the whole app, and it counts nothing: it only shows how far the night has come.
    const settled = world.settledCount();
    if (settled > 0) {
      ctx.strokeStyle = PALETTE.starSettled;
      ctx.lineWidth = 3;
      ctx.globalAlpha = 0.7;
      ctx.beginPath();
      ctx.arc(centreX, centreY, 36, -Math.PI / 2, -Math.PI / 2 + (settled / DIAL.stars) * Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  function drawDim(world) {
    // The dimming: a dark veil that deepens smoothly as stars settle, never in a jump.
    const alpha = DIM.maxOverlay * world.state.progress;
    if (alpha > 0.001) {
      ctx.fillStyle = `rgba(4, 5, 12, ${alpha.toFixed(3)})`;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    }
  }

  function drawText(text, x, y, size, color, alpha = 1) {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.font = `${size}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y);
    ctx.globalAlpha = 1;
  }

  function drawHint(world) {
    const settled = world.settledCount();
    if (settled === 0) {
      drawText('Drag a star to its hollow · the dial turns slowly on its own', 640, 668, 17, PALETTE.muted, 0.9);
    } else if (settled < DIAL.stars) {
      drawText(`${settled} of ${DIAL.stars} stars resting · the night is dimming`, 640, 668, 17, PALETTE.muted, 0.85);
    } else {
      drawText('All eight stars are home', 640, 668, 17, PALETTE.muted, 0.85);
    }
    drawText('Lullock', 640, 52, 22, PALETTE.text, 0.75);
  }

  function drawTitle(world) {
    drawText('Lullock', 640, 250, 64, PALETTE.text, 0.95);
    drawText('the bedtime puzzle that dims you to sleep', 640, 308, 21, PALETTE.muted, 0.9);
    drawText('Turn the dial. Drag each star into its hollow.', 640, 352, 18, PALETTE.faint, 0.9);
    drawText('No score. No timer. Nothing to lose.', 640, 382, 18, PALETTE.faint, 0.9);
    const pulse = 0.55 + 0.3 * Math.sin(world.state.elapsed * 1.2);
    drawText('Click, or press Enter, to begin', 640, 470, 19, PALETTE.text, pulse);
    drawText('Drag a star, or the dial itself · M mutes the sound', 640, 512, 15, PALETTE.faint, 0.8);
  }

  function drawBreath(world) {
    const phase = world.state.breathPhase;
    const p = world.breathProgress();
    // The breathing circle, at the dial's heart: it grows as you breathe in, rests, and
    // shrinks as you breathe out.
    const radius =
      phase === 'in' ? 60 + 90 * p : phase === 'hold' ? 150 : 150 - 90 * p;
    const alpha = 0.35 + 0.45 * (radius / 150);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = PALETTE.breath;
    ctx.beginPath();
    ctx.arc(DIAL.centreX, DIAL.centreY, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = PALETTE.breath;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(DIAL.centreX, DIAL.centreY, 150, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    const word = phase === 'in' ? 'breathe in' : phase === 'hold' ? 'hold' : 'breathe out';
    drawText(word, DIAL.centreX, DIAL.centreY, 24, '#10131f', 0.85);
    drawText(
      `Breath ${world.state.breathIndex + 1} of ${BREATH.breaths}`,
      640, 96, 17, PALETTE.muted, 0.85,
    );
    drawText('The stars are home. Let the night finish the job.', 640, 648, 17, PALETTE.muted, 0.8);
  }

  function drawGoodnight(world) {
    drawText('Goodnight.', 640, 300, 52, PALETTE.text, 0.95);
    drawText('Eight stars settled, the room dark, the sound low.', 640, 356, 19, PALETTE.muted, 0.9);
    drawText('Sleep well.', 640, 392, 19, PALETTE.muted, 0.9);
    const pulse = 0.55 + 0.3 * Math.sin(world.state.elapsed * 1.2);
    drawText('Click to begin again', 640, 480, 18, PALETTE.text, pulse);
  }

  function draw(world, muted) {
    const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    const screen = world.state.screen;
    drawSky(world);
    if (screen === SCREEN_TITLE) {
      drawMoon();
      drawDial(world);
      drawDim(world);
      drawTitle(world);
    } else if (screen === SCREEN_PLAY) {
      drawMoon();
      drawDial(world);
      drawDim(world);
      drawHint(world);
    } else if (screen === SCREEN_BREATH) {
      drawMoon();
      drawDial(world);
      // The breathing cue closes in the dark: the veil holds at its deepest.
      ctx.fillStyle = `rgba(4, 5, 12, ${DIM.maxOverlay.toFixed(3)})`;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      drawBreath(world);
    } else if (screen === SCREEN_GOODNIGHT) {
      drawMoon();
      ctx.fillStyle = `rgba(4, 5, 12, ${DIM.maxOverlay.toFixed(3)})`;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      drawGoodnight(world);
    }
    if (muted) drawText('muted · M to unmute', 640, 700, 14, PALETTE.faint, 0.8);
  }

  return { draw };
}
