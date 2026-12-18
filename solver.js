// Toy planlayıcısı: masa düzülüşü (simulated annealing) və büdcə. Asılılıq yoxdur.
//
// score = cərimə balı, AZ olan yaxşıdır (mənfi ola bilər: qrup/tərəf mükafatı).
// party = bir dəvətlə gələn adam sayı; dəvət bölünmür.
// tableSize-dan böyük dəvət ayrıca masaya qoyulur və 'oversize' kimi qeyd olunur.

const APART = 1000;       // ayrı olmalı cütlük eyni masada
const TOGETHER = 500;     // bir masaya sığmadığı üçün birləşdirilə bilməyən cütlük
const GROUP = 2;          // eyni qrupdan olan hər cüt dəvət
const SIDE = 1;           // eyni tərəfdən olan hər cüt dəvət
const TABLE = 8;          // istifadə olunan hər masa
const EMPTY = 0.3;        // boş yerlərin kvadratı (yarımçıq masaların qarşısını alır)
const UNPLACED = 100000;  // yalnız ilkin yerləşdirmədə masa seçmək üçün

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function solveSeating({ guests = [], tableSize, together = [], apart = [], seed = 1 }) {
  if (!Number.isInteger(tableSize) || tableSize < 1) throw new Error('tableSize müsbət tam ədəd olmalıdır');

  const index = new Map();
  const people = guests.map((g, i) => {
    if (index.has(g.id)) throw new Error(`Təkrar id: ${g.id}`);
    index.set(g.id, i);
    const party = g.party ?? 1;
    if (!Number.isInteger(party) || party < 1) throw new Error(`party yanlışdır: ${g.id}`);
    return { ...g, party };
  });
  const known = (pairs) => pairs.filter(([a, b]) => a !== b && index.has(a) && index.has(b));
  const togetherPairs = known(together);
  const apartPairs = known(apart);

  // "together" cütlüklərini bir bloka birləşdir (sığırsa və "apart" ilə ziddiyyət yoxdursa).
  const parent = people.map((_, i) => i);
  const find = (i) => { while (parent[i] !== i) i = parent[i] = parent[parent[i]]; return i; };
  const load = people.map((p) => p.party);
  const members = people.map((_, i) => [i]);
  const enemies = people.map(() => new Set());
  for (const [a, b] of apartPairs) {
    enemies[index.get(a)].add(index.get(b));
    enemies[index.get(b)].add(index.get(a));
  }
  for (const [a, b] of togetherPairs) {
    const x = find(index.get(a));
    const y = find(index.get(b));
    if (x === y || load[x] + load[y] > tableSize) continue;
    if (members[x].some((i) => members[y].some((j) => enemies[i].has(j)))) continue;
    parent[y] = x;
    load[x] += load[y];
    members[x].push(...members[y]);
  }

  // Bloklar
  const units = [];
  const unitOf = new Array(people.length);
  const oversize = [];
  for (let i = 0; i < people.length; i++) {
    if (find(i) !== i) continue;
    if (load[i] > tableSize) { oversize.push(i); continue; }
    const unit = { size: load[i], members: members[i], groups: new Map(), sides: new Map(), links: new Map() };
    for (const m of members[i]) {
      unitOf[m] = units.length;
      const { group, side } = people[m];
      if (group != null && group !== '') unit.groups.set(group, (unit.groups.get(group) || 0) + 1);
      if (side != null && side !== '') unit.sides.set(side, (unit.sides.get(side) || 0) + 1);
    }
    units.push(unit);
  }
  const link = (pairs, weight) => {
    for (const [a, b] of pairs) {
      const x = unitOf[index.get(a)];
      const y = unitOf[index.get(b)];
      if (x === undefined || y === undefined || x === y) continue;
      units[x].links.set(y, (units[x].links.get(y) || 0) + weight);
      units[y].links.set(x, (units[y].links.get(x) || 0) + weight);
    }
  };
  link(apartPairs, APART);
  link(togetherPairs, -TOGETHER); // birləşməyənlər: eyni masada olsa mükafat

  const tables = [];
  const at = new Array(units.length).fill(-1);
  const newTable = () => tables.push({ load: 0, units: [], groups: new Map(), sides: new Map() }) - 1;

  const emptyCost = (l) => (l === 0 ? 0 : TABLE + EMPTY * (tableSize - l) ** 2);

  // u blokunu t masasına əlavə etməyin qiyməti (u həmin masada olmamalıdır)
  const addCost = (u, t) => {
    const unit = units[u];
    const table = tables[t];
    let cost = emptyCost(table.load + unit.size) - emptyCost(table.load);
    for (const [k, n] of unit.groups) cost -= GROUP * n * (table.groups.get(k) || 0);
    for (const [k, n] of unit.sides) cost -= SIDE * n * (table.sides.get(k) || 0);
    for (const [v, w] of unit.links) if (at[v] === t) cost += w;
    return cost;
  };
  const put = (u, t) => {
    const unit = units[u];
    const table = tables[t];
    table.load += unit.size;
    table.units.push(u);
    for (const [k, n] of unit.groups) table.groups.set(k, (table.groups.get(k) || 0) + n);
    for (const [k, n] of unit.sides) table.sides.set(k, (table.sides.get(k) || 0) + n);
    at[u] = t;
  };
  const take = (u) => {
    const unit = units[u];
    const table = tables[at[u]];
    table.load -= unit.size;
    table.units.splice(table.units.indexOf(u), 1);
    for (const [k, n] of unit.groups) table.groups.set(k, table.groups.get(k) - n);
    for (const [k, n] of unit.sides) table.sides.set(k, table.sides.get(k) - n);
    at[u] = -1;
  };

  // İlkin yerləşdirmə: böyükdən kiçiyə, ən sərfəli masa
  const order = units.map((_, i) => i).sort((a, b) => units[b].size - units[a].size || a - b);
  for (const u of order) {
    let best = -1;
    let bestCost = UNPLACED;
    for (let t = 0; t < tables.length; t++) {
      if (tables[t].load + units[u].size > tableSize) continue;
      const c = addCost(u, t);
      if (c < bestCost) { best = t; bestCost = c; }
    }
    if (best < 0 || bestCost >= APART / 2) best = newTable();
    put(u, best);
  }
  for (let i = 0; i < 2; i++) newTable(); // manevr üçün ehtiyat

  const random = mulberry32(seed);
  const pick = (n) => Math.floor(random() * n);

  let current = 0;
  let best = 0;
  let bestAt = at.slice();
  const ITERATIONS = units.length > 1 ? Math.min(600000, 2000 * units.length) : 0;
  const T0 = 20;
  const T1 = 0.05;
  let temperature = T0;
  const cooling = ITERATIONS ? (T1 / T0) ** (1 / ITERATIONS) : 1;

  for (let i = 0; i < ITERATIONS; i++, temperature *= cooling) {
    const u = pick(units.length);
    const from = at[u];
    let delta;
    if (random() < 0.5) {
      // köçürmə
      const to = pick(tables.length);
      if (to === from || tables[to].load + units[u].size > tableSize) continue;
      take(u);
      delta = addCost(u, to) - addCost(u, from);
      if (delta <= 0 || random() < Math.exp(-delta / temperature)) put(u, to);
      else { put(u, from); continue; }
    } else {
      // dəyişmə
      const v = pick(units.length);
      const to = at[v];
      if (to === from) continue;
      if (tables[from].load - units[u].size + units[v].size > tableSize) continue;
      if (tables[to].load - units[v].size + units[u].size > tableSize) continue;
      take(u);
      const removedU = addCost(u, from);
      take(v);
      const removedV = addCost(v, to);
      const addedU = addCost(u, to);
      put(u, to);
      const addedV = addCost(v, from);
      delta = addedU + addedV - removedU - removedV;
      if (delta <= 0 || random() < Math.exp(-delta / temperature)) put(v, from);
      else { take(u); put(v, to); put(u, from); continue; }
    }
    current += delta;
    if (current < best - 1e-9) { best = current; bestAt = at.slice(); }
  }

  // Ən yaxşı vəziyyəti bərpa et
  for (let u = 0; u < units.length; u++) if (at[u] !== bestAt[u]) take(u);
  for (let u = 0; u < units.length; u++) if (at[u] < 0) put(u, bestAt[u]);

  const result = tables
    .filter((t) => t.units.length)
    .map((t) => t.units.slice().sort((a, b) => a - b).flatMap((u) => units[u].members));
  for (const i of oversize) result.push([...members[i]]);

  // Yekun bal və pozuntular nəticədən sıfırdan hesablanır
  const seat = new Map();
  result.forEach((table, t) => table.forEach((i) => seat.set(people[i].id, t)));

  const violations = [];
  let score = 0;
  for (const table of result) {
    let size = 0;
    for (let a = 0; a < table.length; a++) {
      const p = people[table[a]];
      size += p.party;
      for (let b = a + 1; b < table.length; b++) {
        const q = people[table[b]];
        if (p.group != null && p.group !== '' && p.group === q.group) score -= GROUP;
        if (p.side != null && p.side !== '' && p.side === q.side) score -= SIDE;
      }
    }
    score += emptyCost(Math.min(size, tableSize));
  }
  for (const [a, b] of apartPairs) {
    if (seat.get(a) === seat.get(b)) { violations.push({ type: 'apart', ids: [a, b] }); score += APART; }
  }
  for (const [a, b] of togetherPairs) {
    if (seat.get(a) !== seat.get(b)) { violations.push({ type: 'together', ids: [a, b] }); score += TOGETHER; }
  }
  for (const p of people) {
    if (p.party > tableSize) violations.push({ type: 'oversize', ids: [p.id] });
  }

  return {
    tables: result.map((table) => table.map((i) => people[i].id)),
    score: Math.round(score * 100) / 100,
    violations,
  };
}

// guests = nəfər sayı, avgGift = bir nəfərə düşən orta nəmər (AZN)
export function budget({ perHead = 0, guests = 0, hall = 0, music = 0, photo = 0, other = 0, avgGift = 0 }) {
  const money = (x) => Math.round(x * 100) / 100;
  const total = money(perHead * guests + hall + music + photo + other);
  const gift = money(avgGift * guests);
  return {
    total,
    gift,
    balance: money(gift - total),
    // xərci ödəmək üçün nəfər başına lazım olan orta nəmər (yuxarı yuvarlaqlaşdırılır)
    breakEvenGift: guests > 0 ? Math.ceil((total / guests) * 100 - 1e-7) / 100 : 0,
  };
}
