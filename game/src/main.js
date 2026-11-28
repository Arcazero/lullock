// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s steps
// (several in a slow frame, none in a fast one), and the renderer paints what is there. The
// session moves between four screens: title, play, breathing and goodnight. The pad quiets as
// the stars settle, and each settle sounds one soft chime.
//
// ?seed=N fixes the sky and the dial's opening offset. ?shot=start|dimmed|breath (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets window.__shotReady
// for a screenshot.

import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createAudio } from './audio.js';
import { createWorld, EVENT_BREATH_DONE, EVENT_SETTLE, SCREEN_BREATH } from './world.js';
import { ACTION_BEGIN, ACTION_MUTE, createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();
// A read-only hook for testing the live game (the world object itself, nothing else).
window.__lullock = world;

function announce(text) {
  status.textContent = text;
}

function drainEvents() {
  for (const event of world.events.splice(0)) {
    if (event.type === EVENT_SETTLE) {
      audio.chime();
      audio.setProgress(world.state.progress);
      announce(
        `${world.settledCount()} of 8 stars resting. The night dims a little more.`,
      );
    } else if (event.type === EVENT_BREATH_DONE) {
      announce('Goodnight. The session is over.');
    }
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  if (!scene) return false;
  let painted = 0;
  function paint() {
    renderer.draw(world, false);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
  return true;
}

function runGame() {
  const input = createInput(canvas, world);
  input.on(ACTION_BEGIN, () => {
    audio.unlock();
    audio.setProgress(world.state.progress);
    announce('Lullock has begun. Drag the dial slowly; settle each star into its hollow.');
  });
  input.on(ACTION_MUTE, () => {
    const muted = audio.toggleMute();
    announce(muted ? 'Sound muted.' : 'Sound on.');
  });
  let accumulator = 0;
  let last = performance.now();
  function frame(now) {
    const elapsed = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    accumulator += elapsed;
    while (accumulator >= STEP) {
      world.update(STEP);
      accumulator -= STEP;
    }
    drainEvents();
    renderer.draw(world, audio.isMuted());
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

if (shot && runShot(shot)) {
  // Staged scene: no loop, no input, no sound.
} else {
  runGame();
}
