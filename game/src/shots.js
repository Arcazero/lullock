// Screenshot staging: ?shot=start|dimmed|breath (with &seed=N) paints one scene instead of
// running the loop, so the screenshots are real renders of the app's own code in a browser.
// Each scene is painted twice, then window.__shotReady is set for the screenshot tool.
//   start  — the puzzle near its start: the dial bright, no star settled yet.
//   dimmed — six stars settled: the scene dimmed and quieted, two stars still turning.
//   breath — the closing breathing cue, mid inhale, the circle grown halfway.

import { SCREEN_BREATH, SCREEN_PLAY } from './world.js';

export function stageShot(name, world) {
  if (name === 'start') {
    world.state.screen = SCREEN_PLAY;
    world.state.angle = 0;
    return { screen: SCREEN_PLAY };
  }
  if (name === 'dimmed') {
    world.state.screen = SCREEN_PLAY;
    // Settle the first six stars by hand, so the veil is deep and two stars still turn.
    for (let i = 0; i < 6; i++) world.state.stars[i].settled = true;
    world.state.progress = 6 / 8;
    world.state.angle = 24;
    return { screen: SCREEN_PLAY };
  }
  if (name === 'breath') {
    world.state.screen = SCREEN_BREATH;
    for (const star of world.state.stars) star.settled = true;
    world.state.progress = 1;
    world.state.breathIndex = 1;
    world.state.breathPhase = 'in';
    world.state.breathT = 2;
    return { screen: SCREEN_BREATH };
  }
  return null;
}
