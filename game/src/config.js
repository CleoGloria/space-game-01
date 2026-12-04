// NOVA SURVEY — every tuning number and colour in one place. The playfield is a
// fixed 1280x720 logical area; the whole star system fits in it, so one screenshot
// shows the star, every planet, the ship, the route and the HUD. Speeds are in world
// units per second; the ship flies Asteroids-style: rotate, thrust, drift.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Centre of the star system on the logical field. */
export const STAR = { x: 640, y: 365 };

/** Survey mode: the nova blows after this many seconds. Generous on purpose — a
 *  sensible route surveys all 7 planets in well under half of it. */
export const NOVA_SECONDS = 300;

/** Countdown before the launch, in seconds. */
export const COUNTDOWN = 2;

/** Ship handling. */
export const SHIP = {
  thrust: 320, // world units per second squared
  turn: 3.4, // radians per second
  drag: 1.1, // velocity decay per second (drift fades in about a second)
  brake: 380, // retro-thrust while holding Down/S
  boostThrust: 2.2, // thrust multiplier while boosting
  maxSpeed: 320,
  radius: 13,
};

/** Fuel: the bet on every decision. */
export const FUEL = {
  start: 100,
  max: 100,
  thrustDrain: 2.2, // per second while thrusting
  boostDrain: 5.0, // extra per second while boosting
  scanCost: 6, // paid when a planet scan completes
  anomalyCost: 4, // paid when an anomaly scan completes
  discoveryRefund: 14, // fuel a planet discovery pays back
  anomalyRefund: 7, // fuel an anomaly discovery pays back
  scoopRate: 4, // fuel per second while scooping near the star
  scoopRange: 130, // distance from the star centre where scooping works
  emergencyThrust: 0.3, // thrust fraction available at 0 fuel, so the ship is never stranded
};

/** Scanning: hold still-ish inside a planet's scan ring and press E. */
export const SCAN = {
  planetSeconds: 2.5,
  anomalySeconds: 1.8,
  range: 62, // extra reach beyond a body's radius
  holdSpeed: 70, // the ship must be slower than this to hold a scan
};

/** How long the DISCOVERY! banner stays up after a find, in seconds. */
export const BANNER_SECONDS = 2.6;

export const PALETTE = {
  backdrop: '#05070f',
  panel: '#0b1220',
  panelEdge: '#26324a',
  text: '#eef3ff',
  muted: '#93a3c2',
  gold: '#f2c94c',
  danger: '#ff5a4e',
  ok: '#58c96b',
  fuel: '#ffb347',
  samples: '#6ee7c8',
  ship: '#8ef1ff',
  route: '#f2c94c',
  scanRing: '#6ee7c8',
  starVeyl: '#ff5a3c',
  starKessar: '#9fd0ff',
  starMarrow: '#ff9a3c',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best survey (per system) is kept between visits (this browser only). */
export const BEST_KEY = 'nova-survey.best';
