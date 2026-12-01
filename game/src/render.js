// Drawing only: the world's state and the current screen in, pixels out.
// The 1280x720 playfield is scaled to fit the window and centred, the
// margin filled with the backdrop colour. Sprites are drawn with radial
// gradients, thick outlines and stripes — never flat colour — so each foe
// reads in one glance at contact-sheet size.
import { FIELD, FOES, FOE_ORDER, FONT, FUEL, LIVES, PALETTE, UPGRADES, WAVES } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_SHOP = 'shop';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const FOE_COLOR = {
  moth: PALETTE.foeMoth, crab: PALETTE.foeCrab, wisp: PALETTE.foeWisp,
  gull: PALETTE.foeGull, bell: PALETTE.foeBell, hound: PALETTE.foeHound,
  squid: PALETTE.foeSquid, herald: PALETTE.foeHerald,
};

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align, weight) {
    const key = `${size}${weight || ''}`;
    if (!fonts.has(key)) fonts.set(key, `${weight || ''} ${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function disc(x, y, r, fill, stroke, width) {
    const g = context.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.25, fill);
    g.addColorStop(1, fill);
    context.beginPath();
    context.arc(x, y, r, 0, Math.PI * 2);
    context.fillStyle = g;
    context.fill();
    if (stroke) {
      context.lineWidth = width || 3;
      context.strokeStyle = stroke;
      context.stroke();
    }
  }

  function drawSea(state) {
    context.fillStyle = PALETTE.sea;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    // Harbour water: dark bands + a lit dock strip at the bottom.
    context.fillStyle = PALETTE.seaDeep;
    for (let i = 0; i < 6; i += 1) {
      context.fillRect(0, 120 + i * 96, FIELD.width, 26);
    }
    context.fillStyle = PALETTE.dock;
    context.fillRect(0, 664, FIELD.width, 56);
    context.fillStyle = '#2c3e5f';
    for (let x = 40; x < FIELD.width; x += 120) context.fillRect(x, 664, 70, 8);
    // Lighthouse beam from the top-left corner, sweeping with time.
    const beam = Math.sin(state.time * 0.4) * 0.5;
    context.save();
    context.globalAlpha = 0.05;
    context.fillStyle = '#ffe08a';
    context.beginPath();
    context.moveTo(60, 60);
    context.lineTo(700 + beam * 200, 720);
    context.lineTo(820 + beam * 200, 720);
    context.closePath();
    context.fill();
    context.restore();
    // Foam streaks on the water + rock clusters, so the sea never reads empty.
    context.strokeStyle = 'rgba(147, 161, 189, 0.35)';
    context.lineWidth = 2;
    for (let i = 0; i < 14; i += 1) {
      const fx = ((i * 173) % 1200) + 40;
      const fy = 140 + ((i * 97) % 480);
      context.beginPath();
      context.moveTo(fx, fy);
      context.lineTo(fx + 46, fy);
      context.stroke();
    }
    for (const rock of [{ x: 180, y: 240 }, { x: 1120, y: 520 }, { x: 1080, y: 180 }]) {
      context.fillStyle = '#1d2b45';
      context.beginPath();
      context.moveTo(rock.x - 34, rock.y + 14);
      context.lineTo(rock.x - 10, rock.y - 18);
      context.lineTo(rock.x + 18, rock.y - 10);
      context.lineTo(rock.x + 34, rock.y + 14);
      context.closePath();
      context.fill();
      context.strokeStyle = '#3a4f75';
      context.lineWidth = 2;
      context.stroke();
    }
    // Lighthouse tower, top-left, always visible as the home landmark.
    context.fillStyle = '#e8e0c8';
    context.fillRect(44, 8, 32, 64);
    context.fillStyle = '#c0392b';
    context.fillRect(44, 24, 32, 10);
    context.fillRect(44, 48, 32, 10);
    disc(60, 8, 12, '#ffe08a', '#7a5c00', 3);
  }

  function drawBuoys(state) {
    for (const b of state.buoys) {
      disc(b.x, b.y, 18, '#2ec4b6', '#083b36', 3);
      text('BUOY', b.x, b.y - 26, 13, PALETTE.text, 'center', 'bold');
      for (let i = 0; i < 3; i += 1) {
        context.fillStyle = i < b.hp ? '#2ec4b6' : '#233246';
        context.fillRect(b.x - 18 + i * 13, b.y + 24, 11, 6);
      }
    }
  }

  function drawFoe(e) {
    const def = FOES[e.kind];
    const color = FOE_COLOR[e.kind];
    if (e.kind === 'moth') {
      context.save();
      context.translate(e.x, e.y);
      context.rotate(Math.sin(e.t * 4) * 0.4);
      context.fillStyle = color;
      context.beginPath(); context.ellipse(-12, 0, 12, 7, -0.5, 0, Math.PI * 2); context.fill();
      context.beginPath(); context.ellipse(12, 0, 12, 7, 0.5, 0, Math.PI * 2); context.fill();
      disc(0, 0, 8, '#ffd166', '#7a3c00', 2);
      context.restore();
    } else if (e.kind === 'crab') {
      disc(e.x, e.y, def.radius, color, '#4a1500', 4);
      context.fillStyle = '#ffd166';
      context.fillRect(e.x - 14, e.y - 4, 6, 6);
      context.fillRect(e.x + 8, e.y - 4, 6, 6);
      context.strokeStyle = '#4a1500'; context.lineWidth = 3;
      context.beginPath(); context.moveTo(e.x - 18, e.y + 12); context.lineTo(e.x - 26, e.y + 20); context.moveTo(e.x + 18, e.y + 12); context.lineTo(e.x + 26, e.y + 20); context.stroke();
    } else if (e.kind === 'wisp') {
      context.save();
      context.globalAlpha = e.ink ? 0.9 : 0.75;
      disc(e.x, e.y, def.radius, e.ink ? '#3d348b' : color, '#5b6b8c', 2);
      context.restore();
      disc(e.x, e.y - 4, 4, '#ffffff', null, 0);
    } else if (e.kind === 'gull') {
      context.save();
      context.translate(e.x, e.y);
      context.fillStyle = color;
      context.beginPath(); context.ellipse(0, 0, 20, 9, 0, 0, Math.PI * 2); context.fill();
      context.beginPath(); context.moveTo(16, 0); context.lineTo(30, -4); context.lineTo(30, 4); context.closePath(); context.fill();
      context.fillStyle = '#ffd166';
      context.beginPath(); context.arc(-14, -2, 3, 0, Math.PI * 2); context.fill();
      context.restore();
    } else if (e.kind === 'bell') {
      disc(e.x, e.y, def.radius, color, '#1d3a1a', 4);
      context.fillStyle = '#1d3a1a';
      context.fillRect(e.x - 14, e.y - 4, 28, 4);
      context.fillRect(e.x - 4, e.y - 14, 8, 28);
      disc(e.x, e.y + 16, 5, '#ffd166', '#7a5c00', 2);
    } else if (e.kind === 'hound') {
      context.save();
      context.translate(e.x, e.y);
      context.fillStyle = color;
      context.beginPath(); context.ellipse(0, 0, 18, 10, 0, 0, Math.PI * 2); context.fill();
      context.beginPath(); context.moveTo(14, -4); context.lineTo(26, -8); context.lineTo(24, 2); context.closePath(); context.fill();
      context.fillStyle = '#fff';
      context.beginPath(); context.arc(10, -3, 3, 0, Math.PI * 2); context.fill();
      context.restore();
    } else if (e.kind === 'squid') {
      disc(e.x, e.y, def.radius, color, '#2d1b4d', 4);
      context.strokeStyle = '#2d1b4d'; context.lineWidth = 4;
      for (let i = -2; i <= 2; i += 1) {
        context.beginPath();
        context.moveTo(e.x + i * 7, e.y + 12);
        context.quadraticCurveTo(e.x + i * 9, e.y + 26, e.x + i * 7 + Math.sin(e.t * 3 + i) * 5, e.y + 30);
        context.stroke();
      }
      context.fillStyle = '#fff';
      context.beginPath(); context.arc(e.x - 6, e.y - 4, 3, 0, Math.PI * 2); context.arc(e.x + 6, e.y - 4, 3, 0, Math.PI * 2); context.fill();
    } else {
      // Storm Herald: big ringed boss with a crown of lightning.
      disc(e.x, e.y, def.radius, color, '#4d0013', 5);
      context.strokeStyle = '#ffd166'; context.lineWidth = 4;
      context.beginPath(); context.arc(e.x, e.y, def.radius + 10, 0, Math.PI * 2); context.stroke();
      context.fillStyle = '#ffd166';
      for (let i = 0; i < 5; i += 1) {
        const a = (i / 5) * Math.PI * 2 + e.t * 0.5;
        context.beginPath();
        context.arc(e.x + Math.cos(a) * (def.radius + 10), e.y + Math.sin(a) * (def.radius + 10), 4, 0, Math.PI * 2);
        context.fill();
      }
      text('HERALD', e.x, e.y - def.radius - 18, 15, '#ff8fa3', 'center', 'bold');
    }
    // HP pips for tough foes.
    if (def.hp > 1 && e.kind !== 'herald') {
      for (let i = 0; i < def.hp; i += 1) {
        context.fillStyle = i < e.hp ? '#ffd166' : '#233246';
        context.fillRect(e.x - def.radius + i * 9, e.y - def.radius - 12, 7, 5);
      }
    }
    if (e.kind === 'herald') {
      context.fillStyle = '#233246';
      context.fillRect(e.x - 44, e.y - def.radius - 12, 88, 7);
      context.fillStyle = '#ef476f';
      context.fillRect(e.x - 44, e.y - def.radius - 12, 88 * (e.hp / def.hp), 7);
    }
  }

  function drawPlayer(state) {
    const p = state.player;
    if (p.invuln > 0 && Math.floor(p.invuln * 10) % 2 === 0) return;
    // Lantern skiff: hull + glowing lantern + wake. Big and bright: the hero
    // must read in one glance at contact-sheet size.
    context.save();
    context.translate(p.x, p.y);
    context.fillStyle = 'rgba(255, 209, 102, 0.30)';
    context.beginPath(); context.ellipse(0, 0, 54, 38, 0, 0, Math.PI * 2); context.fill();
    context.fillStyle = '#8b5e34';
    context.beginPath(); context.ellipse(0, 6, 38, 15, 0, 0, Math.PI * 2); context.fill();
    context.strokeStyle = '#3d2408'; context.lineWidth = 3;
    context.stroke();
    context.fillStyle = '#5d3a1a';
    context.fillRect(-5, -28, 10, 32);
    disc(0, -32, 16, '#ffd166', '#7a5c00', 3);
    context.fillStyle = '#fff3c4';
    context.beginPath(); context.arc(0, -32, 6, 0, Math.PI * 2); context.fill();
    context.restore();
    text('MARLO', p.x, p.y - 56, 14, '#ffd166', 'center', 'bold');
    // Light radius follows fuel: a soft ring around the keeper.
    const lightR = 150 + state.fuel * 1.6;
    context.save();
    context.globalAlpha = 0.12;
    context.strokeStyle = '#ffd166';
    context.lineWidth = 2;
    context.beginPath(); context.arc(p.x, p.y, lightR, 0, Math.PI * 2); context.stroke();
    context.restore();
  }

  function drawHud(state, goalLabel) {
    const w = WAVES[state.wave - 1];
    context.textBaseline = 'top';
    // Top bar: wave left (clear of the lighthouse tower), score centre,
    // lives right — all in one glance. Second row sits below the tower.
    text(`WAVE ${state.wave}/12 · ${w.name}`, 100, 16, 24, PALETTE.text, 'left', 'bold');
    text(`SCORE ${state.score}`, FIELD.width / 2, 10, 34, '#ffd166', 'center', 'bold');
    text(`BEST ${Math.max(state.best, state.score)}`, FIELD.width / 2, 48, 15, PALETTE.muted, 'center');
    // Lives: lantern icons, top-right corner.
    text('LANTERNS', FIELD.width - 24 - LIVES * 34, 16, 15, PALETTE.muted, 'right');
    for (let i = 0; i < LIVES; i += 1) {
      const x = FIELD.width - 24 - (LIVES - 1 - i) * 34;
      disc(x, 52, 11, i < state.lives ? '#ffd166' : '#233246', '#7a5c00', 2);
    }
    // Second row (y 92): goal chip, fuel bar, embers, combo.
    context.fillStyle = 'rgba(16, 26, 46, 0.85)';
    context.fillRect(24, 92, 330, 30);
    context.strokeStyle = PALETTE.panelLine;
    context.strokeRect(24, 92, 330, 30);
    text(goalLabel, 36, 99, 16, PALETTE.text, 'left', 'bold');
    const progress = w.goal === 'survive'
      ? `${Math.floor(state.waveTime)}/${w.target}s`
      : w.goal === 'collect'
        ? `${state.waveEmbers}/${w.target}`
        : `${state.waveKills}/${w.target}`;
    text(progress, 342, 99, 16, '#ffd166', 'right', 'bold');
    // Fuel bar.
    text('FUEL', 380, 99, 15, state.fuel <= FUEL.lowAt ? '#ef476f' : PALETTE.muted, 'left', 'bold');
    context.fillStyle = '#233246';
    context.fillRect(440, 96, 160, 18);
    context.fillStyle = state.fuel <= FUEL.lowAt ? '#ef476f' : '#2ec4b6';
    context.fillRect(440, 96, 160 * (state.fuel / FUEL.max), 18);
    text(`${Math.round(state.fuel)}`, 608, 99, 15, PALETTE.text, 'left', 'bold');
    // Embers + combo, right side under the lanterns.
    text(`EMBERS ${state.embers}`, FIELD.width - 24, 92, 20, '#ff9f1c', 'right', 'bold');
    if (state.mult > 1) {
      text(`COMBO x${state.mult}`, FIELD.width - 24, 118, 24, '#ff9f1c', 'right', 'bold');
    }
    // Feats earned this run, small line at the bottom.
    if (state.featsEarned.length > 0) {
      text(`FEATS ${state.featsEarned.length}/8: ${state.featsEarned.join(' · ')}`, 24, 692, 14, PALETTE.muted, 'left');
    }
    text('WASD/Arrows move · Mouse aims · Bolts fire on their own · P pause', FIELD.width - 24, 692, 14, PALETTE.muted, 'right');
  }

  function drawPanel(title, lines, prompt, accent) {
    const width = 760;
    const height = 150 + lines.length * 30 + 60;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(7, 11, 22, 0.82)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, width, height);
    context.strokeStyle = accent || PALETTE.panelLine;
    context.lineWidth = 3;
    context.strokeRect(x, y, width, height);
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 64, 46, accent || PALETTE.text, 'center', 'bold');
    for (let i = 0; i < lines.length; i += 1) {
      text(lines[i], FIELD.width / 2, y + 112 + i * 30, 19, i === 0 ? PALETTE.text : PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 28, 21, '#ffd166', 'center', 'bold');
  }

  function drawTitle(state, best) {
    drawSea(state);
    // A staged harbour: foes drifting, keeper lit, so the title is a game shot.
    const demo = [
      { kind: 'moth', x: 300, y: 300, hp: 1, t: 1 },
      { kind: 'crab', x: 900, y: 260, hp: 3, t: 2 },
      { kind: 'wisp', x: 1020, y: 420, hp: 1, t: 0 },
      { kind: 'gull', x: 420, y: 200, hp: 2, t: 3 },
    ];
    for (const e of demo) drawFoe(e);
    drawPlayer({ ...state, player: { x: 640, y: 480, invuln: 0, stillTime: 0 }, fuel: 82 });
    context.fillStyle = 'rgba(7, 11, 22, 0.72)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    text('LANTERN HARBOUR', FIELD.width / 2, 108, 62, '#ffd166', 'center', 'bold');
    text('12 WAVES · 8 FOES · 3 UPGRADES · 1 NIGHT', FIELD.width / 2, 150, 24, PALETTE.text, 'center', 'bold');
    text('Keep the lighthouse lit. MARLO the Keeper sails one night against the tide.', FIELD.width / 2, 182, 19, PALETTE.muted, 'center');
    // Campaign list, left; bestiary, right.
    text('THE 12 WAVES', 90, 224, 18, '#ffd166', 'left', 'bold');
    WAVES.forEach((w, i) => {
      text(`${String(i + 1).padStart(2, '0')}  ${w.name} — ${w.goal.toUpperCase()} ${w.target}`, 90, 252 + i * 24, 16, PALETTE.text, 'left');
    });
    text('BESTIARY — 8 FOES', 760, 224, 18, '#ffd166', 'left', 'bold');
    FOE_ORDER.forEach((k, i) => {
      const d = FOES[k];
      text(`${d.name} — HP ${d.hp} · ${d.points} PTS`, 760, 252 + i * 24, 16, PALETTE.text, 'left');
    });
    text('SHOP BETWEEN WAVES: WICK +damage · LENS +fire rate · PRISM +bolt — paid in embers', FIELD.width / 2, 566, 17, PALETTE.muted, 'center');
    text(`BEST ${best}   ·   FEATS 8   ·   FUEL burns 1/s — oil refills it`, FIELD.width / 2, 596, 17, PALETTE.muted, 'center');
    text('Press Space or click to start — WASD / Arrows move, mouse aims, bolts fire on their own', FIELD.width / 2, 646, 21, '#ffd166', 'center', 'bold');
  }

  function drawShop(state) {
    drawSea(state);
    drawHud(state, 'WAVE CLEAR — SPEND EMBERS');
    const y = 190;
    context.fillStyle = 'rgba(7, 11, 22, 0.72)';
    context.fillRect(0, 120, FIELD.width, 420);
    text(`WAVE ${state.wave} CLEAR — THE SHOP`, FIELD.width / 2, y, 40, '#ffd166', 'center', 'bold');
    text(`Embers ${state.embers} · next wave: ${WAVES[state.wave] ? WAVES[state.wave].name : '—'}`, FIELD.width / 2, y + 40, 19, PALETTE.text, 'center');
    UPGRADES.forEach((up, i) => {
      const x = 240 + i * 280;
      const level = state.upgrades[up.key];
      const maxed = level >= up.costs.length;
      const cost = maxed ? 'MAX' : `${up.costs[level]} EMBERS`;
      context.fillStyle = PALETTE.panel;
      context.fillRect(x, y + 70, 240, 170);
      context.strokeStyle = maxed ? PALETTE.panelLine : '#ffd166';
      context.lineWidth = 2;
      context.strokeRect(x, y + 70, 240, 170);
      text(`[${i + 1}] ${up.name}`, x + 120, y + 110, 24, '#ffd166', 'center', 'bold');
      text(up.desc, x + 120, y + 142, 17, PALETTE.text, 'center');
      text(`Lv ${level}/${up.costs.length}`, x + 120, y + 172, 17, PALETTE.muted, 'center');
      text(cost, x + 120, y + 208, 19, maxed ? PALETTE.muted : '#ff9f1c', 'center', 'bold');
    });
    text('Press 1 / 2 / 3 to buy — Enter or click for the next wave', FIELD.width / 2, y + 290, 20, '#ffd166', 'center', 'bold');
  }

  function drawOver(state, best) {
    drawSea(state);
    const c = state.cause;
    const lines = [
      `FINAL SCORE ${state.score}   ·   BEST ${Math.max(best, state.score)}   ·   GRADE ${state.grade}`,
      `Kills ${state.kills} · Waves cleared ${state.wave - (state.grade === 'S' ? 0 : 1)} · Near-misses ${state.nearMiss} · Feats ${state.featsEarned.length}/8`,
      `Score: kills ${state.breakdown.kills} + waves ${state.breakdown.waves} + fuel ${state.breakdown.fuel} + feats ${state.breakdown.feats}`,
    ];
    if (c) {
      lines.push(`WHY YOU DIED — a ${c.foe} hit you from ${c.dist}px after you stood still ${c.still}s.`);
      lines.push(c.tip);
    } else {
      lines.push('ALL 12 WAVES CLEAR — the harbour stays lit until dawn.');
      lines.push('FIX → nothing: you won. Try for grade S with more feats.');
    }
    drawPanel('GAME OVER', lines, 'Press Space or click to play again', '#ef476f');
  }

  function draw(state, screen, best, goalLabelText) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    if (screen === SCREEN_TITLE) { drawTitle(state, best); return; }
    if (screen === SCREEN_SHOP) { drawShop(state); return; }
    if (screen === SCREEN_OVER) { drawOver(state, best); return; }
    drawSea(state);
    drawBuoys(state);
    for (const pk of state.pickups) {
      if (pk.kind === 'ember') disc(pk.x, pk.y, 9, '#ff9f1c', '#7a3c00', 2);
      else disc(pk.x, pk.y, 9, '#2ec4b6', '#083b36', 2);
    }
    for (const b of state.bolts) {
      disc(b.x, b.y, 6, '#ffe08a', '#7a5c00', 1);
    }
    for (const e of state.enemies) drawFoe(e);
    drawPlayer(state);
    drawHud(state, goalLabelText || '');
    if (screen === SCREEN_PAUSED) {
      drawPanel('PAUSED', ['The tide waits for you.'], 'Press P to resume');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
