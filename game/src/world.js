// LANTERN HARBOUR — the whole simulation, no DOM, no rendering.
// Pure state in, events out, so node --test can drive it headless.
// Phases: title -> play -> shop -> play ... -> over. A wave ends when its
// goal is met; the shop sells WICK / LENS / PRISM for embers; wave 12's
// boss ends the campaign. Every death records WHY it happened, with numbers.
import { COMBO, FEATS, FIELD, FOES, FUEL, LIVES, PLAYER, UPGRADES, WAVES } from './config.js';

export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_WAVE_CLEAR = 4;
export const EVENT_FEAT = 8;

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function edgeSpawn(random) {
  const side = Math.floor(random() * 4);
  if (side === 0) return { x: random() * FIELD.width, y: -30 };
  if (side === 1) return { x: random() * FIELD.width, y: FIELD.height + 30 };
  if (side === 2) return { x: -30, y: random() * FIELD.height };
  return { x: FIELD.width + 30, y: random() * FIELD.height };
}

export function createWorld(random) {
  const state = freshState();

  function freshState() {
    return {
      phase: 'title',
      score: 0,
      embers: 0,
      combo: 0,
      comboTimer: 0,
      mult: 1,
      lives: LIVES,
      wave: 1,
      fuel: FUEL.max,
      best: 0,
      kills: 0,
      waveKills: 0,
      waveEmbers: 0,
      nearMiss: 0,
      deaths: 0,
      time: 0,
      waveTime: 0,
      waveHits: 0,
      enemies: [],
      bolts: [],
      pickups: [],
      buoys: [],
      player: { x: 640, y: 480, vx: 0, vy: 0, fireCd: 0, invuln: 0, stillTime: 0 },
      upgrades: { wick: 0, lens: 0, prism: 0 },
      spawnQueue: [],
      spawnTimer: 0,
      goalProgress: 0,
      feats: Object.fromEntries(FEATS.map((f) => [f.key, false])),
      featsEarned: [],
      cause: null,
      grade: '',
      breakdown: { kills: 0, waves: 0, fuel: 0, feats: 0 },
    };
  }

  function waveDef() {
    return WAVES[state.wave - 1];
  }

  function goalLabel() {
    const w = waveDef();
    if (w.goal === 'clear') return `CLEAR ${w.target} FOES`;
    if (w.goal === 'collect') return `COLLECT ${w.target} EMBERS`;
    if (w.goal === 'survive') return `SURVIVE ${w.target}s`;
    if (w.goal === 'protect') return `PROTECT THE BUOYS + CLEAR ${w.target}`;
    return 'DEFEAT THE STORM HERALD';
  }

  function awardFeat(key) {
    if (state.feats[key]) return 0;
    state.feats[key] = true;
    const feat = FEATS.find((f) => f.key === key);
    state.featsEarned.push(feat.name);
    state.score += feat.bonus;
    state.breakdown.feats += feat.bonus;
    return EVENT_FEAT;
  }

  function startWave() {
    const w = waveDef();
    state.spawnQueue = [...w.spawn];
    state.spawnTimer = 0.5;
    state.waveKills = 0;
    state.waveEmbers = 0;
    state.waveTime = 0;
    state.waveHits = 0;
    state.goalProgress = 0;
    state.enemies = [];
    state.bolts = [];
    state.pickups = [];
    state.buoys = w.goal === 'protect'
      ? [{ x: 320, y: 360, hp: 3 }, { x: 640, y: 300, hp: 3 }, { x: 960, y: 360, hp: 3 }]
      : [];
    state.phase = 'play';
  }

  function goalMet() {
    const w = waveDef();
    if (w.goal === 'clear' || w.goal === 'protect') return state.waveKills >= w.target && state.spawnQueue.length === 0 && state.enemies.length === 0;
    if (w.goal === 'collect') return state.waveEmbers >= w.target;
    if (w.goal === 'survive') return state.waveTime >= w.target;
    return state.enemies.every((e) => e.kind !== 'herald') && state.spawnQueue.length === 0 && state.kills > 0 && state.waveKills >= 1;
  }

  function clearWave() {
    let events = 0;
    const waveBonus = 100 * state.wave;
    const fuelBonus = Math.round(state.fuel) * 2;
    state.score += waveBonus + fuelBonus;
    state.breakdown.waves += waveBonus;
    state.breakdown.fuel += fuelBonus;
    if (state.wave === 1) events |= awardFeat('firstLight');
    if (state.fuel >= 80) events |= awardFeat('fullFuel');
    if (state.waveHits === 0) events |= awardFeat('noHit');
    if (state.wave === 12) {
      events |= awardFeat('twelve');
      endGame(true);
      return EVENT_WAVE_CLEAR | events;
    }
    state.phase = 'shop';
    return EVENT_WAVE_CLEAR | events;
  }

  function endGame(won) {
    state.phase = 'over';
    state.grade = won ? 'S' : state.score >= 4000 ? 'A' : state.score >= 2000 ? 'B' : 'C';
    state.breakdown.kills = state.score - state.breakdown.waves - state.breakdown.fuel - state.breakdown.feats;
  }

  function hurtPlayer(foe) {
    if (state.player.invuln > 0 || state.phase !== 'play') return 0;
    state.lives -= 1;
    state.deaths += 1;
    state.waveHits += 1;
    state.combo = 0;
    state.mult = 1;
    state.player.invuln = PLAYER.invulnerable;
    const d = Math.round(dist(state.player.x, state.player.y, foe.x, foe.y));
    state.cause = {
      foe: FOES[foe.kind].name,
      dist: d,
      still: state.player.stillTime.toFixed(1),
      tip: foe.kind === 'gull' || foe.kind === 'hound'
        ? 'FIX → keep moving — divers punish a still keeper.'
        : foe.kind === 'squid'
          ? 'FIX → shoot the ink first; its blobs outrange your bolts.'
          : 'FIX → fire while strafing; never let a foe touch the lantern.',
    };
    if (state.lives <= 0) {
      endGame(false);
      return EVENT_HIT | EVENT_OVER;
    }
    return EVENT_HIT;
  }

  function killFoe(foe, index) {
    const def = FOES[foe.kind];
    state.enemies.splice(index, 1);
    state.kills += 1;
    state.waveKills += 1;
    state.goalProgress = state.waveKills;
    state.combo += 1;
    state.comboTimer = COMBO.window;
    state.mult = Math.min(1 + Math.floor(state.combo / 2), 8);
    if (state.combo >= 8) awardFeat('combo4');
    const pts = def.points * state.mult;
    state.score += pts;
    if (foe.kind === 'bell') {
      for (let i = 0; i < 2; i += 1) {
        state.enemies.push({ kind: 'wisp', x: foe.x + (random() - 0.5) * 60, y: foe.y + (random() - 0.5) * 60, hp: 1, t: random() * 6 });
      }
    }
    if (foe.kind === 'herald') awardFeat('boss');
    // Collect waves must stay winnable: every kill drops an ember there.
    const collectWave = waveDef().goal === 'collect';
    const roll = random();
    if (collectWave) state.pickups.push({ kind: 'ember', x: foe.x, y: foe.y, t: 0 });
    else if (roll < 0.55) state.pickups.push({ kind: 'ember', x: foe.x, y: foe.y, t: 0 });
    else if (roll < 0.7) state.pickups.push({ kind: 'oil', x: foe.x, y: foe.y, t: 0 });
  }

  function fireBolts(aimX, aimY) {
    const p = state.player;
    const base = Math.atan2(aimY - p.y, aimX - p.x);
    const count = 1 + state.upgrades.prism;
    const spread = 0.14;
    for (let i = 0; i < count; i += 1) {
      const a = base + (i - (count - 1) / 2) * spread;
      state.bolts.push({
        x: p.x + Math.cos(a) * 30, y: p.y + Math.sin(a) * 30,
        vx: Math.cos(a) * PLAYER.boltSpeed, vy: Math.sin(a) * PLAYER.boltSpeed,
        damage: PLAYER.boltDamage + state.upgrades.wick, life: 1.2,
      });
    }
  }

  function stepPlay(dt, input) {
    const p = state.player;
    state.time += dt;
    state.waveTime += dt;
    state.fuel = Math.max(0, state.fuel - FUEL.drainPerSecond * dt);
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) { state.combo = 0; state.mult = 1; }
    }
    // Movement.
    const len = Math.hypot(input.mx, input.my) || 1;
    const moving = input.mx !== 0 || input.my !== 0;
    p.x = Math.max(30, Math.min(FIELD.width - 30, p.x + (input.mx / len) * PLAYER.speed * dt * (moving ? 1 : 0)));
    p.y = Math.max(90, Math.min(FIELD.height - 30, p.y + (input.my / len) * PLAYER.speed * dt * (moving ? 1 : 0)));
    p.stillTime = moving ? 0 : p.stillTime + dt;
    if (p.invuln > 0) p.invuln -= dt;
    if (p.fireCd > 0) p.fireCd -= dt;
    // Auto-aim at the nearest foe when the player fires without aiming.
    let aimX = input.aimX;
    let aimY = input.aimY;
    if (input.firing && state.enemies.length > 0) {
      let nearest = state.enemies[0];
      let nd = dist(p.x, p.y, nearest.x, nearest.y);
      for (const e of state.enemies) {
        const d = dist(p.x, p.y, e.x, e.y);
        if (d < nd) { nd = d; nearest = e; }
      }
      if (nd < PLAYER.fireRange) { aimX = nearest.x; aimY = nearest.y; }
    }
    if (input.firing && p.fireCd <= 0) {
      fireBolts(aimX, aimY);
      p.fireCd = PLAYER.fireInterval / (1 + 0.25 * state.upgrades.lens);
    }
    // Spawning.
    if (state.spawnQueue.length > 0) {
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        const kind = state.spawnQueue.shift();
        const s = edgeSpawn(random);
        state.enemies.push({ kind, x: s.x, y: s.y, hp: FOES[kind].hp, t: random() * 6 });
        state.spawnTimer = 0.7;
      }
    }
    // Enemies move toward the player (or the nearest buoy on protect waves).
    let events = 0;
    for (let i = state.enemies.length - 1; i >= 0; i -= 1) {
      const e = state.enemies[i];
      const def = FOES[e.kind];
      e.t += dt;
      let tx = p.x;
      let ty = p.y;
      if (waveDef().goal === 'protect' && state.buoys.length > 0) {
        let b = state.buoys[0];
        let bd = dist(e.x, e.y, b.x, b.y);
        for (const buoy of state.buoys) {
          const d = dist(e.x, e.y, buoy.x, buoy.y);
          if (d < bd) { bd = d; b = buoy; }
        }
        if (bd < dist(e.x, e.y, p.x, p.y) * 0.8) { tx = b.x; ty = b.y; }
      }
      const d = dist(e.x, e.y, tx, ty) || 1;
      let speed = def.speed;
      if (e.kind === 'gull' && d < 220) speed *= 1.8;
      if (e.kind === 'hound' && d < 260) speed *= 1.5;
      const wobble = e.kind === 'wisp' || e.kind === 'moth' ? Math.sin(e.t * 3) * 40 : 0;
      e.x += ((tx - e.x) / d) * speed * dt + (wobble * dt);
      e.y += ((ty - e.y) / d) * speed * dt;
      // Near-miss: a foe slips past close without touching.
      if (d < COMBO.nearMissRadius + def.radius && d > def.radius + PLAYER.radius && !e.countedNear) {
        e.countedNear = true;
        state.nearMiss += 1;
        state.score += COMBO.nearMissPoints;
        state.combo += 1;
        state.comboTimer = COMBO.window;
        state.mult = Math.min(1 + Math.floor(state.combo / 2), 8);
        if (state.nearMiss >= 5) events |= awardFeat('nearMiss5');
      }
      // Contact with the player.
      if (d < def.radius + PLAYER.radius) {
        if (e.kind === 'herald') {
          events |= hurtPlayer(e);
        } else {
          killFoe(e, i);
          events |= hurtPlayer({ kind: e.kind, x: e.x, y: e.y });
        }
        continue;
      }
      // Buoy contact on protect waves.
      for (const buoy of state.buoys) {
        if (dist(e.x, e.y, buoy.x, buoy.y) < def.radius + 18) {
          buoy.hp -= 1;
          state.enemies.splice(i, 1);
          if (buoy.hp <= 0) state.buoys = state.buoys.filter((b) => b !== buoy);
          break;
        }
      }
      // Squids spit ink blobs (as slow foes the player can shoot).
      if (e.kind === 'squid' && random() < dt * 0.25) {
        state.enemies.push({ kind: 'wisp', x: e.x, y: e.y, hp: 1, t: 0, ink: true });
      }
    }
    if (state.buoys.length === 0 && waveDef().goal === 'protect' && state.phase === 'play') {
      endGame(false);
      state.cause = { foe: 'THE DARK', dist: 0, still: '0.0', tip: 'FIX → guard the buoys: foes eat them when you chase kills.' };
      return events | EVENT_OVER;
    }
    // Bolts.
    for (let i = state.bolts.length - 1; i >= 0; i -= 1) {
      const b = state.bolts[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      if (b.life <= 0 || b.x < 0 || b.x > FIELD.width || b.y < 0 || b.y > FIELD.height) {
        state.bolts.splice(i, 1);
        continue;
      }
      for (let j = state.enemies.length - 1; j >= 0; j -= 1) {
        const e = state.enemies[j];
        if (dist(b.x, b.y, e.x, e.y) < FOES[e.kind].radius + 6) {
          e.hp -= b.damage;
          state.bolts.splice(i, 1);
          if (e.hp <= 0) killFoe(e, j);
          break;
        }
      }
    }
    // Pickups drift to the player.
    for (let i = state.pickups.length - 1; i >= 0; i -= 1) {
      const pk = state.pickups[i];
      pk.t += dt;
      const d = dist(pk.x, pk.y, p.x, p.y);
      if (d < 110) {
        pk.x += ((p.x - pk.x) / (d || 1)) * 260 * dt;
        pk.y += ((p.y - pk.y) / (d || 1)) * 260 * dt;
      }
      if (d < 30) {
        if (pk.kind === 'ember') {
          state.embers += 1;
          state.waveEmbers += 1;
          state.goalProgress = waveDef().goal === 'collect' ? state.waveEmbers : state.waveKills;
          if (state.embers >= 100) events |= awardFeat('rich');
        } else {
          state.fuel = Math.min(FUEL.max, state.fuel + FUEL.oilPickup);
        }
        state.pickups.splice(i, 1);
      } else if (pk.t > 12) {
        state.pickups.splice(i, 1);
      }
    }
    if (state.phase === 'play' && goalMet()) {
      events |= clearWave();
    }
    return events;
  }

  function buyUpgrade(index) {
    const up = UPGRADES[index];
    if (!up) return false;
    const level = state.upgrades[up.key];
    if (level >= up.costs.length) return false;
    const cost = up.costs[level];
    if (state.embers < cost) return false;
    state.embers -= cost;
    state.upgrades[up.key] += 1;
    return true;
  }

  function reset() {
    const fresh = freshState();
    for (const key of Object.keys(state)) delete state[key];
    Object.assign(state, fresh);
  }

  function step(dt, input) {
    if (state.phase === 'play') return stepPlay(dt, input);
    return 0;
  }

  return {
    state,
    reset,
    startWave,
    goalLabel,
    buyUpgrade,
    step,
    nextWave() {
      if (state.phase !== 'shop') return;
      state.wave += 1;
      state.fuel = Math.min(FUEL.max, state.fuel + 20);
      startWave();
    },
  };
}
