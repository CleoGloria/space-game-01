// Everything the eye sees: the star system, the ship, the HUD and the screens.
// One canvas, one logical field of 1280x720, scaled to the window. The HUD is laid
// out to stay readable when the frame is shrunk to ~400px wide: FUEL big top-left,
// the nova timer under it, SAMPLES and SURVEYED big top-right, the objective
// top-centre, the discovery log bottom-left and a minimap bottom-right.

import { FIELD, FONT, ORBIT_SCALE, PALETTE, ROUTE, ROVER, STAR } from './config.js';
import { SYSTEMS } from './systems.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function fmtTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let scale = 1;
  let ox = 0;
  let oy = 0;
  let buttons = { systems: [], modes: [], start: null, again: null, title: null, route: null, land: null, returnBtn: null };

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));
    scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    ox = (canvas.width - FIELD.width * scale) / 2;
    oy = (canvas.height - FIELD.height * scale) / 2;
  }

  function begin() {
    resize();
    ctx.setTransform(scale, 0, 0, scale, ox, oy);
  }

  function text(str, x, y, size, color, align = 'left', weight = 600) {
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(str, x, y);
  }

  // A label with a dark pill behind it: the name stays readable over the star's
  // glow, a planet's ring or a route line crossing behind it.
  function pillText(str, x, y, size, color, align = 'center', weight = 700) {
    ctx.font = `${weight} ${size}px ${FONT}`;
    const w = ctx.measureText(str).width;
    const left = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
    ctx.fillStyle = 'rgba(5,7,15,0.78)';
    ctx.beginPath();
    ctx.roundRect(left - 6, y - size - 4, w + 12, size + 8, 6);
    ctx.fill();
    text(str, x, y, size, color, align, weight);
  }

  function panel(x, y, w, h, fill = PALETTE.panel, edge = PALETTE.panelEdge) {
    ctx.fillStyle = fill;
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 10);
    ctx.fill();
    ctx.stroke();
  }

  function wrapLines(str, maxChars) {
    const words = str.split(' ');
    const lines = [''];
    for (const w of words) {
      if ((lines[lines.length - 1] + ' ' + w).trim().length > maxChars) lines.push(w);
      else lines[lines.length - 1] = `${lines[lines.length - 1]} ${w}`.trim();
    }
    return lines;
  }

  function drawStarfield(state) {
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const n of state.nebulae) {
      const hue = ['#1a2a4a', '#2a1a3a', '#0f2a2a', '#3a1a2a'][Math.floor(n.hue * 4) % 4];
      const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
      g.addColorStop(0, hue);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = g;
      ctx.fillRect(n.x - n.r, n.y - n.r, n.r * 2, n.r * 2);
      ctx.globalAlpha = 1;
    }
    for (const s of state.stars) {
      const tw = 0.5 + 0.5 * Math.sin(state.time * 1.5 + s.tw);
      ctx.globalAlpha = 0.35 + 0.65 * tw;
      ctx.fillStyle = '#dfe8ff';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawStar(state) {
    const sys = state.system;
    const swell = 1 + 0.06 * Math.sin(state.time * 0.6);
    const r = 46 * swell;
    const glow = ctx.createRadialGradient(STAR.x, STAR.y, 0, STAR.x, STAR.y, 150);
    glow.addColorStop(0, sys.starGlow);
    glow.addColorStop(0.35, sys.starColor);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(STAR.x, STAR.y, 150, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    const core = ctx.createRadialGradient(STAR.x - 10, STAR.y - 12, 4, STAR.x, STAR.y, r);
    core.addColorStop(0, '#fff6e0');
    core.addColorStop(0.55, sys.starColor);
    core.addColorStop(1, '#7a1e08');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(STAR.x, STAR.y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // The star's name, drawn in the labels pass so no planet ever covers it.
  // Just the name — "dying star" is already the whole game's premise.
  function drawStarLabel(state) {
    const sys = state.system;
    const r = 46 * (1 + 0.06 * Math.sin(state.time * 0.6));
    pillText(sys.star, STAR.x, STAR.y + r + 20, 13, PALETTE.muted, 'center', 500);
  }

  function drawOrbitRings(state) {
    ctx.strokeStyle = 'rgba(180,200,255,0.10)';
    ctx.lineWidth = 1;
    for (const p of state.system.planets) {
      ctx.beginPath();
      ctx.ellipse(STAR.x, STAR.y, p.orbit * ORBIT_SCALE, p.orbit * ORBIT_SCALE * 0.92, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function drawPlanet(p, state) {
    const g = ctx.createRadialGradient(p.x - p.radius * 0.35, p.y - p.radius * 0.4, 2, p.x, p.y, p.radius);
    g.addColorStop(0, p.color);
    g.addColorStop(1, p.dark);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
    // Surface marks: fixed blotches from the planet's own angle, so they never jump.
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    for (let i = 0; i < 3; i += 1) {
      const a = p.angle * 7 + i * 2.1;
      const bx = p.x + Math.cos(a) * p.radius * 0.45;
      const by = p.y + Math.sin(a) * p.radius * 0.45;
      ctx.beginPath();
      ctx.arc(bx, by, p.radius * 0.22, 0, Math.PI * 2);
      ctx.fill();
    }
    if (p.ring) {
      ctx.strokeStyle = p.ringColor;
      ctx.globalAlpha = 0.75;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.radius * 1.7, p.radius * 0.5, -0.4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    if (p.scanned) {
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius + 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = PALETTE.gold;
      ctx.beginPath();
      ctx.arc(p.x + p.radius * 0.8, p.y - p.radius * 0.8, 8, 0, Math.PI * 2);
      ctx.fill();
      text('✓', p.x + p.radius * 0.8, p.y - p.radius * 0.8 + 4.5, 11, '#10130f', 'center', 800);
    }
  }

  // A planet's name, drawn in the labels pass so a later planet's body can
  // never cover it.
  function drawPlanetLabel(p) {
    pillText(p.name, p.x, p.y - p.radius - 8, 14, p.scanned ? PALETTE.gold : PALETTE.text, 'center', 700);
  }

  function drawAnomaly(a, state) {
    ctx.save();
    ctx.translate(a.x, a.y);
    if (a.kind === 'derelict') {
      ctx.fillStyle = '#c8ccd8';
      ctx.fillRect(-11, -4, 22, 8);
      ctx.fillRect(-4, -9, 8, 5);
      ctx.strokeStyle = '#c8ccd8';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, -9);
      ctx.lineTo(0, -16);
      ctx.stroke();
      ctx.fillStyle = '#ff5a4e';
      ctx.beginPath();
      ctx.arc(0, -16, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (a.kind === 'asteroids') {
      ctx.fillStyle = a.color;
      const spots = [[-9, 3], [2, -7], [9, 5], [-3, 9], [6, -1]];
      for (const [sx, sy] of spots) {
        ctx.beginPath();
        ctx.arc(sx, sy, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (a.kind === 'comet') {
      const tail = ctx.createLinearGradient(-34, 0, 0, 0);
      tail.addColorStop(0, 'rgba(159,224,232,0)');
      tail.addColorStop(1, 'rgba(159,224,232,0.8)');
      ctx.strokeStyle = tail;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-34, 0);
      ctx.lineTo(0, 0);
      ctx.stroke();
      ctx.fillStyle = '#e8fbff';
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fill();
    } else if (a.kind === 'storm') {
      ctx.strokeStyle = a.color;
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i += 1) {
        ctx.globalAlpha = 0.9 - i * 0.25;
        ctx.beginPath();
        ctx.arc(0, 0, 5 + i * 4, state.time * 2 + i, state.time * 2 + i + 4.2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else {
      const pulse = 1 + 0.15 * Math.sin(state.time * 3);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = PALETTE.gold;
      const s = 8 * pulse;
      ctx.fillRect(-s / 2, -s / 2, s, s);
    }
    ctx.restore();
  }

  // An anomaly's name, drawn in the labels pass so a later body's drawing can
  // never cover it.
  function drawAnomalyLabel(a) {
    if (!a.scanned) pillText(a.name, a.x, a.y + a.radius + 14, 12, PALETTE.muted, 'center', 500);
    else pillText(`✓ ${a.name}`, a.x, a.y + a.radius + 14, 12, PALETTE.gold, 'center', 600);
  }

  function drawRoute(state) {
    if (state.route.length < 1) return;
    ctx.strokeStyle = PALETTE.route;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(STAR.x, STAR.y + 95);
    for (const p of state.route) ctx.lineTo(p.x, p.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
  }

  function drawShip(state) {
    const ship = state.ship;
    // Thrust trail: the drift you can see — long and bright so the ship's path
    // reads even when the frame is shrunk.
    if (ship.trail.length > 1) {
      for (let i = 1; i < ship.trail.length; i += 1) {
        ctx.strokeStyle = `rgba(142,241,255,${(i / ship.trail.length) * 0.7})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(ship.trail[i - 1].x, ship.trail[i - 1].y);
        ctx.lineTo(ship.trail[i].x, ship.trail[i].y);
        ctx.stroke();
      }
    }
    // Soft glow around the ship so it never drowns in the star's glow.
    const glow = ctx.createRadialGradient(ship.x, ship.y, 0, ship.x, ship.y, 34);
    glow.addColorStop(0, 'rgba(142,241,255,0.28)');
    glow.addColorStop(1, 'rgba(142,241,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(ship.x, ship.y, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(ship.x, ship.y);
    ctx.rotate(ship.angle);
    // Drawn 2.0x its collision size so the ship reads at a glance, even when the
    // frame is shrunk: a bright silhouette, a flame and a trail.
    ctx.scale(2.0, 2.0);
    if (ship.thrusting) {
      const flick = ship.boosting ? 26 + Math.random() * 10 : 14 + Math.random() * 8;
      const flame = ctx.createLinearGradient(-10, 0, -10 - flick, 0);
      flame.addColorStop(0, '#ffd27a');
      flame.addColorStop(1, 'rgba(255,90,60,0)');
      ctx.fillStyle = flame;
      ctx.beginPath();
      ctx.moveTo(-10, -5);
      ctx.lineTo(-10 - flick, 0);
      ctx.lineTo(-10, 5);
      ctx.closePath();
      ctx.fill();
    }
    // Shuttle silhouette: bright nose, swept wings, cockpit dot.
    ctx.fillStyle = PALETTE.ship;
    ctx.beginPath();
    ctx.moveTo(17, 0);
    ctx.lineTo(-11, -10);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-11, 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0b1220';
    ctx.beginPath();
    ctx.arc(6, 0, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawScan(state, world) {
    const scan = state.scanning;
    if (!scan) return;
    const b = scan.body;
    ctx.strokeStyle = PALETTE.scanRing;
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius + SCAN_RANGE_RING, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    // Progress ring around the body.
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius + 12, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * scan.progress);
    ctx.stroke();
    pillText(`SCANNING ${Math.floor(scan.progress * 100)}%`, b.x, b.y + b.radius + 30, 14, PALETTE.scanRing, 'center', 800);
  }

  const SCAN_RANGE_RING = 62;

  // ---- The surface rover mode: ground, sites, lander, rover ----

  function drawSurface(state, world) {
    const surface = state.surface;
    const rover = surface.rover;
    // Ground: the planet's own dark, deepened toward the edges.
    const ground = ctx.createRadialGradient(640, 360, 60, 640, 360, 760);
    ground.addColorStop(0, surface.planetDark);
    ground.addColorStop(1, '#05070f');
    ctx.fillStyle = ground;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Sunlight patches: the battery's recharge, bright and unmistakable.
    for (const patch of surface.sun) {
      const g = ctx.createRadialGradient(patch.x, patch.y, 0, patch.x, patch.y, patch.rx);
      g.addColorStop(0, 'rgba(242,201,76,0.34)');
      g.addColorStop(1, 'rgba(242,201,76,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(patch.x, patch.y, patch.rx, patch.ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Craters: dark bowls with a lit rim.
    for (const c of surface.craters) {
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(238,243,255,0.18)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.r, Math.PI * 1.1, Math.PI * 1.7);
      ctx.stroke();
    }
    // Rocks: solid, grey, the rover slides around them.
    for (const rock of surface.rocks) {
      ctx.fillStyle = '#5a6272';
      ctx.beginPath();
      ctx.arc(rock.x, rock.y, rock.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(238,243,255,0.25)';
      ctx.beginPath();
      ctx.arc(rock.x - rock.r * 0.3, rock.y - rock.r * 0.35, rock.r * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
    // The lander: a pad with legs and a blinking beacon — home base.
    const lander = surface.lander;
    ctx.strokeStyle = '#c8ccd8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(lander.x - 22, lander.y + 14);
    ctx.lineTo(lander.x - 12, lander.y - 6);
    ctx.moveTo(lander.x + 22, lander.y + 14);
    ctx.lineTo(lander.x + 12, lander.y - 6);
    ctx.stroke();
    ctx.fillStyle = '#8a94a8';
    ctx.beginPath();
    ctx.ellipse(lander.x, lander.y, 24, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    const blink = 0.5 + 0.5 * Math.sin(state.time * 4);
    ctx.fillStyle = `rgba(255,90,78,${0.4 + 0.6 * blink})`;
    ctx.beginPath();
    ctx.arc(lander.x, lander.y - 14, 4, 0, Math.PI * 2);
    ctx.fill();
    pillText('LANDER', lander.x, lander.y + 34, 12, PALETTE.muted, 'center', 600);
    // Sample sites: gold diamonds, checked when collected.
    for (const site of surface.sites) {
      ctx.save();
      ctx.translate(site.x, site.y);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = site.collected ? 'rgba(88,201,107,0.9)' : PALETTE.gold;
      const s = site.collected ? 8 : 10 + 2 * Math.sin(state.time * 3);
      ctx.fillRect(-s / 2, -s / 2, s, s);
      ctx.restore();
      if (site.collected) {
        text('✓', site.x, site.y + 4, 12, '#10130f', 'center', 800);
      } else {
        pillText(site.name, site.x, site.y - 22, 13, PALETTE.text, 'center', 700);
      }
    }
    // The collection drill: a progress ring around the site being worked.
    if (surface.collecting) {
      const site = surface.collecting.site;
      ctx.strokeStyle = PALETTE.scanRing;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(site.x, site.y, 26, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * surface.collecting.progress);
      ctx.stroke();
      pillText(`COLLECTING ${Math.floor(surface.collecting.progress * 100)}%`, site.x, site.y + 40, 13, PALETTE.scanRing, 'center', 800);
    }
    // Sunlight labels, one per patch.
    for (const patch of surface.sun) {
      pillText('SUNLIGHT', patch.x, patch.y - patch.ry - 6, 11, PALETTE.gold, 'center', 600);
    }
    // Rover trail, then the rover itself: a bright six-wheel buggy, big enough
    // to read at a glance, with a headlight cone ahead of it.
    if (rover.trail.length > 1) {
      for (let i = 1; i < rover.trail.length; i += 1) {
        ctx.strokeStyle = `rgba(110,231,200,${(i / rover.trail.length) * 0.6})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(rover.trail[i - 1].x, rover.trail[i - 1].y);
        ctx.lineTo(rover.trail[i].x, rover.trail[i].y);
        ctx.stroke();
      }
    }
    const glow = ctx.createRadialGradient(rover.x, rover.y, 0, rover.x, rover.y, 36);
    glow.addColorStop(0, 'rgba(110,231,200,0.30)');
    glow.addColorStop(1, 'rgba(110,231,200,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(rover.x, rover.y, 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(rover.x, rover.y);
    ctx.rotate(rover.angle);
    ctx.fillStyle = 'rgba(255,240,180,0.16)';
    ctx.beginPath();
    ctx.moveTo(14, -8);
    ctx.lineTo(58, -22);
    ctx.lineTo(58, 22);
    ctx.lineTo(14, 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1c2438';
    for (const wy of [-13, 0, 13]) {
      ctx.beginPath();
      ctx.arc(-2, wy, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.samples;
    ctx.beginPath();
    ctx.roundRect(-14, -11, 30, 22, 5);
    ctx.fill();
    ctx.fillStyle = '#0b1220';
    ctx.beginPath();
    ctx.arc(8, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd27a';
    ctx.fillRect(16, -3, 4, 6);
    ctx.restore();
    pillText('ROVER', rover.x, rover.y - 28, 12, PALETTE.samples, 'center', 700);
  }

  function drawSurfaceHud(state, world) {
    const surface = state.surface;
    const rover = surface.rover;
    // Top-left: ship FUEL small, rover BATTERY big — the battery is the fuel
    // down here, so it gets the big number.
    panel(18, 14, 250, 92, 'rgba(11,18,32,0.82)');
    text('FUEL', 30, 32, 12, PALETTE.muted, 'left', 700);
    text(`${Math.round(state.fuel)}`, 96, 32, 15, PALETTE.text, 'left', 700);
    text('BATTERY', 30, 56, 14, PALETTE.muted, 'left', 700);
    const batW = 150;
    ctx.fillStyle = '#1c2438';
    ctx.fillRect(96, 44, batW, 14);
    ctx.fillStyle = rover.battery > 25 ? PALETTE.samples : PALETTE.danger;
    ctx.fillRect(96, 44, batW * (rover.battery / 100), 14);
    text(`${Math.round(rover.battery)}`, 30, 86, 24, rover.battery > 25 ? PALETTE.text : PALETTE.danger, 'left', 800);
    text('/ 100', 76, 86, 14, PALETTE.muted, 'left', 600);
    if (rover.battery <= 25) text('LOW BATTERY — find sunlight', 30, 104, 12, PALETTE.danger, 'left', 700);
    else if (state.mode === 'survey') text(`NOVA IN ${fmtTime(state.novaLeft)}`, 30, 104, 13, state.novaLeft <= 60 ? PALETTE.danger : PALETTE.text, 'left', 800);
    else text('FREE DRIFT — no nova', 30, 104, 13, PALETTE.samples, 'left', 700);

    // Top-right: SAMPLES big, SURVEYED under it — same as orbit.
    panel(1012, 14, 250, 92, 'rgba(11,18,32,0.82)');
    text('SAMPLES', 1024, 40, 15, PALETTE.muted, 'left', 700);
    text(`${state.samples}`, 1024, 66, 30, PALETTE.samples, 'left', 800);
    text(`SURVEYED ${state.surveyed}/7`, 1150, 40, 15, PALETTE.text, 'left', 700);
    text(`ROVER ${state.roverSamples}`, 1150, 66, 15, PALETTE.samples, 'left', 600);

    // Top-centre: surface name + samples left to collect.
    pillText(`SURFACE — ${surface.planetName}`, 640, 34, 20, PALETTE.text, 'center', 800);
    pillText(`Collect samples ${surface.collectedCount}/${ROVER.sites} — E to drill`, 640, 58, 15, PALETTE.gold, 'center', 600);

    // Bottom-left: discovery log, last 3 lines — same as orbit.
    panel(18, 606, 520, 96, 'rgba(11,18,32,0.82)');
    text('DISCOVERY LOG', 30, 628, 13, PALETTE.muted, 'left', 700);
    const lines = state.log.length > 0 ? state.log : ['No discoveries yet — drive to a gold site and hold E.'];
    lines.forEach((line, i) => {
      text(line, 30, 652 + i * 18, 14, i === lines.length - 1 ? PALETTE.text : PALETTE.muted, 'left', i === lines.length - 1 ? 700 : 500);
    });

    // Bottom-right: surface map — sun patches, sites, lander, rover.
    const mw = 170;
    const mh = 100;
    const mx = 1280 - 18 - mw;
    const my = 720 - 18 - mh;
    panel(mx - 8, my - 8, mw + 16, mh + 16, 'rgba(11,18,32,0.82)');
    const kx = mw / 1280;
    const ky = mh / 720;
    for (const patch of surface.sun) {
      ctx.fillStyle = 'rgba(242,201,76,0.5)';
      ctx.beginPath();
      ctx.ellipse(mx + patch.x * kx, my + patch.y * ky, 8, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#c8ccd8';
    ctx.fillRect(mx + surface.lander.x * kx - 3, my + surface.lander.y * ky - 3, 6, 6);
    for (const site of surface.sites) {
      ctx.fillStyle = site.collected ? PALETTE.ok : PALETTE.gold;
      ctx.beginPath();
      ctx.arc(mx + site.x * kx, my + site.y * ky, site.collected ? 3 : 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(mx + rover.x * kx, my + rover.y * ky, 4, 0, Math.PI * 2);
    ctx.fill();

    // Rules, one line, bottom centre.
    text('Drive the rover: sunlight recharges the battery, gold sites pay samples.', 640, 712, 13, PALETTE.muted, 'center', 500);

    // RETURN card, bottom centre: the way back to orbit, with its cost.
    const rx = 556;
    const ry = 606;
    const rw = 520;
    const rh = 96;
    panel(rx, ry, rw, rh, 'rgba(11,18,32,0.82)');
    buttons.returnBtn = { x: rx, y: ry, w: rw, h: rh };
    text(`RETURN TO ORBIT — ${surface.planetName}`, rx + 14, ry + 24, 15, PALETTE.muted, 'left', 700);
    text(surface.collectedCount >= ROVER.sites
      ? `All ${ROVER.sites} samples secured — this planet is surveyed`
      : `${surface.collectedCount}/${ROVER.sites} samples — samples kept, planet not surveyed yet`, rx + 14, ry + 50, 14, surface.collectedCount >= ROVER.sites ? PALETTE.gold : PALETTE.text, 'left', 600);
    text('Q or click to lift off — costs 5 fuel.', rx + rw / 2, ry + rh - 6, 11, PALETTE.muted, 'center', 500);
  }

  function drawHud(state, world) {
    // On the surface the rover HUD replaces the orbit HUD.
    if (state.layer === 'surface' && state.surface) {
      drawSurfaceHud(state, world);
      return;
    }
    // Top-left: FUEL big, nova timer under it.
    panel(18, 14, 250, 92, 'rgba(11,18,32,0.82)');
    text('FUEL', 30, 34, 14, PALETTE.muted, 'left', 700);
    const fuelW = 150;
    ctx.fillStyle = '#1c2438';
    ctx.fillRect(96, 20, fuelW, 14);
    ctx.fillStyle = state.fuel > 25 ? PALETTE.fuel : PALETTE.danger;
    ctx.fillRect(96, 20, fuelW * (state.fuel / 100), 14);
    text(`${Math.round(state.fuel)}`, 30, 62, 24, state.fuel > 25 ? PALETTE.text : PALETTE.danger, 'left', 800);
    text('/ 100', 76, 62, 14, PALETTE.muted, 'left', 600);
    if (state.mode === 'survey') {
      const urgent = state.novaLeft <= 60;
      text(`NOVA IN ${fmtTime(state.novaLeft)}`, 30, 90, urgent ? 21 : 18, urgent ? PALETTE.danger : PALETTE.text, 'left', 800);
    } else {
      text('FREE DRIFT — no nova', 30, 90, 16, PALETTE.samples, 'left', 700);
    }

    // Top-right: SAMPLES big, SURVEYED under it.
    panel(1012, 14, 250, 92, 'rgba(11,18,32,0.82)');
    text('SAMPLES', 1024, 40, 15, PALETTE.muted, 'left', 700);
    text(`${state.samples}`, 1024, 66, 30, PALETTE.samples, 'left', 800);
    text(`SURVEYED ${state.surveyed}/7`, 1150, 40, 15, PALETTE.text, 'left', 700);
    text(`ANOMALIES ${state.anomaliesFound}/5`, 1150, 66, 15, PALETTE.muted, 'left', 600);

    // Top-centre: system name + current objective, each on its own pill so
    // they stay readable even when a planet's orbit carries it behind them.
    const next = world.nearestUnscanned();
    pillText(state.system.name, 640, 34, 20, PALETTE.text, 'center', 800);
    pillText(next ? `Objective: scan ${next.body.name}` : 'All planets surveyed', 640, 58, 15, PALETTE.gold, 'center', 600);

    // LAND pill: in scan range of an unscanned planet, the rover can go down.
    const landable = world.landable();
    if (landable) {
      const label = `LAND ON ${landable.name} — press L (5 fuel)`;
      ctx.font = `700 14px ${FONT}`;
      const w = ctx.measureText(label).width;
      const lx = 640 - w / 2 - 10;
      const ly = 66;
      ctx.fillStyle = 'rgba(16,36,26,0.88)';
      ctx.strokeStyle = PALETTE.samples;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(lx, ly, w + 20, 26, 8);
      ctx.fill();
      ctx.stroke();
      text(label, 640, ly + 18, 14, PALETTE.samples, 'center', 700);
      buttons.land = { x: lx, y: ly, w: w + 20, h: 26 };
    } else {
      buttons.land = null;
    }

    // Bottom-left: discovery log, last 3 lines.
    panel(18, 606, 520, 96, 'rgba(11,18,32,0.82)');
    text('DISCOVERY LOG', 30, 628, 13, PALETTE.muted, 'left', 700);
    const lines = state.log.length > 0 ? state.log : ['No discoveries yet — fly to a planet and press E to scan.'];
    lines.forEach((line, i) => {
      text(line, 30, 652 + i * 18, 14, i === lines.length - 1 ? PALETTE.text : PALETTE.muted, 'left', i === lines.length - 1 ? 700 : 500);
    });

    // Bottom-right: minimap of the whole system.
    const mw = 170;
    const mh = 100;
    const mx = 1280 - 18 - mw;
    const my = 720 - 18 - mh;
    panel(mx - 8, my - 8, mw + 16, mh + 16, 'rgba(11,18,32,0.82)');
    const k = mw / 640;
    const cx = mx + mw / 2;
    const cy = my + mh / 2;
    ctx.fillStyle = state.system.starColor;
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fill();
    for (const p of world.planets()) {
      const px = cx + (p.x - STAR.x) * k;
      const py = cy + (p.y - STAR.y) * k;
      ctx.fillStyle = p.scanned ? p.color : 'rgba(220,228,245,0.85)';
      ctx.beginPath();
      ctx.arc(px, py, p.scanned ? 4.5 : 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx + (state.ship.x - STAR.x) * k, cy + (state.ship.y - STAR.y) * k, 4, 0, Math.PI * 2);
    ctx.fill();

    // Rules, one line, bottom centre.
    text('Scan it before the star dies. Fuel is the bet, discovery pays the next jump.', 640, 712, 13, PALETTE.muted, 'center', 500);

    // ROUTE card, bottom centre: the leg to the next planet, flown one of two
    // ways — BURN (fast, thirsty) or SLINGSHOT (slow, thrifty). The choice is
    // the game's central decision, so it sits in the frame with its costs.
    const nextLeg = world.nearestUnscanned();
    const rx = 556;
    const ry = 606;
    const rw = 520;
    const rh = 96;
    panel(rx, ry, rw, rh, 'rgba(11,18,32,0.82)');
    buttons.route = { x: rx, y: ry, w: rw, h: rh };
    text(nextLeg ? `ROUTE → ${nextLeg.body.name}` : 'ROUTE — all planets surveyed', rx + 14, ry + 22, 14, PALETTE.muted, 'left', 700);
    const burnOn = state.routeMode === 'burn';
    const optW = 240;
    const optH = 50;
    const oy = ry + 30;
    const bx = rx + 14;
    const sx2 = rx + rw - 14 - optW;
    // BURN option.
    panel(bx, oy, optW, optH, burnOn ? '#2a2410' : 'rgba(11,18,32,0.6)', burnOn ? PALETTE.gold : PALETTE.panelEdge);
    text(`BURN ${burnOn ? '●' : '○'}`, bx + 12, oy + 22, 16, burnOn ? PALETTE.gold : PALETTE.text, 'left', 800);
    text('1.5× thrust · 1.4× drain · FAST', bx + 12, oy + 44, 12, PALETTE.muted, 'left', 500);
    // SLINGSHOT option.
    panel(sx2, oy, optW, optH, !burnOn ? '#10241a' : 'rgba(11,18,32,0.6)', !burnOn ? PALETTE.samples : PALETTE.panelEdge);
    text(`SLINGSHOT ${!burnOn ? '●' : '○'}`, sx2 + 12, oy + 22, 16, !burnOn ? PALETTE.samples : PALETTE.text, 'left', 800);
    text('0.65× thrust · 0.4× drain · SLOW', sx2 + 12, oy + 44, 12, PALETTE.muted, 'left', 500);
    text('Q or click to switch — burn spends fuel, slingshot spends nova time.', rx + rw / 2, ry + rh - 4, 11, PALETTE.muted, 'center', 500);
  }

  function drawBanner(state) {
    if (!state.banner) return;
    const alpha = Math.min(1, state.bannerTime / 0.6);
    ctx.globalAlpha = alpha;
    ctx.font = `800 52px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.shadowColor = PALETTE.gold;
    ctx.shadowBlur = 24;
    ctx.fillStyle = state.banner.startsWith('NOVA') ? PALETTE.danger : PALETTE.gold;
    ctx.fillText(state.banner, 640, 240);
    ctx.shadowBlur = 0;
    // A dark pill behind the sub-line so it reads over the star's glow.
    ctx.font = `600 18px ${FONT}`;
    const w = ctx.measureText(state.bannerSub).width;
    ctx.fillStyle = 'rgba(5,7,15,0.72)';
    ctx.beginPath();
    ctx.roundRect(640 - w / 2 - 12, 272 - 18 - 6, w + 24, 18 + 12, 8);
    ctx.fill();
    text(state.bannerSub, 640, 272, 18, PALETTE.text, 'center', 600);
    ctx.globalAlpha = 1;
  }

  function drawTitle(state, best) {
    // `best` is the whole best-survey map (system id -> samples) in the live
    // game, or 0 in a screenshot scene: read it defensively.
    const bestMap = (best && typeof best === 'object') ? best : {};
    const bestHere = bestMap[state.system.id] || 0;
    const charted = SYSTEMS.filter((s) => (bestMap[s.id] || 0) > 0).length;
    ctx.fillStyle = 'rgba(5,7,15,0.85)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    buttons = { systems: [], modes: [], start: null, again: null, title: null, route: null, land: null, returnBtn: null };
    text('NOVA SURVEY', 640, 108, 72, PALETTE.text, 'center', 900);
    text('chart a dying star system before it blows', 640, 142, 22, PALETTE.gold, 'center', 600);
    text('Every scan costs fuel. Every discovery pays the next jump.', 640, 172, 17, PALETTE.muted, 'center', 500);
    text('Arrows / WASD fly · Space boost · E scan · L land the rover · Q route · Down brake · P pause · R restart', 640, 196, 15, PALETTE.muted, 'center', 500);
    text('Two ways to chart a world: scan it from orbit, or land the rover and drill its samples.', 640, 216, 14, PALETTE.samples, 'center', 600);

    // System cards, three across and two down.
    SYSTEMS.forEach((sys, i) => {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const x = 20 + col * 420;
      const y = 228 + row * 128;
      const w = 400;
      const h = 116;
      const selected = state.systemIndex === i;
      const sysBest = bestMap[sys.id] || 0;
      panel(x, y, w, h, selected ? '#16233d' : PALETTE.panel, selected ? PALETTE.gold : PALETTE.panelEdge);
      ctx.fillStyle = sys.starColor;
      ctx.beginPath();
      ctx.arc(x + 28, y + 30, 12, 0, Math.PI * 2);
      ctx.fill();
      text(sys.name, x + 50, y + 36, 22, PALETTE.text, 'left', 800);
      text('7 planets · 5 anomalies · 24 discoveries', x + 20, y + 66, 14, PALETTE.muted, 'left', 500);
      wrapLines(sys.nova, 48).forEach((line, li) => {
        text(line, x + 20, y + 92 + li * 17, 13, PALETTE.muted, 'left', 500);
      });
      if (selected) text('SELECTED', x + w - 20, y + 30, 12, PALETTE.gold, 'right', 800);
      else if (sysBest > 0) text(`✓ SURVEYED · best ${sysBest}`, x + w - 20, y + 30, 12, PALETTE.gold, 'right', 700);
      buttons.systems.push({ x, y, w, h, index: i });
    });

    // Mode buttons.
    const modes = [
      { label: 'SURVEY — nova in 5:00', mode: 'survey' },
      { label: 'FREE DRIFT — no timer', mode: 'drift' },
    ];
    modes.forEach((m, i) => {
      const x = 340 + i * 320;
      const y = 488;
      const w = 300;
      const h = 48;
      const selected = state.mode === m.mode;
      panel(x, y, w, h, selected ? '#16233d' : PALETTE.panel, selected ? PALETTE.gold : PALETTE.panelEdge);
      text(m.label, x + w / 2, y + 31, 16, selected ? PALETTE.gold : PALETTE.text, 'center', 700);
      buttons.modes.push({ x, y, w, h, mode: m.mode });
    });

    // Start button.
    const sx = 490;
    const sy = 556;
    panel(sx, sy, 300, 60, '#1c2f1e', PALETTE.ok);
    text(state.mode === 'survey' ? 'START SURVEY' : 'START FREE DRIFT', 640, sy + 39, 24, PALETTE.ok, 'center', 800);
    buttons.start = { x: sx, y: sy, w: 300, h: 60 };
    text('Click a system, pick a mode, then start — or press Enter.', 640, 640, 14, PALETTE.muted, 'center', 500);
    if (bestHere > 0) text(`Best survey on ${state.system.name}: ${bestHere} samples`, 640, 666, 14, PALETTE.gold, 'center', 600);
    // Progression strip: which systems are charted, which are still uncharted.
    const strip = `CHARTED ${charted}/6 SYSTEMS`;
    ctx.font = `700 13px ${FONT}`;
    const stripW = ctx.measureText(strip).width;
    const dotGap = 24;
    const dotsW = SYSTEMS.length * dotGap;
    const totalW = stripW + 16 + dotsW;
    let dx = 640 - totalW / 2;
    text(strip, dx, 694, 13, PALETTE.muted, 'left', 700);
    dx += stripW + 16;
    SYSTEMS.forEach((sys, i) => {
      const done = (bestMap[sys.id] || 0) > 0;
      ctx.fillStyle = done ? PALETTE.gold : 'rgba(147,163,194,0.45)';
      ctx.beginPath();
      ctx.arc(dx + i * dotGap + 6, 689, 6, 0, Math.PI * 2);
      ctx.fill();
      if (done) text('✓', dx + i * dotGap + 6, 693, 9, '#10130f', 'center', 800);
    });
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(5,7,15,0.7)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    text('PAUSED', 640, 340, 56, PALETTE.text, 'center', 900);
    text('P or Enter to resume · R to restart', 640, 380, 18, PALETTE.muted, 'center', 500);
  }

  function drawResults(state, best) {
    const bestMap = (best && typeof best === 'object') ? best : {};
    const charted = SYSTEMS.filter((s) => (bestMap[s.id] || 0) > 0).length;
    const r = state.result;
    buttons = { systems: [], modes: [], start: null, again: null, title: null, route: null, land: null, returnBtn: null };
    ctx.fillStyle = 'rgba(5,7,15,0.78)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(290, 96, 700, 568, PALETTE.panel, PALETTE.panelEdge);
    const title = r.complete ? 'SURVEY COMPLETE' : 'NOVA — SURVEY CUT SHORT';
    text(title, 640, 158, 40, r.complete ? PALETTE.gold : PALETTE.danger, 'center', 900);
    text(`Rank: ${r.rank}`, 640, 200, 26, PALETTE.text, 'center', 800);
    const rows = [
      ['Planets surveyed', `${r.surveyed} / 7`],
      ['Anomalies charted', `${r.anomalies} / 5`],
      ['Samples banked', `${r.samples}`],
      ['Rover samples', `${state.roverSamples}`],
      ['Planets surveyed by rover', `${state.roverSurveys}`],
      ['Time used', fmtTime(r.timeUsed)],
    ];
    if (r.timeLeft !== null) rows.push(['Nova time left', fmtTime(r.timeLeft)]);
    rows.push(['Fuel left', `${r.fuelLeft}`]);
    rows.forEach(([label, value], i) => {
      const y = 236 + i * 26;
      text(label, 360, y, 18, PALETTE.muted, 'left', 600);
      text(value, 920, y, 18, PALETTE.text, 'right', 700);
    });
    const featsY = 236 + rows.length * 26 + 10;
    if (r.feats.length > 0) {
      text('Feats', 360, featsY, 15, PALETTE.gold, 'left', 700);
      const shown = r.feats.slice(0, 5);
      shown.forEach((f, i) => {
        text(`★ ${f}`, 360, featsY + 24 + i * 20, 14, PALETTE.text, 'left', 500);
      });
      if (r.feats.length > 5) text(`+ ${r.feats.length - 5} more feats`, 360, featsY + 24 + shown.length * 20, 14, PALETTE.muted, 'left', 500);
    }
    // Progression strip: which of the six systems are charted so far.
    const strip = `SYSTEMS ${charted}/6 CHARTED`;
    ctx.font = `700 13px ${FONT}`;
    const stripW = ctx.measureText(strip).width;
    const dotGap = 24;
    const dotsW = SYSTEMS.length * dotGap;
    const totalW = stripW + 16 + dotsW;
    let dx = 640 - totalW / 2;
    text(strip, dx, 578, 13, PALETTE.muted, 'left', 700);
    dx += stripW + 16;
    SYSTEMS.forEach((sys, i) => {
      const done = (bestMap[sys.id] || 0) > 0;
      ctx.fillStyle = done ? PALETTE.gold : 'rgba(147,163,194,0.45)';
      ctx.beginPath();
      ctx.arc(dx + i * dotGap + 6, 573, 6, 0, Math.PI * 2);
      ctx.fill();
      if (done) text('✓', dx + i * dotGap + 6, 577, 9, '#10130f', 'center', 800);
    });
    const by = 606;
    panel(370, by, 220, 44, '#1c2f1e', PALETTE.ok);
    text('PLAY AGAIN', 480, by + 29, 18, PALETTE.ok, 'center', 800);
    buttons.again = { x: 370, y: by, w: 220, h: 44 };
    panel(610, by, 220, 44, PALETTE.panel, PALETTE.panelEdge);
    text('CHANGE SYSTEM', 720, by + 29, 18, PALETTE.text, 'center', 700);
    buttons.title = { x: 610, y: by, w: 220, h: 44 };
    text('R restarts · Enter returns to the title screen.', 640, 678, 13, PALETTE.muted, 'center', 500);
  }

  return {
    getButtons() {
      return buttons;
    },
    draw(world, screen, best) {
      const state = world.state;
      // On the title screen the map shows behind the menu with its labels hidden,
      // so no planet name bleeds through the title text.
      const showLabels = screen !== SCREEN_TITLE;
      begin();
      // On the surface the rover's ground replaces the star system entirely.
      if (state.layer === 'surface' && state.surface) {
        drawSurface(state, world);
        drawHud(state, world);
        drawBanner(state);
        if (screen === SCREEN_PAUSED) drawPaused();
        else if (screen === SCREEN_OVER) drawResults(state, best);
        return;
      }
      drawStarfield(state);
      drawOrbitRings(state);
      // Bodies first, labels second: a label is never covered by a body drawn
      // after it (the R1 "Pale Choir" case).
      drawStar(state);
      drawRoute(state);
      for (const a of world.anomalies()) drawAnomaly(a, state);
      for (const p of world.planets()) drawPlanet(p, state);
      if (showLabels) {
        drawStarLabel(state);
        for (const a of world.anomalies()) drawAnomalyLabel(a);
        for (const p of world.planets()) drawPlanetLabel(p);
      }
      drawShip(state);
      drawScan(state, world);
      if (screen === SCREEN_TITLE) {
        drawTitle(state, best);
        return;
      }
      drawHud(state, world);
      drawBanner(state);
      if (screen === SCREEN_PAUSED) drawPaused();
      else if (screen === SCREEN_OVER) drawResults(state, best);
    },
  };
}
