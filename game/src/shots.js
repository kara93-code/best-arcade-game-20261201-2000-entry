// Staged scenes for screenshots: ?shot=start|play|shop|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot. All four are real renders of the
// game's own code, with seeded play so they repeat exactly.
import { STEP } from './config.js';

function simulate(world, seconds, firing) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const s = world.state;
    let aimX = 640;
    let aimY = 200;
    if (s.enemies.length > 0) {
      aimX = s.enemies[0].x;
      aimY = s.enemies[0].y;
    }
    world.step(STEP, { mx: 0.3, my: -0.2, aimX, aimY, firing });
  }
}

export function stageShot(name, world) {
  if (name === 'start') {
    return { screen: 'title', best: 2450 };
  }
  if (name === 'shop') {
    world.state.wave = 5;
    world.state.score = 3120;
    world.state.embers = 96;
    world.state.waveKills = 14;
    world.state.upgrades = { wick: 1, lens: 1, prism: 0 };
    world.state.featsEarned = ['FIRST LIGHT', 'CHAIN x4'];
    world.state.phase = 'shop';
    return { screen: 'shop', best: 2450 };
  }
  if (name === 'end') {
    world.state.score = 4870;
    world.state.kills = 61;
    world.state.wave = 6;
    world.state.nearMiss = 7;
    world.state.featsEarned = ['FIRST LIGHT', 'CHAIN x4', 'CLOSE CALL'];
    world.state.breakdown = { kills: 3420, waves: 1500, fuel: 260, feats: 400 };
    world.state.cause = {
      foe: 'RUST GULL', dist: 118, still: '2.1',
      tip: 'FIX → keep moving — divers punish a still keeper.',
    };
    world.state.grade = 'B';
    world.state.phase = 'over';
    return { screen: 'over', best: 4870 };
  }
  // play: wave 5 mid-action, keeper firing into a crowd, combo alive.
  world.state.wave = 5;
  world.startWave();
  world.state.score = 2340;
  world.state.embers = 41;
  world.state.combo = 6;
  world.state.mult = 4;
  world.state.fuel = 63;
  world.state.featsEarned = ['FIRST LIGHT'];
  simulate(world, 9, true);
  // Re-centre the keeper and ring the foes around them, so the shot is a
  // dense mid-fight — never a lone keeper drifting to an edge.
  const s = world.state;
  s.player.x = 640;
  s.player.y = 430;
  s.player.invuln = 0;
  s.waveKills = 7;
  const kinds = ['gull', 'wisp', 'crab', 'moth', 'hound', 'squid', 'bell', 'moth', 'gull'];
  while (s.enemies.length < 9) {
    const i = s.enemies.length;
    const a = (i / 9) * Math.PI * 2;
    const kind = kinds[i % kinds.length];
    s.enemies.push({ kind, x: 640 + Math.cos(a) * 260, y: 430 + Math.sin(a) * 160, hp: 2, t: i });
  }
  s.pickups.push(
    { kind: 'ember', x: 520, y: 520, t: 0 },
    { kind: 'ember', x: 760, y: 540, t: 0 },
    { kind: 'ember', x: 700, y: 300, t: 0 },
    { kind: 'oil', x: 560, y: 330, t: 0 },
  );
  return { screen: 'play', best: 2450 };
}
