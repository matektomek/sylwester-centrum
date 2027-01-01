'use strict';

const COLORS = {
  red: ['Czerwony', '#d91e2e', '#fff'], blue: ['Niebieski', '#1c55c9', '#fff'], pink: ['Różowy', '#f284b6', '#141a26'],
  yellow: ['Żółty', '#ffcf1f', '#141a26'], black: ['Czarny', '#2a2f3a', '#fff'], green: ['Zielony', '#0c7a43', '#fff'],
  white: ['Biały', '#ffffff', '#141a26'], purple: ['Fioletowy', '#6d3bb8', '#fff'], orange: ['Pomarańczowy', '#f58220', '#141a26'],
  silver: ['Srebrny', '#aab4c0', '#141a26'],
};
const CATS = { alko: 'Alko', napoje: 'Napoje i dodatki', jedzenie: 'Jedzenie', inne: 'Inne' };
const STATUS = PARTY_OVER ? { have: 'Było wszystko', buy: 'Nieodhaczone', none: 'Brakowało' } : { have: 'Robimy!', buy: 'Czeka na zakupy', none: 'Brakuje' };

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const uid = (n = 12) => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => 'abcdefghijklmnopqrstuvwxyz234567'[b & 31]).join('');
const plural = (n, one, few, many) =>
  `${n} ${n === 1 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? few : many}`;
const mem = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode: keep going without it */ } },
};

/* ---------- Storage: one shared tree, one write primitive ---------- */

const DB = DATABASE_URL.trim().replace(/\/+$/, '');
let state = {};
let room = null;
let live = false;
let stream = null;

function setPath(path, val) {
  const keys = path.split('/').filter(Boolean);
  if (!keys.length) { state = val || {}; return; }
  let o = state;
  for (const k of keys.slice(0, -1)) {
    if (!o[k] || typeof o[k] !== 'object') { if (val === null) return; o[k] = {}; }
    o = o[k];
  }
  const last = keys[keys.length - 1];
  if (val === null) delete o[last]; else o[last] = val;
}

// changes: { 'items/abc/who': 'dd', 'items/xyz': null }
async function save(changes, quiet) {
  if (PARTY_OVER) return;
  for (const [p, v] of Object.entries(changes)) setPath(p, v);
  react(true, quiet);
  render();
  if (!DB) { mem.set('party-local', JSON.stringify(state)); return; }
  try {
    const r = await fetch(roomUrl(), { method: 'PATCH', body: JSON.stringify(changes) });
    if (!r.ok) throw new Error(r.status);
  } catch {
    toast('Nie zapisało się. Sprawdź internet i spróbuj jeszcze raz.');
    connect(); // reload the true state
  }
}

const roomUrl = () => `${DB}/rooms/${room}.json`;

function connect() {
  stream?.close();
  stream = new EventSource(roomUrl());
  const on = patch => e => {
    const { path, data } = JSON.parse(e.data);
    if (patch) for (const [k, v] of Object.entries(data)) setPath(`${path}/${k}`, v);
    else setPath(path, data);
    live = true;
    if (!state.created) { $('#dRoom').open || $('#dRoom').showModal(); return; }
    react(false);
    render();
    askWho();
  };
  stream.addEventListener('put', on(false));
  stream.addEventListener('patch', on(true));
  stream.onerror = () => { live = false; renderNet(); };
}

function freshParty() {
  const byId = list => Object.fromEntries(list.map((x, i) => [`s${String(i).padStart(3, '0')}`, { ...x }]));
  return JSON.parse(JSON.stringify({ created: Date.now(), rangers: SEED.rangers, items: byId(SEED.items), menu: byId(SEED.menu) }));
}

function start() {
  if (!DB) {
    try { state = JSON.parse(mem.get('party-local')) || freshParty(); } catch { state = freshParty(); }
    addEventListener('storage', e => { if (e.key === 'party-local' && e.newValue) { state = JSON.parse(e.newValue); react(false); render(); } });
    react(false); render(); askWho();
    return;
  }
  const code = (location.hash.match(/^#([a-z0-9]{20})$/) || [])[1] || mem.get('party-room');
  if (!code) { render(); $('#dRoom').showModal(); return; }
  enter(code);
}

function enter(code) {
  room = code;
  mem.set('party-room', code);
  history.replaceState(null, '', `#${code}`);
  render();
  connect();
}

/* ---------- Matching ingredients to the list ---------- */

const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l');
const bare = s => s.replace(/\([^)]*\)/g, '').replace(/^\s*[\d.,–\-]+\s*(ml|kg|g|l|szt\.?|krople)?\s+/i, '').trim();
const entry = text => DICT.find(d => d[1].test(norm(text)));

function covers(name, ing) {
  const a = entry(name), b = entry(ing);
  if (a && b) return a[0] === b[0] || (b[4] || []).includes(a[0]);
  if (a || b) return false;
  const x = norm(bare(name)), y = norm(bare(ing));
  return Math.min(x.length, y.length) > 2 && (` ${x} `.includes(` ${y} `) || ` ${y} `.includes(` ${x} `));
}

const list = kind => Object.entries(state[kind] || {}).filter(([, v]) => v && (v.name || v.nick)).map(([id, v]) => ({ id, ...v }));
const ranger = id => (id && state.rangers?.[id]?.nick ? state.rangers[id] : null);
const optional = ing => /opcjonaln/i.test(ing);

function ingState(ing, items) {
  const hits = items.filter(i => covers(i.name, ing));
  const hit = hits.find(i => i.have) || hits.find(i => ranger(i.who)) || hits[0];
  return { st: !hit ? 'none' : hit.have ? 'have' : 'buy', hit };
}
function dishState(dish, items) {
  const st = (dish.ing || []).filter(i => !optional(i)).map(i => ingState(i, items).st);
  return st.includes('none') ? 'none' : st.includes('buy') ? 'buy' : 'have';
}

/* ---------- Rendering ---------- */

const ICON = {
  tick: '<path d="M4 12l6 6L20 6"/>', edit: '<path d="M4 20l1-5L16 4l4 4L9 19z"/>', del: '<path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13"/>',
};
const icon = n => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]}</svg>`;
const helm = color => {
  const c = (COLORS[color] || [])[1];
  return `<svg class="helm" viewBox="0 0 48 52" aria-hidden="true"><path d="M24 2C10 2 4 12 4 25c0 12 6 20 12 24h16c6-4 12-12 12-24C44 12 38 2 24 2z" fill="${c || 'none'}" stroke="#141a26" stroke-width="3"${c ? '' : ' stroke-dasharray="5 4"'}/>${c ? '<path d="M8 21c10-5 22-5 32 0-1 8-6 12-16 12S9 29 8 21z" fill="#141a26"/><path d="M13 22c5-2 9-2 13-2l-4 6c-4 0-7-1-9-4z" fill="#fff" opacity=".55"/><path d="M18 40h12l-2 5h-8z" fill="#fff" stroke="#141a26" stroke-width="2"/>' : ''}</svg>`;
};

let tab = 'list', listFilter = 'all', menuFilter = 'all', stale = false;
const me = () => mem.get('party-me');

const whoSelect = (kind, x, none) => {
  const r = ranger(x.who), mine = me();
  if (PARTY_OVER) return `<div class="who">${r ? `${helm(r.color)}<span>${esc(r.nick)}</span>` : ''}</div>`;
  const opts = list('rangers').sort((a, b) => (b.id === mine) - (a.id === mine));
  const lead = kind === 'items' && !r && !x.have
    ? `<button data-act="claim" data-id="${esc(x.id)}" data-k="c-${esc(x.id)}" aria-label="Biorę: ${esc(x.name)}">Biorę</button>` : helm(r?.color);
  return `<div class="who">${lead}<select data-assign="${kind}" data-id="${esc(x.id)}" data-k="w-${esc(x.id)}" aria-label="Kto: ${esc(x.name)}">
    <option value="">${none}</option>${opts.map(o => `<option value="${esc(o.id)}"${o.id === x.who ? ' selected' : ''}>${esc(o.nick)}${o.id === mine ? ' (ja)' : ''}</option>`).join('')}</select></div>`;
};
const btn = (act, id, name, label) => PARTY_OVER ? '' :
  `<button class="icon" data-act="${act}" data-id="${esc(id)}" data-k="${act}-${esc(id)}" aria-label="${label}: ${esc(name)}" title="${label}">${icon(act.startsWith('del') ? 'del' : 'edit')}</button>`;

const itemRow = x => {
  const label = x.have ? 'Skończyło się, wróć na zakupy' : 'Kupione';
  return `<li class="${x.have ? 'done' : ''}">
    ${PARTY_OVER ? `<span class="tick" aria-hidden="true">${icon('tick')}</span>`
      : `<button class="tick" data-act="tick" data-id="${esc(x.id)}" data-k="t-${esc(x.id)}" aria-label="${label}: ${esc(x.name)}" title="${label}">${icon('tick')}</button>`}
    <div class="nm">${esc(x.name)}${x.qty ? `<i>${esc(x.qty)}</i>` : ''}${x.note ? `<small>${esc(x.note)}</small>` : ''}</div>
    ${whoSelect('items', x, 'nikt')}
    <div class="icons">${btn('editItem', x.id, x.name, 'Popraw')}${btn('delItem', x.id, x.name, 'Usuń')}</div></li>`;
};

const chips = (box, cur, opts) => {
  $(box).innerHTML = opts.map(([v, t]) => `<button data-filter="${v}" data-k="${box}-${v}" aria-pressed="${v === cur}">${t}</button>`).join('');
};
const grouped = (rows, empty) => Object.entries(CATS).map(([c, t]) => {
  const r = rows.filter(x => (CATS[x.cat] ? x.cat : 'inne') === c);
  return r.length ? `<h3 class="cat">${t}</h3><ul class="rows">${r.map(itemRow).join('')}</ul>` : '';
}).join('') || `<p class="empty">${empty}</p>`;

function renderList(items) {
  const free = x => !ranger(x.who), mine = x => x.who && x.who === me();
  const pick = { all: () => true, free, mine }[listFilter];
  if (PARTY_OVER) { $('#hBuy').textContent = 'Nieodhaczone'; $('#hHave').textContent = 'Mieliśmy'; }
  const buy = items.filter(x => !x.have), have = items.filter(x => x.have);
  chips('#listFilter', listFilter, [['all', 'Wszystko'], ['free', `Do wzięcia (${buy.filter(free).length})`], ['mine', `Moje (${buy.filter(mine).length})`]]);
  $('#nBuy').textContent = buy.length; $('#nHave').textContent = have.length;
  $('#buy').innerHTML = grouped(buy.filter(pick), listFilter === 'mine' ? 'Nic tu nie masz. Zajrzyj do „Do wzięcia”.' : 'Nic do kupienia.');
  $('#have').innerHTML = grouped(have.filter(pick), 'Pusto.');
}

function renderMenu(items) {
  const dishes = list('menu').map(d => ({ ...d, st: dishState(d, items) }));
  const n = s => dishes.filter(d => d.st === s).length;
  chips('#menuFilter', menuFilter, [['all', `Wszystko (${dishes.length})`], ...Object.entries(STATUS).map(([k, t]) => [k, `${t} (${n(k)})`])]);
  const card = d => `<article class="dish ${d.type === 'food' ? 'food' : ''}"><div class="top"><h3>${esc(d.name)}</h3><span class="st ${d.st}">${STATUS[d.st]}</span></div>
    ${d.note ? `<p class="note">${esc(d.note)}</p>` : ''}
    <ul>${(d.ing || []).map((g, i) => {
      const { st, hit } = ingState(g, items);
      const txt = PARTY_OVER ? { have: 'było', buy: ranger(hit?.who) ? esc(ranger(hit.who).nick) : 'nieodhaczone', none: 'brakowało' }[st]
        : st === 'have' ? 'mamy' : st === 'buy' ? (ranger(hit.who) ? `kupuje ${esc(ranger(hit.who).nick)}` : 'nikt nie wziął') : '';
      return `<li><span>${esc(g)}</span><span class="s-${st}">${st === 'none' && !PARTY_OVER
        ? `<button data-act="addIng" data-id="${esc(d.id)}" data-i="${i}" data-k="g-${esc(d.id)}-${i}" aria-label="Dodaj do zakupów: ${esc(g)}">Dodaj do zakupów</button>` : txt}</span></li>`;
    }).join('')}</ul>
    <footer>${whoSelect('menu', d, 'kto robi?')}<div class="icons">${btn('editMenu', d.id, d.name, 'Popraw')}${btn('delMenu', d.id, d.name, 'Usuń')}</div></footer></article>`;
  const show = dishes.filter(d => menuFilter === 'all' || d.st === menuFilter);
  const groups = new Map();
  for (const d of show) {
    const g = d.type === 'food' ? 'Jedzenie' : d.base ? d.base : 'Inne drinki';
    groups.set(g, [...(groups.get(g) || []), d]);
  }
  $('#menu').innerHTML = [...groups].map(([g, ds]) => `<h2 class="base-h">${esc(g)}</h2><div class="grid">${ds.map(card).join('')}</div>`).join('')
    || '<p class="empty">Nic w tej grupie.</p>';
}

function renderCrew(items) {
  const rs = list('rangers'), dishes = list('menu');
  $('#nCrew').textContent = rs.length;
  $('#invite').hidden = !DB;
  $('#crew').innerHTML = rs.map(r => {
    const names = xs => xs.map(x => esc(x.name)).join(', ') || 'nic';
    const own = items.filter(i => i.who === r.id), makes = dishes.filter(d => d.who === r.id);
    return `<article class="ranger">${helm(r.color)}<div><h3>${esc(r.nick)}${r.id === me() ? ' (ja)' : ''}</h3>
      <p><b>${PARTY_OVER ? 'Nieodhaczone:' : 'Kupuje:'}</b> ${names(own.filter(i => !i.have))}</p><p><b>${PARTY_OVER ? 'Na imprezę:' : 'Ma u siebie:'}</b> ${names(own.filter(i => i.have))}</p>
      ${makes.length ? `<p><b>${PARTY_OVER ? 'Drinki i dania:' : 'Robi:'}</b> ${names(makes)}</p>` : ''}</div>
      <div class="row">${btn('editRanger', r.id, r.nick, 'Popraw')}${btn('delRanger', r.id, r.nick, 'Usuń')}</div></article>`;
  }).join('') || '<p class="empty">Nikogo tu jeszcze nie ma.</p>';
}

let lastSay = '';
function renderHost(items) {
  if (PARTY_OVER) {
    $('#say').textContent = 'Impreza skończona. Komandor śpi.';
    $('#saySub').textContent = 'Kieliszek pusty, misja wykonana. Lista, menu i ekipa zostają na pamiątkę, ale nic już tu nie zmienisz.';
    return;
  }
  const free = items.filter(i => !i.have && !ranger(i.who)).length;
  const ready = list('menu').filter(d => dishState(d, items) === 'have').length;
  const blocked = {}; // name on list -> how many menu entries wait for it
  for (const d of list('menu')) {
    const lack = new Set((d.ing || []).filter(g => !optional(g) && ingState(g, items).st === 'none').map(g => entry(g)?.[2] || bare(g)));
    lack.forEach(n => { blocked[n] = (blocked[n] || 0) + 1; });
  }
  const top = Object.entries(blocked).sort((a, b) => b[1] - a[1])[0];
  const buying = items.some(i => !i.have);
  const say = !state.created ? 'Nawiązuję łączność…'
    : cheer ? cheer
    : free ? `Rangersi! ${plural(free, 'rzecz czeka', 'rzeczy czekają', 'rzeczy czeka')} na ochotnika.`
    : buying ? 'Rangersi! Wszystko rozdzielone. Teraz do sklepu.' : 'Rangersi! Lodówka pełna. Niech moc będzie z wami.';
  $('#say').textContent = say;
  $('#saySub').textContent = !state.created ? '' : `Z tego, co już mamy, zrobimy ${plural(ready, 'pozycję', 'pozycje', 'pozycji')} z menu.`
    + (top ? ` Na liście nie ma: ${top[0]}. Czeka na to ${plural(top[1], 'pozycja', 'pozycje', 'pozycji')}.` : '');
  $('#sayAct').innerHTML = (top ? `<button data-act="addNamed" data-name="${esc(top[0])}" data-k="z">Dodaj do zakupów: ${esc(top[0])}</button>` : '')
    + (state.created ? `<button class="alt" data-act="call" data-k="call">Wezwij maszyny</button><button class="alt" data-act="sound" data-k="sound" aria-pressed="${soundOn()}">Dźwięk: ${soundOn() ? 'wł.' : 'wył.'}</button>` : '');
  if (say !== lastSay) {
    lastSay = say;
    const z = $('#host'); z.classList.remove('speaking'); void z.getBoundingClientRect(); z.classList.add('speaking');
  }
}

function renderNet() {
  $('#net').textContent = !DB ? 'Wersja demo: zmiany widać tylko na tym urządzeniu.' : room && !live ? 'Łączę z bazą…' : '';
}

function render() {
  // Do not pull an open dropdown from under someone when another person's change arrives.
  if (document.activeElement?.matches?.('select[data-assign]')) { stale = true; return; }
  stale = false;
  const focus = document.activeElement?.dataset?.k;
  const items = list('items');
  const r = ranger(me()), [, bg, ink] = COLORS[r?.color] || COLORS.red;
  document.documentElement.style.setProperty('--me', bg);
  document.documentElement.style.setProperty('--me-ink', ink);
  $('#meBtn').innerHTML = `${helm(r?.color)}<span>${r ? esc(r.nick) : 'Kim jesteś?'}</span>`;
  $('#meBtn').setAttribute('aria-label', r ? `Jesteś: ${r.nick}. Zmień` : 'Kim jesteś?');
  renderNet(); renderHost(items); renderList(items); renderMenu(items); renderCrew(items);
  for (const t of ['list', 'menu', 'crew']) {
    $(`#p-${t}`).hidden = t !== tab;
    $(`#tab-${t}`).setAttribute('aria-selected', t === tab);
  }
  if (focus) document.querySelector(`[data-k="${CSS.escape(focus)}"]`)?.focus({ preventScroll: true });
}

/* ---------- Actions ---------- */

let toastTimer;
function toast(text, undo) {
  const t = $('#toast');
  t.textContent = text;
  if (undo) {
    const b = document.createElement('button');
    b.textContent = 'Cofnij';
    b.onclick = () => { t.textContent = ''; save(undo, true); };
    t.append(b);
  }
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.textContent = ''; }, 6000);
}

function addItem(name, qty = '', cat = 'inne') {
  if (list('items').some(i => norm(i.name) === norm(name))) return toast(`${name}: to już jest na liście.`), false;
  save({ [`items/${uid()}`]: item(name, qty, cat) });
  toast(`Dodane do zakupów: ${name}`);
  return true;
}

function remove(kind, id) {
  const old = state[kind]?.[id];
  if (!old) return;
  const changes = { [`${kind}/${id}`]: null }, undo = { [`${kind}/${id}`]: old };
  if (kind === 'rangers') for (const k of ['items', 'menu']) for (const x of list(k)) {
    if (x.who === id) { changes[`${k}/${x.id}/who`] = null; undo[`${k}/${x.id}/who`] = id; }
  }
  save(changes);
  toast(`Usunięte: ${old.name || old.nick}`, undo);
}

let asked = false;
function askWho() { if (!PARTY_OVER && !asked && !ranger(me())) { asked = true; openWho(); } }

function openWho(editId) {
  const f = $('#fWho'), r = editId && ranger(editId), rs = list('rangers');
  f.reset();
  f.id.value = editId || '';
  $('#hWho').textContent = r ? 'Popraw rangersa' : 'Kim jesteś?';
  $('#hNew').hidden = !!r;
  f.querySelector('.go').textContent = r ? 'Zapisz' : 'Morfujemy!';
  $('#whoList').innerHTML = r ? '' : rs.map(x => `<button data-act="iam" data-id="${esc(x.id)}">${helm(x.color)}${esc(x.nick)}</button>`).join('');
  const taken = rs.map(x => x.color);
  const pick = r?.color || Object.keys(COLORS).find(c => !taken.includes(c)) || 'red';
  $('#colors').innerHTML = Object.entries(COLORS).map(([c, [n]]) =>
    `<label title="${n}"><input type="radio" name="color" value="${c}" aria-label="${n}"${c === pick ? ' checked' : ''}><span>${helm(c)}</span></label>`).join('');
  if (r) f.nick.value = r.nick;
  if (!$('#dWho').open) $('#dWho').showModal();
}

function become(id) {
  mem.set('party-me', id);
  $('#dWho').close();
  render();
  const m = $('#morph'); m.classList.remove('on'); void m.offsetWidth; m.classList.add('on');
}

const acts = {
  who: () => openWho(),
  close: b => b.closest('dialog').close(),
  iam: b => become(b.dataset.id),
  claim(b) {
    if (!ranger(me())) return openWho();
    save({ [`items/${b.dataset.id}/who`]: me() });
    toast(`Bierzesz: ${state.items[b.dataset.id].name}`, { [`items/${b.dataset.id}/who`]: null });
  },
  tick(b) {
    const { id } = b.dataset, x = state.items?.[id];
    if (!x) return;
    save({ [`items/${id}/have`]: !x.have });
    toast(x.have ? `Wraca na zakupy: ${x.name}` : `Mamy to: ${x.name}`, { [`items/${id}/have`]: !!x.have });
  },
  delItem: b => remove('items', b.dataset.id),
  delMenu: b => remove('menu', b.dataset.id),
  delRanger: b => remove('rangers', b.dataset.id),
  editRanger: b => openWho(b.dataset.id),
  editItem(b) {
    const x = state.items[b.dataset.id], f = $('#fItem');
    f.id.value = b.dataset.id;
    for (const k of ['name', 'qty', 'cat', 'note']) f.elements[k].value = x[k] || '';
    $('#dItem').showModal();
  },
  newMenu() { $('#fMenu').reset(); $('#fMenu').id.value = ''; $('#hMenu').textContent = 'Nowa pozycja w menu'; $('#dMenu').showModal(); },
  editMenu(b) {
    const x = state.menu[b.dataset.id], f = $('#fMenu');
    f.id.value = b.dataset.id;
    for (const k of ['name', 'type', 'note']) f.elements[k].value = x[k] || '';
    f.ing.value = (x.ing || []).join('\n');
    $('#hMenu').textContent = 'Popraw pozycję w menu';
    $('#dMenu').showModal();
  },
  addIng(b) { const g = state.menu[b.dataset.id].ing[b.dataset.i], e = entry(g); addItem(e?.[2] || bare(g), '', e?.[3]); },
  addNamed(b) { addItem(b.dataset.name, '', entry(b.dataset.name)?.[3]); },
  async invite() {
    try { await navigator.clipboard.writeText(location.href); toast('Link skopiowany. Wrzuć go ekipie na czat.'); }
    catch { toast(`Skopiuj adres tej strony: ${location.href}`); }
  },
  async newRoom() {
    const code = uid(20), fresh = freshParty();
    try {
      const r = await fetch(`${DB}/rooms/${code}.json`, { method: 'PUT', body: JSON.stringify(fresh) });
      if (!r.ok) throw new Error(r.status);
      $('#dRoom').close();
      state = fresh;
      enter(code);
    } catch { toast('Baza nie odpowiada. Sprawdź adres w config.js i reguły bazy.'); }
  },
};

document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.act) acts[b.dataset.act](b);
  else if (b.dataset.tab) { tab = b.dataset.tab; render(); }
  else if (b.dataset.filter) { if (b.closest('#listFilter')) listFilter = b.dataset.filter; else menuFilter = b.dataset.filter; render(); }
});
document.querySelector('.tabs').addEventListener('keydown', e => {
  const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
  if (!d) return;
  const t = ['list', 'menu', 'crew'];
  tab = t[(t.indexOf(tab) + d + 3) % 3];
  render(); $(`#tab-${tab}`).focus();
});
document.addEventListener('change', e => {
  const s = e.target;
  if (!s.matches('select[data-assign]')) return;
  const key = s.dataset.k;
  s.blur();
  save({ [`${s.dataset.assign}/${s.dataset.id}/who`]: s.value || null });
  document.querySelector(`[data-k="${CSS.escape(key)}"]`)?.focus({ preventScroll: true });
});
document.addEventListener('focusout', () => setTimeout(() => { if (stale) render(); }));

const onSubmit = (sel, fn) => $(sel).addEventListener('submit', e => {
  e.preventDefault();
  fn(e.target, Object.fromEntries([...new FormData(e.target)].map(([k, v]) => [k, v.trim()])));
});
onSubmit('#addItem', (f, d) => {
  if (d.name && addItem(d.name, d.qty, d.cat)) { f.elements.name.value = ''; f.elements.qty.value = ''; f.elements.name.focus(); }
});
$('#addItem').elements.name.addEventListener('input', e => {
  const cat = entry(e.target.value)?.[3];
  if (cat) $('#addItem').elements.cat.value = cat;
});
onSubmit('#fItem', (f, d) => {
  if (!d.name) return;
  $('#dItem').close();
  if (state.items?.[d.id]) save(Object.fromEntries(['name', 'qty', 'cat', 'note'].map(k => [`items/${d.id}/${k}`, d[k]])));
});
onSubmit('#fMenu', (f, d) => {
  const ing = d.ing.split('\n').map(s => s.trim()).filter(Boolean);
  if (!d.name || !ing.length) return;
  $('#dMenu').close();
  const old = state.menu?.[d.id];
  save({ [`menu/${d.id || uid()}`]: { base: '', who: null, ...old, name: d.name, type: d.type, note: d.note, ing } });
});
onSubmit('#fWho', (f, d) => {
  if (!d.nick) return;
  if (list('rangers').some(r => r.id !== d.id && norm(r.nick) === norm(d.nick))) return toast(`${d.nick}: taka ksywka już jest.`);
  const id = d.id || uid();
  save({ [`rangers/${id}`]: { nick: d.nick, color: d.color } });
  if (d.id) $('#dWho').close(); else become(id);
});

$('#dRoom').addEventListener('cancel', e => e.preventDefault());
for (const s of document.querySelectorAll('select[name=cat]')) s.innerHTML = Object.entries(CATS).map(([k, t]) => `<option value="${k}">${t}</option>`).join('');

const now = new Date(), eve = new Date(now.getFullYear(), 11, 31);
const days = Math.round((eve - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5);
$('#count').textContent = PARTY_OVER ? '' : days === 0 ? 'To dziś!' : days <= 60 ? `Do imprezy ${plural(days, 'dzień', 'dni', 'dni')}` : '';

