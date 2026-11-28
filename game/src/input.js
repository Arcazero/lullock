// Input: drag a star along the ring to its hollow, or drag anywhere else to turn the whole
// dial; the arrow keys turn the dial too. A click begins the session from the title screen
// and begins again from the goodnight screen. M mutes.
// Dragging measures the angle around the dial's centre, so the ring — or the star — follows
// the hand.

import { DIAL } from './config.js';

export const ACTION_BEGIN = 'begin';
export const ACTION_MUTE = 'mute';

export function createInput(canvas, world) {
  const state = { dragging: null, grabbed: null, lastAngle: 0 };
  const handlers = { begin: [], mute: [] };
  function on(action, fn) {
    handlers[action].push(fn);
  }
  function fire(action) {
    for (const fn of handlers[action]) fn();
  }

  function pointerPolar(event) {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 1280;
    const y = ((event.clientY - rect.top) / rect.height) * 720;
    const dx = x - DIAL.centreX;
    const dy = y - DIAL.centreY;
    // The dial measures angles clockwise from the top (12 o'clock); atan2 measures them
    // from the east, so the pointer's angle needs +90 degrees to speak the dial's language.
    let angle = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
    if (angle > 180) angle -= 360;
    return { angle, radius: Math.hypot(dx, dy) };
  }

  function onPointerDown(event) {
    canvas.setPointerCapture?.(event.pointerId);
    const polar = pointerPolar(event);
    state.lastAngle = polar.angle;
    if (world.state.screen === 'title' || world.state.screen === 'goodnight') {
      if (world.state.screen === 'goodnight') world.reset();
      world.begin();
      fire(ACTION_BEGIN);
      return;
    }
    // Near a star, the drag takes the star; anywhere else, it turns the dial.
    state.grabbed = world.grabStar(polar.angle, polar.radius);
    state.dragging = state.grabbed ? 'star' : 'ring';
  }

  function onPointerMove(event) {
    if (!state.dragging) return;
    const polar = pointerPolar(event);
    if (state.dragging === 'star' && state.grabbed) {
      world.moveStar(state.grabbed, polar.angle);
    } else {
      let delta = polar.angle - state.lastAngle;
      if (delta > 180) delta -= 360;
      if (delta < -180) delta += 360;
      world.turn(delta);
    }
    state.lastAngle = polar.angle;
  }

  function onPointerUp() {
    if (state.dragging === 'star' && state.grabbed) world.releaseStar();
    state.dragging = null;
    state.grabbed = null;
  }

  function onKeyDown(event) {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      const dir = event.key === 'ArrowLeft' ? -1 : 1;
      world.turn(dir * DIAL.keyDegPerSecond * (1 / 60));
      if (world.state.screen === 'title') {
        world.begin();
        fire(ACTION_BEGIN);
      }
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (world.state.screen === 'title') {
        world.begin();
        fire(ACTION_BEGIN);
      } else if (world.state.screen === 'goodnight') {
        world.reset();
        world.begin();
        fire(ACTION_BEGIN);
      }
    } else if (event.key === 'm' || event.key === 'M') {
      fire(ACTION_MUTE);
    }
  }

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);
  window.addEventListener('keydown', onKeyDown);

  return { on, state };
}
