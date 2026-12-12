'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { statSync } = require('node:fs');
const { join } = require('node:path');
const G = require('./dist/golf.js');

// A player can tap each intermediate target in sequence, then tap the flag.
// The shot up the right side of Puffin Peak loses distance in the bunker.
const routes = [
  [],
  ['feather'],
  ['feather'],
  ['feather'],
  ['feather', [112, 305]],
  [[165, 342], [475, 310]],
  [[148, 427], 'feather', [539, 273]],
  [[267, 350], [270, 155], 'feather'],
  [[450, 510], [450, 80], 'feather']
];

test('nine holes, par 27', () => {
  assert.equal(G.holes.length, routes.length);
  assert.equal(G.holes.reduce((sum, h) => sum + h.par, 0), 27);
});

for (const [index, hole] of G.holes.entries()) {
  test(hole.name + ' collects the feather and finishes within par', () => {
    let state = G.begin(index);
    const moves = [], events = [];
    assert.deepEqual(state.ball, hole.tee);
    for (const point of [...routes[index], hole.cup]) {
      const target = point === 'feather' ? hole.feather : point;
      const { angle, power } = G.aim(state.ball, target);
      const move = [angle, power];
      const before = JSON.stringify(state);
      const roll = G.shot(state, ...move);
      assert.ok(roll);
      assert.deepEqual(G.shot(state, ...move), roll);
      assert.equal(JSON.stringify(state), before);
      assert.deepEqual(roll.frames[0], { x: state.ball[0], y: state.ball[1], feather: state.feather });
      moves.push(move);
      events.push(...roll.events.map(e => e.kind));
      state = roll.result;
      const last = roll.frames.at(-1);
      assert.deepEqual(state.ball, [last.x, last.y]);
      assert.equal(last.feather, state.feather);
      assert.equal(state.strokes, moves.length);
      assert.deepEqual(G.restore(index, JSON.parse(JSON.stringify(moves))), state);
    }
    assert.deepEqual(events, ['feather', 'cup']);
    assert.equal(state.sunk, true);
    assert.equal(state.feather, true);
    assert.deepEqual(state.ball, hole.cup);
    assert.ok(state.strokes <= hole.par);
    assert.equal(G.shot(state, 0, 10), null);
    assert.equal(G.restore(index, [...moves, [0, 10]]), null);
  });
}

test('all routes also work at whole degrees and whole percentages of power', () => {
  for (const [index, hole] of G.holes.entries()) {
    let state = G.begin(index);
    for (const point of [...routes[index], hole.cup]) {
      const { angle, power } = G.aim(state.ball, point === 'feather' ? hole.feather : point);
      state = G.shot(state, Math.round(angle) % 360, Math.round(power)).result;
    }
    assert.ok(state.sunk && state.feather && state.strokes <= hole.par, hole.name);
  }
});

test('a fast ball crosses the cup and sinks on the slower bank shot', () => {
  const { frames, events } = G.shot(G.begin(0), 45, 100);
  assert.deepEqual(events.map(e => e.kind), ['feather', 'bounce', 'cup']);
  const [feather, bounce, cup] = events.map(e => e.frame);
  assert.equal(frames[feather - 1].feather, false);
  assert.equal(frames[feather].feather, true);
  const [cx, cy] = G.holes[0].cup;
  assert.ok(frames.slice(0, bounce).some(f => Math.hypot(f.x - cx, f.y - cy) < G.cupRadius));
  assert.ok(frames[bounce].x > cx && frames[bounce + 1].x < frames[bounce].x);
  assert.equal(cup, frames.length - 1);
  assert.deepEqual([frames[cup].x, frames[cup].y], [cx, cy]);
});

test('a rail reverses and slows a head-on shot, and a round peg deflects it', () => {
  const rail = G.shot(G.begin(4), 0, 28);
  const hit = rail.events.find(e => e.kind === 'bounce').frame;
  const contact = rail.frames[hit].y;
  assert.ok(rail.frames[hit - 1].y > contact && rail.frames[hit + 1].y > contact);
  const remaining = G.range * 0.28 - (rail.frames[0].y - contact);
  const rebound = rail.result.ball[1] - contact;
  assert.ok(rebound > 0 && rebound < remaining);

  const tee = G.begin(5);
  const { angle } = G.aim(tee.ball, [199, 419]);
  const peg = G.shot(tee, angle, 16);
  assert.deepEqual(peg.events.map(e => e.kind), ['bounce']);
  assert.ok(Math.hypot(peg.result.ball[0] - tee.ball[0], peg.result.ball[1] - tee.ball[1]) < 3);
});

test('sand shortens a putt compared with the same shot on grass', () => {
  const distance = index => {
    const start = G.begin(index);
    const { result, events } = G.shot(start, 0, 30);
    assert.deepEqual(events, []);
    assert.equal(G.inSand(G.holes[index], ...result.ball), index === 2);
    return start.ball[1] - result.ball[1];
  };
  const grass = distance(1);
  assert.ok(Math.abs(grass - G.range * 0.30) < 1e-6);
  assert.ok(distance(2) < grass * 0.75);
});

test('invalid holes, shots and corrupted move lists are rejected', () => {
  for (const i of [-1, 9, 1.5, '0']) assert.throws(() => G.begin(i), RangeError);
  for (const move of [[NaN, 1], [Infinity, 1], [0, 0], [0, -1], [0, 101], [0, '10'], [0, NaN]]) {
    assert.equal(G.shot(G.begin(0), ...move), null);
    assert.equal(G.restore(0, [move]), null);
  }
  assert.deepEqual(G.restore(0, []), G.begin(0));
  for (const list of [null, {}, [null], [[0]], [[0, 1, 2]], [[-1, 1]], [[360, 1]], Array(301).fill([0, 1])]) {
    assert.equal(G.restore(0, list), null);
  }
});

function segmentDistance(x, y, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - ax - t * dx, y - ay - t * dy);
}

// Check the actual polygon independently of the engine's collision response.
function onCourse({ x, y }, { coast, bars = [], pegs = [] }) {
  const clearance = G.radius - 1e-6;
  let inside = false;
  for (let i = 0; i < coast.length; i++) {
    const [ax, ay] = coast[i], [bx, by] = coast[(i + 1) % coast.length];
    if ((ay > y) !== (by > y) && x < ax + (bx - ax) * (y - ay) / (by - ay)) inside = !inside;
    if (segmentDistance(x, y, ax, ay, bx, by) < clearance) return false;
  }
  return inside && bars.every(bar => segmentDistance(x, y, ...bar) >= clearance + 10)
    && pegs.every(([px, py, radius]) => Math.hypot(x - px, y - py) >= clearance + radius);
}

test('seeded shots stay within the coast at every frame, including at full power', () => {
  let seed = 20261212;
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 2 ** 32;
  for (const [i, hole] of G.holes.entries()) {
    let state = G.begin(i);
    for (let n = 0; n < 100; n++) {
      const roll = G.shot(state, random() * 360, n % 2 ? 100 : random() * 99 + 1);
      assert.ok(roll.frames.length > 1 && roll.frames.length <= 4 * G.fps);
      assert.ok(roll.frames.every(f => onCourse(f, hole)), hole.name + ' shot ' + n);
      state = roll.result.sunk ? G.begin(i) : roll.result;
    }
  }
});

test('the offline bundle includes scripts, art, fonts and licenses', () => {
  for (const file of [
    'index.html', 'golf.js', 'course.js', 'game.js', 'style.css', 'sea.svg', 'feather.svg',
    'puffin.svg', 'lighthouse.svg', 'rocks.svg', 'assets/DMSans.ttf', 'assets/Fraunces.ttf',
    'assets/dm-sans-license.txt', 'assets/fraunces-license.txt'
  ]) {
    const info = statSync(join(__dirname, 'dist', file));
    assert.ok(info.isFile() && info.size > 0, file);
  }
});
