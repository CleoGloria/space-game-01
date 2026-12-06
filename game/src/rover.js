// The surface rover: the game's second mode. From orbit, land on an unscanned
// planet (L) and drive its rover across the surface to collect samples. The
// surface is a top-down field of craters, rocks and sunlight patches, drawn from
// the planet's own colours. Each planet hides three sample sites; collect all
// three and the planet counts as surveyed, the same as an orbit scan — so the
// rover is a second way to finish a survey, not a side trip. The rover runs on
// a battery: driving drains it, standing in sunlight recharges it, and at zero
// it crawls on emergency power, so it can always limp back to a sun patch. Q (or
// the RETURN card) lifts back to orbit; the nova clock keeps running down there.

import { ROVER } from './config.js';

/** Names a surface sample can carry; a planet's three are drawn from this pool. */
const SITE_NAMES = [
  'Core Sample',
  'Ice Shard',
  'Relic Fragment',
  'Dust Vial',
  'Crystal Shard',
  'Fossil Plate',
];

function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/**
 * Build one planet's surface from the world's seeded random stream, so the same
 * seed always builds the same ground. The lander sits left of centre; the three
 * sample sites spread across the middle band (clear of the HUD strips top and
 * bottom); rocks and craters scatter between them; three sunlight patches are
 * the battery's only recharge.
 */
export function createSurface(random, planet) {
  const lander = { x: 190, y: 360 };
  const sites = [];
  const picked = [...SITE_NAMES];
  for (let i = 0; i < ROVER.sites; i += 1) {
    const slot = Math.floor(random() * picked.length);
    const name = picked.splice(slot, 1)[0];
    // Spread the sites across the field: one left-mid, one centre, one right,
    // each jittered so no two visits share a layout.
    const baseX = 480 + i * 330;
    const x = Math.min(1180, Math.max(320, baseX + (random() - 0.5) * 220));
    const y = Math.min(600, Math.max(150, 200 + random() * 320));
    sites.push({ x, y, name, collected: false });
  }
  const craters = [];
  for (let i = 0; i < 9; i += 1) {
    craters.push({
      x: 120 + random() * 1040,
      y: 140 + random() * 460,
      r: 18 + random() * 28,
    });
  }
  const rocks = [];
  let guard = 0;
  while (rocks.length < 12 && guard < 200) {
    guard += 1;
    const x = 120 + random() * 1040;
    const y = 140 + random() * 460;
    const r = 10 + random() * 12;
    // Keep the lander pad and the sample sites clear of rock.
    if (Math.hypot(x - lander.x, y - lander.y) < 90) continue;
    if (sites.some((s) => Math.hypot(x - s.x, y - s.y) < 70)) continue;
    rocks.push({ x, y, r });
  }
  const sun = [];
  for (let i = 0; i < 3; i += 1) {
    sun.push({
      x: 320 + i * 340 + (random() - 0.5) * 120,
      y: 200 + random() * 300,
      rx: 95 + random() * 40,
      ry: 55 + random() * 20,
    });
  }
  return {
    planetName: planet.name,
    planetColor: planet.color,
    planetDark: planet.dark,
    lander,
    sites,
    craters,
    rocks,
    sun,
    rover: createRover(lander.x, lander.y + 46),
    collecting: null, // { site, progress } while E is held on a site
    collectedCount: 0,
  };
}

/** A fresh rover, parked just below the lander, nose up. */
export function createRover(x, y) {
  return {
    x,
    y,
    angle: -Math.PI / 2,
    vx: 0,
    vy: 0,
    speed: 0,
    moving: false,
    battery: ROVER.batteryMax,
    trail: [],
  };
}

/**
 * One fixed step of driving. `drive` is { rx: -1..1, ry: -1..1 } from the arrow
 * keys; the rover accelerates toward the pushed direction, drag bleeds speed
 * off, and rocks push it back out. At zero battery it crawls at emergency
 * speed, so it is never stranded. Returns the battery the step burned.
 */
export function stepRover(rover, drive, surface, dt) {
  const dead = rover.battery <= 0;
  const cap = dead ? ROVER.crawlSpeed : ROVER.maxSpeed;
  const push = Math.hypot(drive.rx, drive.ry);
  rover.moving = push > 0;
  let burned = 0;
  if (push > 0) {
    const nx = drive.rx / push;
    const ny = drive.ry / push;
    rover.vx += nx * ROVER.accel * dt;
    rover.vy += ny * ROVER.accel * dt;
    if (!dead) burned += ROVER.driveDrain * dt;
  }
  const decay = Math.exp(-ROVER.drag * dt);
  rover.vx *= decay;
  rover.vy *= decay;
  const sp = Math.hypot(rover.vx, rover.vy);
  if (sp > cap) {
    rover.vx = (rover.vx / sp) * cap;
    rover.vy = (rover.vy / sp) * cap;
  }
  rover.x += rover.vx * dt;
  rover.y += rover.vy * dt;
  // The surface is the whole field: bounce softly off its edge instead of leaving.
  const margin = 30;
  if (rover.x < margin) { rover.x = margin; rover.vx = Math.abs(rover.vx) * 0.5; }
  if (rover.x > 1280 - margin) { rover.x = 1280 - margin; rover.vx = -Math.abs(rover.vx) * 0.5; }
  if (rover.y < margin) { rover.y = margin; rover.vy = Math.abs(rover.vy) * 0.5; }
  if (rover.y > 720 - margin) { rover.y = 720 - margin; rover.vy = -Math.abs(rover.vy) * 0.5; }
  // Rocks are solid: push the rover back out of any it drove into.
  for (const rock of surface.rocks) {
    const dx = rover.x - rock.x;
    const dy = rover.y - rock.y;
    const d = Math.hypot(dx, dy);
    const min = rock.r + ROVER.radius;
    if (d < min && d > 0.001) {
      rover.x = rock.x + (dx / d) * min;
      rover.y = rock.y + (dy / d) * min;
      // Kill the into-rock part of the velocity so it slides along, not through.
      const vn = (rover.vx * dx + rover.vy * dy) / d;
      if (vn < 0) {
        rover.vx -= (vn * dx) / d;
        rover.vy -= (vn * dy) / d;
      }
    }
  }
  rover.speed = Math.hypot(rover.vx, rover.vy);
  if (rover.speed > 8) rover.angle = Math.atan2(rover.vy, rover.vx);
  rover.trail.push({ x: rover.x, y: rover.y });
  if (rover.trail.length > 30) rover.trail.shift();
  return burned;
}

/** The nearest uncollected site within collection reach, if any. */
export function siteNear(rover, surface) {
  let bestSite = null;
  let bestDist = Infinity;
  for (const site of surface.sites) {
    if (site.collected) continue;
    const d = Math.hypot(rover.x - site.x, rover.y - site.y);
    if (d < bestDist) { bestDist = d; bestSite = site; }
  }
  if (bestSite && bestDist <= ROVER.collectRange) return bestSite;
  return null;
}

/** Whether the rover stands in a sunlight patch (the battery's recharge). */
export function inSunlight(rover, surface) {
  for (const patch of surface.sun) {
    const dx = (rover.x - patch.x) / patch.rx;
    const dy = (rover.y - patch.y) / patch.ry;
    if (dx * dx + dy * dy <= 1) return true;
  }
  return false;
}

/**
 * The surface autopilot: the same pilot the sim test and the screenshot scenes
 * use. It drives to the nearest uncollected site, holds E to collect it, and
 * when every site is collected it asks to return to orbit. It never needs
 * battery it does not have: a low battery detours to the nearest sunlight patch
 * first. Returns { drive, wantReturn }.
 */
export function driveRover(world) {
  const surface = world.state.surface;
  const rover = surface.rover;
  const drive = { rx: 0, ry: 0, scan: false };
  const left = surface.sites.filter((s) => !s.collected);
  if (left.length === 0) return { drive, wantReturn: true };

  // Battery thin and not already in the sun: drive to the nearest patch first.
  if (rover.battery < 30 && !inSunlight(rover, surface)) {
    let patch = null;
    let best = Infinity;
    for (const p of surface.sun) {
      const d = Math.hypot(p.x - rover.x, p.y - rover.y);
      if (d < best) { best = d; patch = p; }
    }
    if (patch) {
      const toPatch = Math.atan2(patch.y - rover.y, patch.x - rover.x);
      drive.rx = Math.cos(toPatch);
      drive.ry = Math.sin(toPatch);
      if (Math.hypot(patch.x - rover.x, patch.y - rover.y) < 40) {
        drive.rx = 0;
        drive.ry = 0;
      }
      return { drive, wantReturn: false };
    }
  }

  // Hold a collection that is already running: stay still on the site.
  if (surface.collecting) {
    drive.scan = true;
    return { drive, wantReturn: false };
  }

  let target = null;
  let best = Infinity;
  for (const s of left) {
    const d = Math.hypot(s.x - rover.x, s.y - rover.y);
    if (d < best) { best = d; target = s; }
  }
  if (!target) return { drive, wantReturn: true };
  const dist = Math.hypot(target.x - rover.x, target.y - rover.y);
  if (dist <= ROVER.collectRange && rover.speed < 40) {
    drive.scan = true;
    return { drive, wantReturn: false };
  }
  // Drive to the site; brake into a stop beside it instead of overshooting.
  const toSite = Math.atan2(target.y - rover.y, target.x - rover.x);
  const want = angleDiff(toSite, rover.angle);
  const speed = rover.speed;
  if (dist > 120 || speed < 60) {
    drive.rx = Math.cos(toSite);
    drive.ry = Math.sin(toSite);
  } else if (dist <= 120 && speed > 50) {
    // Close and fast: push back against the motion to brake.
    drive.rx = -rover.vx / speed;
    drive.ry = -rover.vy / speed;
  } else {
    drive.rx = Math.cos(toSite) * 0.4;
    drive.ry = Math.sin(toSite) * 0.4;
  }
  void want;
  return { drive, wantReturn: false };
}
