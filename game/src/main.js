// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The game moves between four screens: title, play, paused and results.
//
// ?seed=N fixes the random draws. ?shot=start|hero|discovery|results (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.

import { BEST_KEY, COUNTDOWN, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_DISCOVERY, EVENT_FINISH, EVENT_GO, EVENT_NOVA_WARNING, PHASE_COUNTDOWN, PHASE_OVER, PHASE_PLAYING } from './world.js';
import { ACTION_CONFIRM, ACTION_LAND, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART, ACTION_ROUTE, ACTION_SCAN, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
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

function readBest() {
  try {
    const raw = window.localStorage.getItem(BEST_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveBest(best) {
  try {
    window.localStorage.setItem(BEST_KEY, JSON.stringify(best));
  } catch {
    // Storage can be off (private windows): the best survey then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  // The results frame shows the survey that just finished: record its best the
  // way the live game's finishSurvey does, so the progression strip reads 1/6
  // charted instead of contradicting the completed survey.
  let best = 0;
  if (scene.screen === SCREEN_OVER && world.state.result) {
    best = { [world.state.system.id]: world.state.result.samples };
  }
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen, best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let systemIndex = 0;
  let mode = 'survey';
  let accumulator = 0;
  let last = performance.now();
  let countdownBeeped = false;

  world.attract(systemIndex);

  function bestForSystem() {
    return best[world.state.system.id] || 0;
  }

  function announce(message) {
    status.textContent = message;
  }

  function startSurvey() {
    audio.unlock();
    world.reset(systemIndex, mode);
    screen = SCREEN_PLAY;
    countdownBeeped = false;
    announce(`Surveying ${world.state.system.name}. Chart all 7 planets before the nova.`);
  }

  function backToTitle() {
    world.attract(systemIndex);
    screen = SCREEN_TITLE;
    announce('NOVA SURVEY. Pick a system and a mode, then start the survey.');
  }

  function finishSurvey() {
    screen = SCREEN_OVER;
    const result = world.state.result;
    const key = world.state.system.id;
    const isRecord = result && result.samples > 0 && (best[key] === undefined || result.samples > best[key]);
    if (isRecord) {
      best = { ...best, [key]: result.samples };
      saveBest(best);
    }
    announce(result && result.complete
      ? `Survey complete. Rank ${result.rank}, ${result.samples} samples.`
      : 'The nova took the system. Survey cut short.');
  }

  function clickHits(rect, click) {
    return click && click.x >= rect.x && click.x <= rect.x + rect.w && click.y >= rect.y && click.y <= rect.y + rect.h;
  }

  function handleTitleClick(click) {
    const buttons = renderer.getButtons();
    for (const b of buttons.systems) {
      if (clickHits(b, click)) {
        systemIndex = b.index;
        world.attract(systemIndex);
        return;
      }
    }
    for (const b of buttons.modes) {
      if (clickHits(b, click)) {
        mode = b.mode;
        world.state.mode = b.mode;
        return;
      }
    }
    if (buttons.start && clickHits(buttons.start, click)) startSurvey();
  }

  function handleResultsClick(click) {
    const buttons = renderer.getButtons();
    if (buttons.again && clickHits(buttons.again, click)) startSurvey();
    else if (buttons.title && clickHits(buttons.title, click)) backToTitle();
  }

  function handleActions() {
    const actions = input.takeActions();
    const click = input.takeClick();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (screen === SCREEN_TITLE) {
      if (click) handleTitleClick(click);
      else if (actions & ACTION_CONFIRM) startSurvey();
    } else if (screen === SCREEN_PLAY) {
      if (actions & ACTION_PAUSE) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (actions & ACTION_RESTART) {
        startSurvey();
      } else if (actions & ACTION_ROUTE) {
        // Q means two things: on the surface it lifts the rover back to orbit,
        // in orbit it flips the route decision.
        if (world.state.layer === 'surface') {
          const ev = world.returnToOrbit();
          if (ev & EVENT_FINISH) audio.finish();
          else if (ev & EVENT_DISCOVERY) audio.discovery();
          announce(world.state.layer === 'orbit' ? 'Back in orbit.' : 'Still on the surface.');
        } else {
          world.toggleRoute();
          announce(world.state.routeMode === 'burn' ? 'Route: BURN — fast, thirsty.' : 'Route: SLINGSHOT — slow, thrifty.');
        }
      } else if (actions & ACTION_LAND) {
        if (world.land()) {
          audio.touchdown();
          announce(`Landed the rover on ${world.state.surface.planetName}. Collect 3 samples, then return (Q).`);
        }
      }
      // Clicks on the LAND pill (orbit) and the RETURN card (surface) do the
      // same jobs as L and Q.
      if (click) {
        const b = renderer.getButtons();
        if (world.state.layer === 'surface' && b.returnBtn && clickHits(b.returnBtn, click)) {
          const ev = world.returnToOrbit();
          if (ev & EVENT_FINISH) audio.finish();
          else if (ev & EVENT_DISCOVERY) audio.discovery();
          announce(world.state.layer === 'orbit' ? 'Back in orbit.' : 'Still on the surface.');
        } else if (world.state.layer === 'orbit' && b.land && clickHits(b.land, click)) {
          if (world.land()) {
            audio.touchdown();
            announce(`Landed the rover on ${world.state.surface.planetName}. Collect 3 samples, then return (Q).`);
          }
        } else if (world.state.layer === 'orbit') {
          const route = b.route;
          if (route && clickHits(route, click)) {
            world.toggleRoute();
            announce(world.state.routeMode === 'burn' ? 'Route: BURN — fast, thirsty.' : 'Route: SLINGSHOT — slow, thrifty.');
          }
        }
      }
    } else if (screen === SCREEN_PAUSED) {
      if (actions & (ACTION_PAUSE | ACTION_CONFIRM)) {
        screen = SCREEN_PLAY;
        announce('Surveying.');
      } else if (actions & ACTION_RESTART) {
        startSurvey();
      }
    } else if (screen === SCREEN_OVER) {
      if (click) handleResultsClick(click);
      else if (actions & ACTION_RESTART) startSurvey();
      else if (actions & ACTION_CONFIRM) backToTitle();
    }
  }

  function step() {
    const events = world.step(STEP, input.drive());
    if (events & EVENT_GO) {
      audio.countdown();
      countdownBeeped = true;
      announce('Go! Survey the system.');
    }
    if (events & EVENT_DISCOVERY) audio.discovery();
    if (events & EVENT_NOVA_WARNING) audio.novaWarning();
    if (events & EVENT_FINISH) {
      audio.finish();
      finishSurvey();
    }
    if (world.state.phase === PHASE_COUNTDOWN && !countdownBeeped && world.state.countdown < COUNTDOWN - 0.05) {
      audio.countdown();
      countdownBeeped = true;
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        // On the title screen the world idles: planets orbit, the ship parks.
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    // The thruster hum follows whatever is moving: the ship in orbit, the rover
    // on the surface; the scan sweep rises while a scan or a drill runs.
    const onSurface = world.state.layer === 'surface' && world.state.surface;
    const mover = onSurface ? world.state.surface.rover : world.state.ship;
    const collecting = onSurface && world.state.surface.collecting
      ? world.state.surface.collecting.progress
      : 0;
    audio.update(
      mover ? Math.min(1, mover.speed / 320) : 0,
      mover ? (onSurface ? mover.moving : mover.thrusting) : false,
      world.state.scanning ? world.state.scanning.progress : collecting,
    );
    renderer.draw(world, screen, best);
    if (world.state.phase === PHASE_OVER && screen === SCREEN_PLAY) finishSurvey();
  }

  // Leaving the tab pauses a running game rather than letting the survey run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('NOVA SURVEY. Pick a system and a mode, then start the survey.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();

// A read-only handle for the headless play test only: `?debug=1` exposes the world
// so the test can steer by real keys toward a real planet. Off by default.
if (params.get('debug') === '1') window.__nova = { world };
