// The puzzle itself: one slow rotating dial. Eight star tiles ride a ring that drifts gently
// on its own; the player turns it (drag, or the arrow keys) until each star sits over its
// hollow in the fixed outer ring. A star within the settle window locks into its hollow with
// a soft chime, and stays there while the rest of the ring keeps turning. When the last star
// settles, the session closes on a short breathing cue: three slow breaths, then goodnight.
// There is no score, no timer, no fail state and nothing to lose.

import { BREATH, DIAL, STEP } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_BREATH = 'breath';
export const SCREEN_GOODNIGHT = 'goodnight';

export const EVENT_SETTLE = 'settle';
export const EVENT_BREATH_DONE = 'breath-done';

function normDeg(deg) {
  let d = deg % 360;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return d;
}

export function createWorld(random) {
  const state = {
    screen: SCREEN_TITLE,
    /** The ring's current rotation, in degrees. */
    angle: 0,
    /** Each star: its home angle on the ring, whether it has settled, and its settle glow. */
    stars: [],
    /** 0 to 1: the share of stars settled. The scene dims and the sound quiets with it. */
    progress: 0,
    /** Breathing cue: which breath, which phase, and how far through the phase. */
    breathIndex: 0,
    breathPhase: 'in',
    breathT: 0,
    /** Seconds since the session began (play only); used for the slow twinkle, never shown. */
    elapsed: 0,
    /** Faint background stars, placed once per session. */
    skyStars: [],
    /** The dial's opening offset, so every session starts a little differently. */
    openingOffset: 0,
  };

  function reset() {
    state.screen = SCREEN_TITLE;
    state.angle = 0;
    state.progress = 0;
    state.breathIndex = 0;
    state.breathPhase = 'in';
    state.breathT = 0;
    state.elapsed = 0;
    state.openingOffset = random.range(14, 42) * (random.next() < 0.5 ? -1 : 1);
    state.stars = [];
    for (let i = 0; i < DIAL.stars; i++) {
      // Each star's tile sits at a regular spot on the ring, but its hollow waits at its own
      // slightly irregular angle: one turn of the ring can only settle one or two stars, so
      // the player guides the dial around, settling them one at a time. (With regular
      // hollows a single turn would settle all eight at once and there would be no puzzle.)
      const home = (i * 360) / DIAL.stars;
      // The hollow waits a little away from where its star starts, so no star settles
      // before the player has touched the dial.
      let hollowOffset = random.range(-22, 22);
      for (let tries = 0; tries < 20 && Math.abs(normDeg(state.openingOffset - hollowOffset)) <= DIAL.settleWindowDeg + 4; tries++) {
        hollowOffset = random.range(-22, 22);
      }
      state.stars.push({ home, pos: home, hollow: normDeg(home + hollowOffset), settled: false, glow: 0 });
    }
    state.skyStars = [];
    for (let i = 0; i < 90; i++) {
      state.skyStars.push({
        x: random.range(0, 1280),
        y: random.range(0, 720),
        r: random.range(0.6, 1.8),
        phase: random.range(0, Math.PI * 2),
      });
    }
  }

  reset();

  /** A star's current angle on the dial: its ring position plus the ring's turn, unless it
   *  settled — a settled star rests in its hollow and no longer rides the ring. */
  function starAngle(star) {
    return star.settled ? star.hollow : normDeg(star.pos + state.angle + state.openingOffset);
  }

  /**
   * Grab the unsettled star nearest the pointer, if the pointer is close to the ring and to
   * that star. The player drags one star at a time along the ring to its hollow; the ring
   * keeps drifting under it, so a dropped star rides on with the ring from where it was left.
   */
  function grabStar(pointerDeg, pointerRadius) {
    if (state.screen !== SCREEN_PLAY) return null;
    if (Math.abs(pointerRadius - DIAL.starRadius) > 70) return null;
    let best = null;
    let bestDiff = 14;
    for (const star of state.stars) {
      if (star.settled) continue;
      const diff = Math.abs(normDeg(starAngle(star) - pointerDeg));
      if (diff < bestDiff) {
        best = star;
        bestDiff = diff;
      }
    }
    return best;
  }

  /** Drag a grabbed star along the ring so it follows the pointer's angle. */
  function moveStar(star, pointerDeg) {
    star.pos = normDeg(pointerDeg - state.angle - state.openingOffset);
  }

  /** Let go of a grabbed star: if it rests near its hollow, it settles. */
  function releaseStar() {
    checkSettles();
  }

  function settledCount() {
    return state.stars.filter((s) => s.settled).length;
  }

  const events = [];
  function emit(type, data) {
    events.push({ type, data });
  }

  /** Turn the ring by `deg` degrees (drag or keys). Settling is checked after every turn. */
  function turn(deg) {
    if (state.screen !== SCREEN_PLAY) return;
    state.angle = normDeg(state.angle + deg);
    checkSettles();
  }

  function checkSettles() {
    let changed = false;
    for (const star of state.stars) {
      if (star.settled) continue;
      if (Math.abs(normDeg(starAngle(star) - star.hollow)) <= DIAL.settleWindowDeg) {
        star.settled = true;
        star.glow = 1;
        changed = true;
        emit(EVENT_SETTLE, { star });
      }
    }
    if (changed) {
      state.progress = settledCount() / DIAL.stars;
      if (state.progress >= 1) {
        state.screen = SCREEN_BREATH;
        state.breathIndex = 0;
        state.breathPhase = 'in';
        state.breathT = 0;
      }
    }
  }

  function begin() {
    if (state.screen === SCREEN_TITLE) state.screen = SCREEN_PLAY;
  }

  function update(dt) {
    state.elapsed += dt;
    if (state.screen === SCREEN_PLAY) {
      // The ring turns at a gentle pace on its own, even while the player rests. The drift
      // never settles a star by itself: only the player's own turn or release does, so the
      // session waits for the player rather than solving itself while they watch.
      state.angle = normDeg(state.angle + DIAL.driftDegPerSecond * dt);
    }
    for (const star of state.stars) {
      if (star.glow > 0) star.glow = Math.max(0, star.glow - dt * 0.25);
    }
    if (state.screen === SCREEN_BREATH) {
      state.breathT += dt;
      const phaseLength =
        state.breathPhase === 'in'
          ? BREATH.inSeconds
          : state.breathPhase === 'hold'
            ? BREATH.holdSeconds
            : BREATH.outSeconds;
      if (state.breathT >= phaseLength) {
        state.breathT = 0;
        if (state.breathPhase === 'in') state.breathPhase = 'hold';
        else if (state.breathPhase === 'hold') state.breathPhase = 'out';
        else {
          state.breathIndex += 1;
          if (state.breathIndex >= BREATH.breaths) {
            state.screen = SCREEN_GOODNIGHT;
            emit(EVENT_BREATH_DONE, {});
          } else {
            state.breathPhase = 'in';
          }
        }
      }
    }
  }

  /** How far through the current breath phase, 0 to 1, for the breathing circle. */
  function breathProgress() {
    const phaseLength =
      state.breathPhase === 'in'
        ? BREATH.inSeconds
        : state.breathPhase === 'hold'
          ? BREATH.holdSeconds
          : BREATH.outSeconds;
    return Math.max(0, Math.min(1, state.breathT / phaseLength));
  }

  return {
    state,
    events,
    reset,
    begin,
    turn,
    grabStar,
    moveStar,
    releaseStar,
    update,
    starAngle,
    settledCount,
    breathProgress,
    STEP,
  };
}
