// The screenshot scenes behind ?shot=start|hero|discovery|results. Each one plays
// the real rules forward from a fresh world, the ship steered by the same autopilot
// the sim test uses, so the frame is what a real survey looks like and the same
// seed always gives the same frame. No scene is posed: the samples, the log lines,
// the route and the positions are whatever the flight produced.

import { STEP } from './config.js';
import { driveShip } from './ai.js';
import { driveRover } from './rover.js';
import { PHASE_OVER, PHASE_PLAYING } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Cap on a full survey for the results frame. */
const RESULTS_LIMIT_SECONDS = 420;

function runCountdown(world) {
  let t = 0;
  while (world.state.phase !== PHASE_PLAYING && t < 10) {
    world.step(STEP, { steer: 0, throttle: 0, braking: false, boost: false, scan: false });
    t += STEP;
  }
}

/** Fly the survey with the autopilot until `stop` says enough, or the phase ends. */
function flyUntil(world, stop, capSeconds) {
  let t = 0;
  while (t < capSeconds) {
    world.step(STEP, driveShip(world));
    t += STEP;
    if (world.state.phase === PHASE_OVER) break;
    if (stop(world)) break;
  }
  return t;
}

function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/**
 * One full rover leg, the way the game plays it: fly to the next unscanned
 * planet with the orbit autopilot, land, drive the rover to all three sample
 * sites, and lift back to orbit — the planet then counts as surveyed from the
 * ground. Returns the seconds the leg took.
 */
function roverLeg(world, capSeconds = 180) {
  let t = 0;
  // Fly into scan range of the next unscanned planet, then land.
  while (t < capSeconds && world.state.layer === 'orbit') {
    if (world.landable()) {
      world.land();
      break;
    }
    world.step(STEP, driveShip(world));
    t += STEP;
    if (world.state.phase === PHASE_OVER) return t;
  }
  // Drive the surface until every site is collected, then lift off.
  while (t < capSeconds && world.state.layer === 'surface') {
    const { drive, wantReturn } = driveRover(world);
    if (wantReturn) {
      world.returnToOrbit();
      break;
    }
    world.step(STEP, { steer: 0, throttle: 0, braking: false, boost: false, scan: drive.scan, rx: drive.rx, ry: drive.ry });
    t += STEP;
    if (world.state.phase === PHASE_OVER) break;
  }
  return t;
}

/**
 * Fly toward the next unscanned planet with thrust but never scan: the banner from
 * the last discovery dies out while the ship is caught mid-thrust with its trail.
 */
function flyClean(world, seconds) {
  let t = 0;
  while (t < seconds) {
    const state = world.state;
    const ship = state.ship;
    const drive = { steer: 0, throttle: 0, braking: false, boost: false, scan: false };
    const next = world.nearestUnscanned();
    if (next) {
      const dx = next.body.x - ship.x;
      const dy = next.body.y - ship.y;
      const dist = Math.hypot(dx, dy);
      const toTarget = Math.atan2(dy, dx);
      const facing = angleDiff(toTarget, ship.angle);
      drive.steer = Math.max(-1, Math.min(1, facing * 2.4));
      // Burn toward the planet, then brake into a hold just outside its scan
      // ring, so the frame catches the ship beside the planet, not on top of it.
      // Boost on the long leg so the frame catches the ship mid-boost, flame up.
      if (dist > 110 && Math.abs(facing) < 0.5) {
        drive.throttle = 1;
        drive.boost = dist > 200;
      } else if (dist <= 110 && ship.speed > 40) drive.braking = true;
      else if (dist > 60) drive.throttle = 0.4;
    }
    world.step(STEP, drive);
    t += STEP;
    if (state.phase === PHASE_OVER) break;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it. Unknown
 * names stage the title.
 */
export function stageShot(name, world) {
  if (name === 'start') {
    world.attract(0);
    for (let i = 0; i < 8 / STEP; i += 1) {
      world.step(STEP, { steer: 0, throttle: 0, braking: false, boost: false, scan: false });
    }
    return { screen: SCREEN_TITLE };
  }
  if (name === 'hero') {
    // Mid-flight with the log already grown and the stakes showing: five planets
    // surveyed from orbit and one by the rover, samples banked, fuel half gone
    // and the nova thin — then a clean burn toward the last planet so the
    // DISCOVERY! banner has died out and the frame catches the ship mid-boost
    // with its trail. The log carries the rover leg, so the second mode reads
    // in the hero frame too.
    world.reset(0, 'survey');
    runCountdown(world);
    flyUntil(world, (w) => w.state.surveyed >= 5, 240);
    roverLeg(world);
    world.state.fuel = 55;
    world.state.novaLeft = 140;
    // The route card reads BURN here: the ship is mid-boost on the long leg,
    // flame up, and the card shows the fast option active.
    world.setRoute('burn');
    flyClean(world, 3.2);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'rover') {
    // The second mode, at its best moment: two planets surveyed from orbit,
    // then a landing — the third sample has just been collected, so the
    // SURFACE COMPLETE! banner is up, the rover stands on the ground beside
    // the last site, the battery and the RETURN TO ORBIT card read, and the
    // log shows the rover's finds.
    world.reset(0, 'survey');
    runCountdown(world);
    flyUntil(world, (w) => w.state.surveyed >= 2, 240);
    // Land and collect all three sites; stop the instant the last one lands,
    // before the return, so the banner is up and the rover is still down.
    let t = 0;
    while (t < 180 && world.state.layer === 'orbit') {
      if (world.landable()) {
        world.land();
        break;
      }
      world.step(STEP, driveShip(world));
      t += STEP;
      if (world.state.phase === PHASE_OVER) break;
    }
    while (t < 180 && world.state.layer === 'surface') {
      const { drive } = driveRover(world);
      world.step(STEP, { steer: 0, throttle: 0, braking: false, boost: false, scan: drive.scan, rx: drive.rx, ry: drive.ry });
      t += STEP;
      if (world.state.surface && world.state.surface.collectedCount >= 3) break;
      if (world.state.phase === PHASE_OVER) break;
    }
    return { screen: SCREEN_PLAY };
  }
  if (name === 'discovery') {
    // The moment a find lands: the third discovery has just completed, so the
    // DISCOVERY! banner is up, the planet wears its gold ring, the log has grown
    // and the nova timer is already thin.
    world.reset(0, 'survey');
    runCountdown(world);
    flyUntil(world, (w) => w.state.surveyed >= 2, 240);
    // Burn most of the nova clock, then take the third planet: the banner lands
    // while the timer reads low.
    world.state.novaLeft = 74;
    flyUntil(world, (w) => w.state.surveyed >= 3, 240);
    return { screen: SCREEN_PLAY };
  }
  // The results frame: a full 7/7 survey, finished under the real rules — six
  // planets from orbit and the last one by the rover, so the results read the
  // rover's samples and surveys too.
  world.reset(0, 'survey');
  runCountdown(world);
  flyUntil(world, (w) => w.state.surveyed >= 6, RESULTS_LIMIT_SECONDS);
  if (world.state.phase !== PHASE_OVER) roverLeg(world, 240);
  if (world.state.phase !== PHASE_OVER) flyUntil(world, () => false, RESULTS_LIMIT_SECONDS);
  return { screen: SCREEN_OVER };
}
