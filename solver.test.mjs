import test from 'node:test';
import assert from 'node:assert/strict';
import { solveSeating, budget } from './solver.js';

const make = (n, party = () => 1) =>
  Array.from({ length: n }, (_, i) => ({
    id: `g${i}`, name: `Qonaq ${i}`, party: party(i), group: `q${i % 12}`, side: i % 2 ? 'oglan' : 'qiz',
  }));

// Hər qonaq bir dəfə oturur, heç bir masa dolub-daşmır
function check(guests, size, { tables }) {
  const byId = new Map(guests.map((g) => [g.id, g]));
  assert.deepEqual(tables.flat().sort(), guests.map((g) => g.id).sort());
  for (const t of tables) {
    const load = t.reduce((s, id) => s + byId.get(id).party, 0);
    assert.ok(load <= size || t.every((id) => byId.get(id).party > size || t.length === 1), `masa doludur: ${load}`);
  }
}
const tableOf = (r, id) => r.tables.findIndex((t) => t.includes(id));

test('tutum, together və apart', () => {
  const guests = make(60, (i) => 1 + (i % 4));
  const together = [['g0', 'g1'], ['g1', 'g2'], ['g10', 'g11']];
  const apart = [['g0', 'g3'], ['g4', 'g5'], ['g12', 'g24'], ['g2', 'g14']];
  const r = solveSeating({ guests, tableSize: 10, together, apart, seed: 7 });
  check(guests, 10, r);
  assert.deepEqual(r.violations, []);
  for (const [a, b] of together) assert.equal(tableOf(r, a), tableOf(r, b));
  for (const [a, b] of apart) assert.notEqual(tableOf(r, a), tableOf(r, b));
});

test('eyni seed eyni nəticə', () => {
  const args = { guests: make(80, (i) => 1 + (i % 3)), tableSize: 8, apart: [['g1', 'g13']], seed: 42 };
  assert.deepEqual(solveSeating(args), solveSeating(args));
});

test('qrupları bir yerə yığır', () => {
  const guests = Array.from({ length: 40 }, (_, i) => ({ id: i, party: 1, group: i % 4, side: 'a' }));
  const r = solveSeating({ guests, tableSize: 10, seed: 3 });
  assert.equal(r.tables.length, 4);
  for (const t of r.tables) assert.equal(new Set(t.map((id) => id % 4)).size, 1);
});

test('mümkünsüz şərtlər pozuntu kimi qaytarılır', () => {
  const guests = [{ id: 'a', party: 6 }, { id: 'b', party: 6 }, { id: 'c', party: 12 }, { id: 'd', party: 1 }, { id: 'e', party: 1 }];
  const r = solveSeating({ guests, tableSize: 8, together: [['a', 'b'], ['d', 'e']], apart: [['d', 'e']] });
  check(guests, 8, r);
  const types = r.violations.map((v) => v.type).sort();
  assert.ok(types.includes('oversize'));
  assert.ok(r.violations.some((v) => v.type === 'together' && v.ids.join() === 'a,b'));
  assert.notEqual(tableOf(r, 'd'), tableOf(r, 'e'));
});

test('boş siyahı, tək qonaq, yanlış giriş', () => {
  assert.deepEqual(solveSeating({ guests: [], tableSize: 10 }), { tables: [], score: 0, violations: [] });
  assert.deepEqual(solveSeating({ guests: [{ id: 1, party: 2 }], tableSize: 10 }).tables, [[1]]);
  assert.throws(() => solveSeating({ guests: [], tableSize: 0 }));
  assert.throws(() => solveSeating({ guests: [{ id: 1 }, { id: 1 }], tableSize: 5 }));
});

for (const [label, party] of [['500 ayrı dəvət', () => 1], ['500 nəfər, ailələrlə', (i) => [1, 2, 3, 4][i % 4]]]) {
  test(`${label}: 2 saniyədən az`, () => {
    const guests = make(label.includes('ailə') ? 200 : 500, party);
    const apart = Array.from({ length: 40 }, (_, i) => [`g${i}`, `g${i + 60}`]);
    const together = Array.from({ length: 20 }, (_, i) => [`g${100 + 2 * i}`, `g${101 + 2 * i}`]);
    const start = performance.now();
    const r = solveSeating({ guests, tableSize: 10, apart, together, seed: 1 });
    const ms = performance.now() - start;
    console.log(`${label}: ${ms.toFixed(0)} ms, ${r.tables.length} masa, ${r.violations.length} pozuntu`);
    check(guests, 10, r);
    assert.equal(r.violations.length, 0);
    assert.ok(ms < 2000);
  });
}

test('büdcə', () => {
  assert.deepEqual(
    budget({ perHead: 60, guests: 300, hall: 500, music: 1500, photo: 800, other: 200, avgGift: 50 }),
    { total: 21000, gift: 15000, balance: -6000, breakEvenGift: 70 },
  );
  assert.equal(budget({ hall: 100 }).breakEvenGift, 0);
  assert.equal(budget({ hall: 100, guests: 3 }).breakEvenGift, 33.34);
});
