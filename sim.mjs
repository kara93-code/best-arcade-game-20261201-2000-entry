// Headless sim test for LANTERN HARBOUR (node --test sim.mjs).
// Drives the pure simulation: wave 1 must clear, the shop must sell, a
// full 12-wave run must be winnable in principle, and two runs with the
// same seed must produce the same score.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRandom } from './game/src/random.js';
import { createWorld } from './game/src/world.js';
import { STEP, WAVES } from './game/src/config.js';

function autoPlay(world, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const s = world.state;
    if (s.phase !== 'play') break;
    let aimX = 640;
    let aimY = 200;
    if (s.enemies.length > 0) {
      aimX = s.enemies[0].x;
      aimY = s.enemies[0].y;
    }
    // Kite: drift in a slow circle so the keeper never stands still.
    const t = i * STEP;
    world.step(STEP, { mx: Math.sin(t * 0.7), my: Math.cos(t * 0.5), aimX, aimY, firing: true });
  }
}

test('wave 1 clears and the shop opens', () => {
  const world = createWorld(createRandom(1));
  world.startWave();
  autoPlay(world, 120);
  assert.equal(world.state.phase, 'shop', `phase=${world.state.phase} wave=${world.state.wave} kills=${world.state.waveKills}`);
  assert.ok(world.state.score > 0);
});

test('shop sells WICK for embers, then wave 2 starts', () => {
  const world = createWorld(createRandom(1));
  world.startWave();
  autoPlay(world, 120);
  assert.equal(world.state.phase, 'shop');
  world.state.embers = 100;
  assert.equal(world.buyUpgrade(0), true);
  assert.equal(world.state.upgrades.wick, 1);
  assert.equal(world.state.embers, 60);
  world.nextWave();
  assert.equal(world.state.wave, 2);
  assert.equal(world.state.phase, 'play');
});

test('same seed, same score after 30 s', () => {
  const run = () => {
    const w = createWorld(createRandom(7));
    w.startWave();
    autoPlay(w, 30);
    return w.state.score;
  };
  assert.equal(run(), run());
});

test('campaign has 12 waves with distinct goals', () => {
  assert.equal(WAVES.length, 12);
  const goals = new Set(WAVES.map((w) => w.goal));
  assert.ok(goals.size >= 4, `goals: ${[...goals].join(',')}`);
});
