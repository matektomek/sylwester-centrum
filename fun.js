'use strict';
// The host's moods, the party robot and the sounds. Robot, names and music are original to this page.

const GOLD_COUNT = 5;          // this many different adds / claims...
const GOLD_WINDOW = 60_000;    // ...within this time turns the host golden
const CALL_COOLDOWN = 10_000;

/* ---------- Sound (only ever played for the person who caused it) ---------- */

let audio;
const soundOn = () => mem.get('party-sound') !== 'off';

function tone(at, midi, len, type, vol) {
  const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + 0.05 + at;
  o.type = type;
  o.frequency.value = 440 * 2 ** ((midi - 69) / 12);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.015);
  g.gain.setValueAtTime(vol, t + len * 0.7);
  g.gain.linearRampToValueAtTime(0, t + len);
  o.connect(g).connect(audio.destination);
  o.start(t); o.stop(t + len + 0.02);
}
function drum(at, vol, freq) {
  const len = 0.12, b = audio.createBuffer(1, audio.sampleRate * len, audio.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
  const s = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain();
  s.buffer = b; f.type = 'lowpass'; f.frequency.value = freq; g.gain.value = vol;
  s.connect(f).connect(g).connect(audio.destination);
  s.start(audio.currentTime + 0.05 + at);
}
function play(tune) {
  if (!soundOn()) return;
  try {
    audio ??= new AudioContext();
    audio.resume();
    tune();
  } catch { /* no audio here: the show goes on silently */ }
}

const chime = () => [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => tone(i * 0.07, 60 + n, 0.3, 'triangle', 0.1));

function fanfare() {
  const b = 0.2; // one eighth note
  // [start, pitch, length] in eighths: four bars, C - F - G - C
  const lead = [[0, 67, 1], [1, 72, 1], [2, 76, 1], [3, 79, 3], [6, 76, 2], [8, 77, 1], [9, 81, 2], [11, 79, 1], [12, 77, 2], [14, 74, 2],
    [16, 79, 1], [17, 77, 1], [18, 79, 1], [19, 83, 3], [22, 81, 2], [24, 84, 2], [26, 79, 1], [27, 84, 5]];
  for (const [s, p, l] of lead) { tone(s * b, p, l * b, 'square', 0.05); tone(s * b, p - 12, l * b, 'sawtooth', 0.035); }
  [36, 41, 43, 36].forEach((root, bar) => {
    for (let i = 0; i < 8; i++) tone((bar * 8 + i) * b, root + (i % 4 === 3 ? 7 : 0), b * 0.9, 'triangle', 0.15);
    for (let i = 0; i < 8; i += 2) drum((bar * 8 + i) * b, i % 4 ? 0.25 : 0.6, i % 4 ? 6000 : 220);
  });
}

/* ---------- The host's moods ---------- */

let cheer = null, moodTimer;
function mood(name, text, ms) {
  const tube = $('.tube');
  if (name === 'happy' && tube.classList.contains('gold')) return;
  tube.classList.remove('happy', 'gold');
  void tube.offsetWidth; // restart the animation
  tube.classList.add(name);
  cheer = text;
  renderHost(list('items'));
  clearTimeout(moodTimer);
  moodTimer = setTimeout(() => { tube.classList.remove('happy', 'gold'); cheer = null; renderHost(list('items')); }, ms);
}

/* ---------- Party robot ---------- */

const INK = 'stroke="#141a26" stroke-width="5" stroke-linejoin="round"';
// Each part is drawn where it ends up. --x/--y is where it parks first, --fx where it drives in from.
const PARTS = [
  ['-250px', '-20px', '-700px', // left leg: shaker
    `<path d="M312 430h66l-8 130h-50z" fill="#aab4c0" ${INK}/><path d="M318 402h54l8 30h-70z" fill="#2a2f3a" ${INK}/><path d="M298 558h86v24h-86z" fill="#2a2f3a" ${INK}/><path d="M330 452l3 84" stroke="#fff" stroke-width="7"/>`],
  ['250px', '-20px', '700px', // right leg: shaker
    `<path d="M422 430h66l-8 130h-50z" fill="#aab4c0" ${INK}/><path d="M428 402h54l8 30h-70z" fill="#2a2f3a" ${INK}/><path d="M416 558h86v24h-86z" fill="#2a2f3a" ${INK}/><path d="M440 452l3 84" stroke="#fff" stroke-width="7"/>`],
  ['0px', '60px', '-900px', // body: fridge
    `<rect x="308" y="196" width="184" height="212" rx="16" fill="#1c55c9" ${INK}/><path d="M308 268h184" ${INK}/><path d="M330 216v34M330 288v66" stroke="#fff" stroke-width="10" stroke-linecap="round"/><path d="M416 292l34 34-34 34-34-34z" fill="#fff" ${INK}/><text x="416" y="337" text-anchor="middle" font-size="30" font-weight="800" fill="#141a26">27</text>`],
  ['-120px', '-120px', '-900px', // left arm: grill
    `<path d="M308 232h-56v34" fill="none" stroke="#2a2f3a" stroke-width="20"/><path d="M178 266h132c0 62-28 88-66 88s-66-26-66-88z" fill="#d91e2e" ${INK}/><path d="M170 266h148" stroke="#141a26" stroke-width="12" stroke-linecap="round"/><g class="fire"><path d="M206 258c-14-26 8-30 4-54 22 16 26 34 14 54zM250 258c-12-32 12-38 8-66 26 22 32 44 14 66z" fill="#f58220" ${INK}/></g>`],
  ['120px', '-120px', '900px', // right arm: lime
    `<path d="M492 232h56v40" fill="none" stroke="#2a2f3a" stroke-width="20"/><circle cx="556" cy="318" r="62" fill="#0c7a43" ${INK}/><circle cx="556" cy="318" r="46" fill="#d6f08a"/><path d="M556 272v92M516 295l80 46M516 341l80-46" stroke="#0c7a43" stroke-width="6"/>`],
  ['0px', '-20px', '900px', // head: burger
    `<path d="M336 126c0-48 28-72 64-72s64 24 64 72z" fill="#ffcf1f" ${INK}/><path d="M328 126h144l-12 18-12-12-14 14-14-14-14 14-14-14-14 14-14-14-14 14-14-14z" fill="#3fae5a" ${INK}/><path d="M334 146h132v20H334z" fill="#7a3b1d" ${INK}/><path d="M338 166h124c0 22-10 32-26 32h-72c-16 0-26-10-26-32z" fill="#ffcf1f" ${INK}/><path class="eyes" d="M362 92l28 10-4 12h-22zM438 92l-28 10 4 12h22z" fill="#fff" ${INK}/>`],
];

let showTimer;
function endShow() { clearTimeout(showTimer); $('#show').hidden = true; $('#show').innerHTML = ''; }

function robot(caller) {
  const box = $('#show');
  if (!box.hidden) return;
  const sparks = Array.from({ length: 14 }, (_, i) => {
    const a = i / 14 * 2 * Math.PI, x = 400 + Math.cos(a) * 340, y = 310 + Math.sin(a) * 265;
    return `<path d="M${x} ${y - 20}l13 20-13 20-13-20z" fill="${['#ffcf1f', '#fff', '#f284b6'][i % 3]}" style="animation-delay:${3.3 + (i % 5) * 0.12}s"/>`;
  }).join('');
  box.innerHTML = `<p class="call">${esc(caller)}</p>
    <svg viewBox="0 0 800 620" aria-hidden="true"><g class="sparks">${sparks}</g>
    ${PARTS.map(([x, y, fx, art], i) => `<g class="part" style="--x:${x};--y:${y};--fx:${fx};animation-delay:${i * 0.09}s">${art}</g>`).join('')}</svg>
    <p class="name">Sylwestron gotowy!</p>`;
  box.hidden = false;
  showTimer = setTimeout(endShow, 7000);
}
$('#show').addEventListener('click', endShow);
addEventListener('keydown', e => { if (e.key === 'Escape') endShow(); });

let lastCall = 0;
acts.call = () => {
  const wait = CALL_COOLDOWN - (Date.now() - lastCall);
  if (wait > 0) return toast(`Maszyny tankują. Jeszcze ${Math.ceil(wait / 1000)} s.`);
  lastCall = Date.now();
  save({ call: { by: me() || '', at: Date.now() } });
};
acts.sound = () => { mem.set('party-sound', soundOn() ? 'off' : 'on'); render(); };

/* ---------- Triggers: compare the party before and after each change ---------- */

let seen = null;
const recent = new Map(); // what happened -> when, so toggling one item cannot farm gold

// mine: this device made the change, so sound is welcome. quiet: undo and similar, no show.
function react(mine, quiet) {
  if (PARTY_OVER) return;
  const items = list('items'), who = new Map(items.map(i => [i.id, ranger(i.who) ? i.who : null]));
  const free = items.filter(i => !i.have && !who.get(i.id)).length;
  const before = seen;
  seen = { who, free, call: state.call?.at || 0 };
  if (!before || quiet) return;

  const claimed = items.filter(i => who.get(i.id) && who.get(i.id) !== before.who.get(i.id));
  const added = items.filter(i => !before.who.has(i.id));
  const now = Date.now();
  claimed.forEach(i => recent.set(`who ${i.id}`, now));
  added.forEach(i => recent.set(`add ${i.id}`, now));
  for (const [k, t] of recent) if (now - t > GOLD_WINDOW) recent.delete(k);

  if (recent.size >= GOLD_COUNT) {
    recent.clear();
    mood('gold', 'Złota moc, poziom 1!', 5500);
    if (mine) play(chime);
  } else if (claimed.length) {
    const c = claimed[claimed.length - 1];
    mood('happy', `${ranger(c.who).nick} bierze: ${c.name}. Wybornie!`, 3800);
  }

  const called = seen.call > before.call, allTaken = claimed.length && before.free && !free;
  if (called || allTaken) {
    const nick = called ? ranger(state.call.by)?.nick : null;
    if (mine) play(fanfare);
    robot(allTaken ? 'Wszystko rozdzielone!' : `${nick || 'Ktoś'} wzywa maszyny!`);
  }
}

start();
