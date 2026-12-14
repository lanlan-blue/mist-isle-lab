'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Lab = require('../engine.js');

const stats = ['energy', 'funds', 'data', 'cred'];
function route(seed, indices) {
  let s = Lab.start(seed);
  for (const index of indices) {
    const action = Lab.scene(s).choices[index];
    assert.equal(action.disabled, '');
    s = Lab.choose(s, action.id);
  }
  return s;
}

test('serializable, deterministic runs from numeric and named seeds', () => {
  for (const seed of [0, 17, 0xffffffff, 'lighthouse']) {
    const state = route(seed, '0120211212');
    const restored = JSON.parse(JSON.stringify(state));
    assert.ok(Lab.valid(restored));
    assert.deepEqual(route(seed, '0120211212'), restored);
    assert.deepEqual(Lab.scene(state), Lab.scene(restored));
    const again = restored.log.reduce((s, entry) => Lab.choose(s, entry.action), Lab.start(state.seed));
    assert.deepEqual(again, state);
  }
});

test('rejects corrupt state, changed balances and forged journal prose', () => {
  const s = route(33, '0120');
  for (const tampered of [
    null,
    [],
    {},
    { ...s, seed: -1 },
    { ...s, week: 2 },
    { ...s, energy: 400 },
    { ...s, log: [null] },
    { ...s, log: new Array(99) },
    { ...s, version: 0 },
    { ...s, log: [{ ...s.log[0], text: 'forged' }] },
    { ...s, clues: [] },
    { ...s, log: s.log.map((item) => ({ ...item, action: 'missing' })) },
  ])
    assert.equal(Lab.valid(tampered), false);
});

test('insufficient funds and invalid actions cannot advance the expedition', () => {
  const state = route(0, '10202');
  const original = JSON.stringify(state);
  const option = Lab.scene(state).choices[0];
  assert.ok(option.disabled);
  assert.throws(() => Lab.choose(state, option.id), RangeError);
  assert.throws(() => Lab.choose(state, 'missing'), RangeError);
  assert.equal(JSON.stringify(state), original);
});

test('different islands require different explanations', () => {
  const cases = ['海蚀洞', '风琴', '邮局钟'];
  for (const [seed, instrument] of cases.entries()) {
    const right = route(seed, '0120211212' + seed + '0');
    assert.equal(right.ending.id, 'echo');
    assert.ok(right.log[10].choice.includes(instrument));
    assert.equal(right.clues.length, 6);
    const wrong = route(seed, '0120211212' + ((seed + 1) % 3) + '0');
    assert.equal(wrong.ending.id, 'negative');
  }
});

test('all nine endings are reachable and terminal', () => {
  const paths = {
    journal: '102022121200',
    archive: '002021102201',
    viral: '121102222022',
    negative: '202110020220',
    burnout: '1010010',
    incomplete: '212210122121',
    revision: '021220222010',
    echo: '012021121200',
    cat: '012021121201',
  };
  assert.deepEqual(Lab.endings.map((e) => e.id).sort(), Object.keys(paths).sort());
  for (const [id, path] of Object.entries(paths)) {
    const s = route(0, path);
    assert.equal(s.ending.id, id);
    assert.equal(s.ending.title, Lab.endings.find((e) => e.id === id).title);
    assert.equal(s.log.length, path.length);
    assert.equal(s.week, path.length);
    assert.equal(Lab.scene(s), null);
    assert.ok(Lab.valid(s));
    assert.throws(() => Lab.choose(s, 'journal'));
  }
});

test('every resource change is previewed and bounded, even at the limits', () => {
  const events = new Set();
  for (let seed = 0; seed < 150; seed++) {
    let s = Lab.start(seed);
    let random = seed + 5;
    while (!s.ending) {
      const event = Lab.scene(s);
      events.add(event.title);
      assert.equal(event.choices.length, 3);
      assert.equal(new Set(event.choices.map((c) => c.id)).size, 3);
      const available = event.choices.filter((c) => !c.disabled);
      assert.ok(available.length);
      const before = JSON.stringify(s);
      const futures = available.map((choice) => {
        const next = Lab.choose(s, choice.id);
        assert.equal(JSON.stringify(s), before);
        for (const stat of stats) {
          assert.equal(next[stat] - s[stat], choice.delta[stat] || 0);
          assert.ok(next[stat] >= 0 && next[stat] <= 100);
        }
        assert.equal(next.energy === 0, choice.text.includes('将耗尽体力'));
        return next;
      });
      random = (Math.imul(random, 1664525) + 1013904223) >>> 0;
      s = futures[random % futures.length];
    }
    assert.ok(s.log.length <= 12 && s.ending.score >= 0 && s.ending.score <= 100);
  }
  assert.ok(events.size > 12);
});
