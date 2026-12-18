// Toy planı: interfeys. Hesablama solver.js-dədir. Məlumat yalnız localStorage-da qalır.
const KEY = 'toy-plan-v1';
const $ = (s) => document.querySelector(s);
const esc = (v) => String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const num = (v) => Math.max(0, Number(v) || 0);
const money = (v) => `${Math.round(v).toLocaleString('ru-RU')} ₼`;
const SIDES = { oglan: 'Oğlan evi', qiz: 'Qız evi', '': 'Ortaq' };
const MONEY = ['perHead', 'guests', 'hall', 'music', 'photo', 'other', 'avgGift'];
const uid = () => 'g' + Math.random().toString(36).slice(2, 10);
const empty = () => ({ guests: [], together: [], apart: [], tableSize: 10, seed: 1, tables: null, money: {}, couple: { a: '', b: '' } });

// Saxlanmış və ya idxal edilmiş məlumatı təmizləyir
function clean(d) {
  if (!d || typeof d !== 'object' || !Array.isArray(d.guests)) throw new Error('format');
  const s = empty(), seen = new Set();
  for (const g of d.guests.slice(0, 2000)) {
    const name = String(g?.name ?? '').trim().slice(0, 80);
    if (!name) continue;
    let id = String(g.id ?? '');
    if (!id || seen.has(id)) id = uid();
    seen.add(id);
    s.guests.push({ id, name, party: Math.min(30, Math.max(1, Math.round(num(g.party)) || 1)), group: String(g.group ?? '').slice(0, 40), side: Object.hasOwn(SIDES, g.side) ? g.side : '' });
  }
  for (const k of ['together', 'apart']) {
    s[k] = (Array.isArray(d[k]) ? d[k] : []).filter((r) => Array.isArray(r) && r[0] !== r[1] && seen.has(r[0]) && seen.has(r[1])).map((r) => [r[0], r[1]]);
  }
  s.tableSize = Math.min(30, Math.max(2, Math.round(num(d.tableSize)) || 10));
  s.seed = Math.round(num(d.seed)) || 1;
  if (Array.isArray(d.tables)) {
    const used = new Set();
    s.tables = d.tables.filter(Array.isArray).map((t) => t.filter((id) => seen.has(id) && !used.has(id) && used.add(id))).filter((t) => t.length);
  }
  for (const k of MONEY) if (d.money?.[k] !== undefined && d.money[k] !== '') s.money[k] = num(d.money[k]);
  for (const k of ['a', 'b']) s.couple[k] = String(d.couple?.[k] ?? '').slice(0, 30);
  return s;
}

let state = empty();
try { const raw = localStorage.getItem(KEY); if (raw) state = clean(JSON.parse(raw)); } catch { /* yaddaş boş və ya bağlıdır */ }
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { toast('Brauzer yaddaşı bağlıdır: dəyişikliklər saxlanmayacaq.'); }
}

let toastTimer;
function toast(text) {
  const t = $('#toast');
  t.textContent = text; t.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('on'), 3500);
}

const byId = () => new Map(state.guests.map((g) => [g.id, g]));
const people = () => state.guests.reduce((n, g) => n + g.party, 0);

// --- qonaqlar ---
function renderGuests() {
  $('#guest-sum').textContent = state.guests.length ? `${state.guests.length} dəvət · ${people()} nəfər` : '';
  $('#empty').hidden = !!state.guests.length;
  $('#find-label').hidden = state.guests.length < 6;
  const q = $('#find').value.trim().toLocaleLowerCase('az');
  $('#guest-list').innerHTML = state.guests.filter((g) => `${g.name} ${g.group}`.toLocaleLowerCase('az').includes(q))
    .map((g, i) => `<li style="--d:${Math.min(i, 14) * 35}ms"><b class="count side-${g.side || 'o'}" aria-hidden="true">${g.party}</b><span>${esc(g.name)}<small>${g.party} nəfər · ${SIDES[g.side]}${g.group ? ` · ${esc(g.group)}` : ''}</small></span><button type="button" data-remove="${esc(g.id)}" aria-label="${esc(g.name)}: sil">×</button></li>`).join('');
  $('#groups').innerHTML = [...new Set(state.guests.map((g) => g.group).filter(Boolean))].map((v) => `<option value="${esc(v)}">`).join('');
}

function parseLine(line) {
  const [name, ...rest] = line.split(/[,;\t]/).map((x) => x.trim());
  if (!name) return null;
  const g = { id: uid(), name: name.slice(0, 80), party: 1, group: '', side: '' };
  for (const part of rest.filter(Boolean)) {
    const low = part.toLocaleLowerCase('az');
    if (/^\d+(\s*nəfər)?$/.test(low)) g.party = Math.min(30, Math.max(1, parseInt(low, 10)));
    else if (/^(oğlan|oglan|bəy)( evi| tərəfi)?$/.test(low)) g.side = 'oglan';
    else if (/^(qız|qiz|gəlin)( evi| tərəfi)?$/.test(low)) g.side = 'qiz';
    else if (low !== 'ortaq') g.group = part.slice(0, 40);
  }
  return g;
}

// --- qaydalar ---
function renderRules() {
  const m = byId();
  const options = '<option value="">Seçin</option>' + [...state.guests].sort((a, b) => a.name.localeCompare(b.name, 'az')).map((g) => `<option value="${esc(g.id)}">${esc(g.name)}</option>`).join('');
  for (const sel of document.querySelectorAll('#rule select')) { const v = sel.value; sel.innerHTML = options; sel.value = m.has(v) ? v : ''; }
  for (const k of ['together', 'apart']) {
    $(`#${k}`).innerHTML = state[k].map(([a, b], i) => `<li><span>${esc(m.get(a).name)} ${k === 'apart' ? '↔' : '+'} ${esc(m.get(b).name)}</span><button type="button" data-rule="${k}" data-i="${i}" aria-label="Qaydanı sil">×</button></li>`).join('') || '<li><small>Hələ qayda yoxdur.</small></li>';
  }
}

// --- masa planı ---
let picked = null;
const seatsOf = (table, m) => table.reduce((n, id) => n + m.get(id).party, 0);

// Cari planın pozuntuları (əl ilə köçürmədən sonra da düzgün qalsın deyə burada yoxlanır)
function problems(m) {
  const at = new Map();
  state.tables.forEach((t, i) => t.forEach((id) => at.set(id, i)));
  const out = [];
  state.tables.forEach((t, i) => {
    const n = seatsOf(t, m);
    if (n > state.tableSize) out.push({ tables: [i], text: `Masa ${i + 1}: ${n} nəfər, yer isə ${state.tableSize}.` });
  });
  for (const [a, b] of state.apart) if (at.has(a) && at.get(a) === at.get(b)) out.push({ tables: [at.get(a)], text: `Ayrı olmalı idi: ${m.get(a).name} və ${m.get(b).name} (masa ${at.get(a) + 1}).` });
  for (const [a, b] of state.together) if (at.has(a) && at.has(b) && at.get(a) !== at.get(b)) out.push({ tables: [at.get(a), at.get(b)], text: `Birlikdə olmalı idi: ${m.get(a).name} (masa ${at.get(a) + 1}) və ${m.get(b).name} (masa ${at.get(b) + 1}).` });
  return out;
}

const chip = (g) => `<button type="button" class="chip side-${g.side || 'o'}" draggable="true" data-guest="${esc(g.id)}" data-key="n:${esc(g.id)}" aria-pressed="${picked === g.id}">${esc(g.name)}<small>${g.party}</small></button>`;
const initial = (name) => esc([...name.trim()][0]?.toLocaleUpperCase('az') ?? '');

// Dairəvi masa: hər oturacaq bir nəfərdir; bir dəvətin adamları yanaşı oturur
function roundTable(ids, i, m) {
  const sat = ids.flatMap((id) => Array.from({ length: m.get(id).party }, (_, k) => ({ g: m.get(id), k })));
  const count = Math.max(state.tableSize, sat.length);
  const size = Math.max(18, Math.min(38, Math.floor(720 / count)));
  const seats = Array.from({ length: count }, (_, n) => {
    const a = (n / count) * 2 * Math.PI - Math.PI / 2;
    const pos = `left:${(50 + 42 * Math.cos(a)).toFixed(2)}%;top:${(50 + 42 * Math.sin(a)).toFixed(2)}%`;
    const s = sat[n];
    if (!s) return `<i class="seat free" style="${pos}"></i>`;
    return `<button type="button" class="seat side-${s.g.side || 'o'}" style="${pos}" draggable="true" data-guest="${esc(s.g.id)}" data-key="s:${esc(s.g.id)}:${s.k}" aria-label="${esc(s.g.name)}" aria-pressed="${picked === s.g.id}" tabindex="${s.k ? -1 : 0}" title="${esc(s.g.name)}">${initial(s.g.name)}</button>`;
  }).join('');
  const target = picked && !ids.includes(picked);
  const centre = target
    ? `<button type="button" class="cloth target" data-to="${i}" aria-label="Masa ${i + 1}-ə köçür"><b>${i + 1}</b><span>bura köçür</span></button>`
    : `<div class="cloth"><b>${i + 1}</b><span>${sat.length} / ${state.tableSize} yer</span></div>`;
  return `<div class="round" style="--s:${size}px">${centre}${seats}</div>`;
}

// Köçürmə animasiyası: hər oturacaq və ad köhnə yerindən yenisinə süzülür
const still = matchMedia('(prefers-reduced-motion: reduce)');
function positions() {
  return new Map([...document.querySelectorAll('#plan [data-key]')].map((el) => { const r = el.getBoundingClientRect(); return [el.dataset.key, [r.left + scrollX, r.top + scrollY]]; }));
}
function glide(before) {
  if (still.matches || !before.size) return;
  let n = 0;
  for (const el of document.querySelectorAll('#plan [data-key]')) {
    const from = before.get(el.dataset.key);
    const r = el.getBoundingClientRect();
    if (!from) continue;
    const dx = from[0] - r.left - scrollX, dy = from[1] - r.top - scrollY;
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1) continue;
    const base = el.classList.contains('seat') ? 'translate(-50%,-50%)' : '';
    el.animate([{ transform: `translate(${dx}px,${dy}px) ${base}`, zIndex: 5 }, { transform: `translate(0,0) ${base}`, zIndex: 5 }],
      { duration: 900, delay: Math.min(n++, 30) * 12, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
  }
}

function renderPlan() {
  const m = byId();
  $('#size').value = state.tableSize;
  $('#again').hidden = !state.tables;
  $('#move-hint').hidden = !state.tables;
  $('#legend').hidden = !state.tables;
  if (picked && !m.has(picked)) picked = null;
  $('#mover').hidden = !picked;
  if (picked) $('#mover span').textContent = `${m.get(picked).name}: masanı seçin`;
  if (!state.tables) {
    $('#status').textContent = state.guests.length ? `${people()} nəfər masasını gözləyir.` : 'Əvvəlcə qonaq əlavə edin.';
    $('#problems').innerHTML = ''; $('#plan').innerHTML = '';
    return;
  }
  const before = positions();
  const found = problems(m);
  const placed = new Set(state.tables.flat());
  const waiting = state.guests.filter((g) => !placed.has(g.id));
  $('#status').textContent = `${state.tables.length} masa · ${found.length ? `${found.length} problem` : 'bütün qaydalar qorunub'}${waiting.length ? ` · ${waiting.length} dəvət yerləşdirilməyib` : ''}`;
  $('#problems').innerHTML = found.map((p) => `<li>${esc(p.text)}</li>`).join('');
  const cards = state.tables.map((t, i) => {
    const bad = found.some((p) => p.tables.includes(i));
    return `<article class="table${bad ? ' bad' : ''}" data-table="${i}" style="--d:${Math.min(i, 8) * 70}ms" aria-label="Masa ${i + 1}: ${seatsOf(t, m)} / ${state.tableSize} nəfər">
      ${roundTable(t, i, m)}<div class="chips">${t.map((id) => chip(m.get(id))).join('')}</div></article>`;
  });
  if (waiting.length) cards.unshift(`<article class="table bad" data-table="-1"><h3>Yerləşdirilməyənlər</h3><div class="chips">${waiting.map(chip).join('')}</div></article>`);
  cards.push(`<article class="table new" data-table="${state.tables.length}"><button type="button" class="drop" data-to="${state.tables.length}">${picked ? 'Yeni masaya köçür' : '+ Yeni masa: qonağı bura sürükləyin'}</button></article>`);
  const settled = before.size > 0;
  $('#plan').classList.toggle('settled', settled);
  $('#plan').innerHTML = cards.join('');
  glide(before);
}

function move(id, to) {
  if (!state.tables || !byId().has(id) || to < 0) return;
  const tables = state.tables.map((t) => [...t]);
  const from = tables.findIndex((t) => t.includes(id));
  if (from === to) return;
  if (from >= 0) tables[from].splice(tables[from].indexOf(id), 1);
  (tables[to] ||= []).push(id);
  state.tables = tables.filter((t) => t.length);
  picked = null;
  save(); renderPlan();
}

// Hesablama Web Worker-də aparılır
function runSolver(input) {
  return new Promise((ok, no) => {
    const w = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
    const end = (fn, v) => { w.terminate(); fn(v); };
    w.onmessage = ({ data }) => (data.error ? end(no, new Error(data.error)) : end(ok, data.result));
    w.onerror = (e) => end(no, new Error(e.message || 'worker'));
    w.postMessage(input);
  });
}

let busy = false;
async function solve() {
  if (busy) return;
  if (!state.guests.length) return toast('Əvvəlcə qonaq əlavə edin.');
  const { guests, tableSize, together, apart, seed } = state;
  const input = JSON.stringify({ guests, tableSize, together, apart, seed });
  const setBusy = (v) => { busy = v; $('#tables').classList.toggle('busy', v); $('#solve').disabled = $('#again').disabled = v; };
  setBusy(true);
  $('#status').textContent = 'Masalar düzülür…';
  try {
    const r = await runSolver(JSON.parse(input));
    const s = state;
    if (JSON.stringify({ guests: s.guests, tableSize: s.tableSize, together: s.together, apart: s.apart, seed: s.seed }) !== input) { toast('Siyahı dəyişdi. Masaları yenidən düzün.'); renderPlan(); return; }
    state.tables = r.tables.filter((t) => t.length);
    picked = null;
    save(); renderPlan();
  } catch (e) {
    console.error(e);
    renderPlan();
    toast('Masaları düzmək alınmadı. Səhifəni yeniləyin.');
  } finally {
    setBusy(false);
  }
}

let solverModule;
const solver = () => (solverModule ||= import('./solver.js').catch((e) => { solverModule = null; throw e; }));

// --- büdcə ---
async function renderMoney() {
  const form = $('#budget');
  for (const k of MONEY) if (document.activeElement !== form[k]) form[k].value = state.money[k] ?? '';
  form.guests.placeholder = String(people());
  try {
    const { budget } = await solver();
    const input = Object.fromEntries(MONEY.map((k) => [k, num(state.money[k])]));
    if (state.money.guests === undefined) input.guests = people();
    const r = budget(input);
    const even = Number.isFinite(r.breakEvenGift) ? money(Math.ceil(r.breakEvenGift)) : '—';
    $('#result').innerHTML = `<dt>Ümumi xərc</dt><dd>${money(r.total)}</dd><dt>Gözlənilən nəmər</dt><dd>${money(r.gift)}</dd><dt>${r.balance < 0 ? 'Çatışmayan' : 'Artıq qalan'}</dt><dd class="${r.balance < 0 ? 'bad' : ''}">${money(Math.abs(r.balance))}</dd><dt>Xərci örtən orta nəmər (bir nəfərə)</dt><dd>${even}</dd>`;
  } catch (e) {
    console.error(e);
    $('#result').innerHTML = '<dt>Hesablama modulu yüklənmədi.</dt><dd></dd>';
  }
}

// --- çap ---
function renderSheet() {
  const m = byId();
  const line = (g) => `<li>${esc(g.name)} (${g.party})</li>`;
  const placed = new Set((state.tables || []).flat());
  const rest = state.guests.filter((g) => !placed.has(g.id));
  const { a, b } = state.couple;
  $('#sheet').innerHTML = `<h1>${a || b ? esc([a, b].filter(Boolean).join(' & ')) : 'Toy planı'}</h1><p>${state.guests.length} dəvət · ${people()} nəfər</p>`
    + (state.tables || []).map((t, i) => `<div><h2>Masa ${i + 1} — ${seatsOf(t, m)} nəfər</h2><ul>${t.map((id) => line(m.get(id))).join('')}</ul></div>`).join('')
    + (rest.length ? `<h2>${state.tables ? 'Yerləşdirilməyənlər' : 'Qonaqlar'}</h2><ul>${rest.map(line).join('')}</ul>` : '');
}
addEventListener('beforeprint', renderSheet);

// --- görünüş ---
const VIEWS = ['home', 'guests', 'rules', 'tables', 'money', 'file'];
const current = () => (VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'home');
// Uzun adlar kəsilməsin deyə şrift kiçildilir
function fitNames() {
  const inputs = [$('#name-a'), $('#name-b')];
  inputs.forEach((el) => { el.style.fontSize = ''; });
  let size = parseFloat(getComputedStyle(inputs[0]).fontSize);
  while (size > 18 && inputs.some((el) => el.scrollWidth > el.clientWidth)) {
    size -= 1;
    inputs.forEach((el) => { el.style.fontSize = `${size}px`; });
  }
}
document.fonts?.ready.then(() => { if (!$('#home').hidden) fitNames(); });
function renderHome() {
  for (const k of ['a', 'b']) { const el = $(`#name-${k}`); if (document.activeElement !== el) el.value = state.couple[k]; }
  fitNames();
  $('#stats').innerHTML = state.guests.length
    ? `<div><dt>dəvət</dt><dd>${state.guests.length}</dd></div><div><dt>nəfər</dt><dd>${people()}</dd></div><div><dt>masa</dt><dd>${state.tables ? state.tables.length : '—'}</dd></div>`
    : '';
  $('#try').hidden = !!state.guests.length;
}
function render() {
  const view = current();
  if (view === 'home') renderHome();
  if (view === 'guests') renderGuests();
  if (view === 'rules') renderRules();
  if (view === 'tables') renderPlan();
  if (view === 'money') renderMoney();
}
function route() {
  const view = current();
  for (const v of VIEWS) $(`#${v}`).hidden = v !== view;
  for (const a of document.querySelectorAll('nav a')) a.toggleAttribute('aria-current', a.hash === `#${view}`);
  picked = null;
  render();
  scrollTo(0, 0);
}
addEventListener('hashchange', route);

function changed() { save(); render(); }

function sample() {
  if (state.guests.length && !confirm('Cari məlumat nümunə ilə əvəz olunacaq. Davam edək?')) return;
  const rows = `Rəşad və ailəsi,4,Qohum,oglan
Elçin əmigil,5,Qohum,oglan
Sevda xala,2,Qohum,oglan
Vüqar dayıgil,4,Qohum,oglan
Nigar bibi,3,Qohum,oglan
Tural,2,Dost,oglan
Orxan,1,Dost,oglan
Kamran,2,Dost,oglan
Fərid,2,İş yoldaşı,oglan
Anar müəllim,2,İş yoldaşı,oglan
Qonşu Həsəngil,4,Qonşu,oglan
Aysel və ailəsi,3,Qohum,qiz
Mehriban xalagil,5,Qohum,qiz
İlqar əmi,2,Qohum,qiz
Günel,2,Qohum,qiz
Zəhra nənə,1,Qohum,qiz
Ləman,1,Dost,qiz
Nərmin,2,Dost,qiz
Fidan,1,Dost,qiz
Sənan,2,İş yoldaşı,qiz
Könül xanım,2,İş yoldaşı,qiz
Qonşu Səidəgil,3,Qonşu,qiz`;
  state = empty();
  state.guests = rows.split('\n').map((l, i) => ({ ...parseLine(l), id: `s${i + 1}` }));
  state.together = [['s6', 's7'], ['s17', 's19']];
  state.apart = [['s2', 's4'], ['s10', 's20']];
  state.money = { perHead: 60, hall: 1500, music: 1200, photo: 900, other: 800, avgGift: 80 };
  picked = null;
  save(); render();
  toast('Nümunə məlumat dolduruldu. Adlar uydurmadır.');
}

document.addEventListener('click', (e) => {
  const t = e.target.closest('button');
  if (!t) return;
  const { act, remove, rule, i, guest, to } = t.dataset;
  if (act === 'sample') return sample();
  if (remove) {
    const g = state.guests.find((x) => x.id === remove);
    if (!confirm(`"${g.name}" siyahıdan silinsin?`)) return;
    state.guests = state.guests.filter((x) => x !== g);
    state = clean(state);
    return changed();
  }
  if (rule) { state[rule].splice(+i, 1); return changed(); }
  if (guest) {
    picked = picked === guest ? null : guest;
    renderPlan();
    return $(`[data-guest="${CSS.escape(guest)}"]`)?.focus({ preventScroll: true });
  }
  if (to !== undefined && picked) move(picked, +to);
});

$('#add').addEventListener('submit', (e) => {
  e.preventDefault();
  const f = e.target, name = f.elements.name.value.trim();
  if (!name) return;
  state.guests.push({ id: uid(), name, party: Math.min(30, Math.max(1, Math.round(num(f.party.value)) || 1)), group: f.group.value.trim(), side: f.side.value });
  f.elements.name.value = ''; f.party.value = 1;
  changed();
  toast(`${name} əlavə olundu.`);
  f.elements.name.focus();
});
$('#paste-go').onclick = () => {
  const list = $('#paste').value.split('\n').map(parseLine).filter(Boolean);
  if (!list.length) return toast('Siyahı boşdur.');
  state.guests.push(...list);
  $('#paste').value = '';
  changed();
  toast(`${list.length} dəvət əlavə olundu.`);
};
$('#find').oninput = renderGuests;

$('#rule').addEventListener('submit', (e) => {
  e.preventDefault();
  const a = e.target.a.value, b = e.target.b.value, kind = e.submitter?.value;
  if (!kind) return;
  if (!a || !b || a === b) return toast('İki fərqli qonaq seçin.');
  const same = ([x, y]) => (x === a && y === b) || (x === b && y === a);
  for (const k of ['together', 'apart']) state[k] = state[k].filter((r) => !same(r));
  state[kind].push([a, b]);
  e.target.reset();
  changed();
});

for (const k of ['a', 'b']) $(`#name-${k}`).addEventListener('input', (e) => { state.couple[k] = e.target.value; save(); fitNames(); });

$('#solve').onclick = solve;
$('#again').onclick = () => { state.seed += 1; solve(); };
$('#size').onchange = (e) => { state.tableSize = Math.min(30, Math.max(2, Math.round(num(e.target.value)) || 10)); changed(); };
$('#cancel').onclick = () => { picked = null; renderPlan(); };
addEventListener('keydown', (e) => { if (e.key === 'Escape' && picked) { picked = null; renderPlan(); } });

const plan = $('#plan');
plan.addEventListener('dragstart', (e) => { const g = e.target.dataset?.guest; if (g) e.dataTransfer.setData('text/plain', g); });
plan.addEventListener('dragover', (e) => {
  const card = e.target.closest('[data-table]');
  if (!card || card.dataset.table === '-1') return;
  e.preventDefault(); card.classList.add('over');
});
plan.addEventListener('dragleave', (e) => { const card = e.target.closest('[data-table]'); if (card && !card.contains(e.relatedTarget)) card.classList.remove('over'); });
plan.addEventListener('drop', (e) => {
  const card = e.target.closest('[data-table]');
  if (!card) return;
  e.preventDefault(); card.classList.remove('over');
  move(e.dataTransfer.getData('text/plain'), +card.dataset.table);
});

$('#budget').addEventListener('input', (e) => {
  const k = e.target.name;
  if (e.target.value === '') delete state.money[k]; else state.money[k] = num(e.target.value);
  save(); renderMoney();
});
$('#budget').addEventListener('submit', (e) => e.preventDefault());

$('#print').onclick = () => { renderSheet(); print(); };
$('#export').onclick = () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }));
  a.download = 'toy-plani.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
};
$('#import').onchange = async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    const next = clean(JSON.parse(await file.text()));
    if (state.guests.length && !confirm('Cari məlumat fayldakı ilə əvəz olunacaq. Davam edək?')) return;
    state = next; picked = null;
    changed();
    toast(`İdxal olundu: ${state.guests.length} dəvət.`);
  } catch {
    toast('Bu fayl oxunmadı. Buradan ixrac edilmiş JSON faylını seçin.');
  }
};
$('#clear').onclick = () => {
  if (!confirm('Qonaqlar, qaydalar, masa planı və büdcə bu brauzerdən silinəcək. Geri qaytarmaq olmur. Silinsin?')) return;
  state = empty(); picked = null;
  changed();
  toast('Hər şey silindi.');
};

route();
