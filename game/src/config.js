// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical area;
// the renderer scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The dial: eight star tiles on a ring that turns, eight hollows waiting on the outer ring. */
export const DIAL = {
  stars: 8,
  centreX: 640,
  centreY: 372,
  starRadius: 218,
  hollowRadius: 218,
  starSize: 26,
  hollowSize: 30,
  /** How close a star must be to its hollow, in degrees, before it settles. */
  settleWindowDeg: 7,
  /** The ring's own slow drift, degrees per second: it turns at a gentle pace on its own. */
  driftDegPerSecond: 0.4,
  /** Keyboard turning speed, degrees per second. */
  keyDegPerSecond: 14,
};

/** How the scene dims and quiets as stars settle: progress 0 (bright) to 1 (darkest). */
export const DIM = {
  /** Darkness overlaid at full progress, 0 to 1. */
  maxOverlay: 0.52,
  /** The pad's volume at full progress, as a share of its opening volume. */
  quietShare: 0.25,
};

/** The closing breathing cue: three slow breaths, then goodnight. */
export const BREATH = {
  breaths: 3,
  inSeconds: 4,
  holdSeconds: 1.5,
  outSeconds: 6,
};

export const PALETTE = {
  skyTop: '#1a2140',
  skyBottom: '#0b0e1a',
  moon: '#efe9d8',
  moonGlow: '#d8d2f0',
  star: '#f5d98b',
  starSettled: '#cfe8c9',
  hollow: '#5a6285',
  ring: '#3a4066',
  ringSoft: '#2c3152',
  text: '#d9d6e8',
  muted: '#8d90ad',
  faint: '#6a6d8c',
  breath: '#b9c4e8',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
