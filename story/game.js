const SHP = {
  single: '00',
  H: '00,10',
  short: '00,10,20',
  V: '00,01,11',
  I: '00,10,20,30',
  O: '00,10,01,11',
  T: '00,10,20,11',
  L: '00,01,02,12',
  S: '10,20,01,11',
  longL: '00,01,02,03,13',
  hook: '00,10,20,21,22',
  fork: '00,20,01,11,21',
  plus: '10,01,11,21,12',
  wideT: '00,10,20,11,12',
  offset: '00,10,20,30,01',
  Z: '00,10,11,12,22',
}
const $ = (q) => document.querySelector(q),
  canvas = $('canvas'),
  overlay = $('#overlay'),
  hud = $('#hud')
const names = [
  'Collapsed Mine',
  'Mine Mouth',
  'Clover Road',
  'Cloverbridge Village',
  'Collapsed Mine',
]
const people = [
  ['Audino', 8, 30, 'Come sit a moment. I’ll check that bandage.'],
  [
    'Kecleon',
    31,
    21,
    'Fresh stock on the next cart. If Bibarel lets it across that bridge.',
  ],
  [
    'Torkoal',
    10,
    21,
    'That seam hasn’t opened a hair. Bring it back if it does.',
  ],
  [
    'Eldegoss',
    9,
    13,
    'We built the square around this spring. Even in winter the water’s warm.',
  ],
  [
    'Greedent',
    28,
    13,
    'Something’s been stripping my trees. Whole branches, mind you.',
  ],
  [
    'Pelipper',
    23,
    28,
    'Still no answer from the castle. I’ve a whole sack of letters for the guard.',
  ],
  ['Bibarel', 17, 32, 'Steady on the edge there. Mortar’s still wet.'],
  [
    'Leavanny',
    31,
    30,
    'This little pouch? Orchard work. Three pockets, so the berries don’t bruise.',
  ],
  [
    'Furret',
    14,
    17,
    'You came over the ridge? We heard the mine come down from here.',
  ],
  [
    'Poliwhirl',
    4,
    31,
    'See those rings under the bridge? That’s where the big ones hide.',
  ],
  [
    'Miltank',
    28,
    21,
    'I’ve left fresh milk with Audino. She never remembers breakfast.',
  ],
  ['Swablu', 17, 9, 'A tiny feather settles on the head of your hammer.'],
  [
    'Wooper',
    34,
    31,
    'I counted the stones in the river! Then the river moved them.',
  ],
  [
    'Skwovet',
    25,
    14,
    'Greedent thinks it was me. I can’t even reach those branches!',
  ],
  [
    'Rookidee',
    20,
    6,
    'At dusk you can hear metal dragging on stone up at the castle. Someone’s still on guard.',
  ],
  [
    'Carbink',
    11,
    30,
    'I’ve tried every crystal in the village. There’s still no answer.',
  ],
]
const dirs = [
    [0, 1],
    [-1, 0],
    [0, -1],
    [1, 0],
  ],
  pos = (x, y) => ({ x, y }),
  same = (a, b) => a.x === b.x && a.y === b.y
const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y)
const unit = (n, x, y, h = 1) => ({ n, x, y, h, max: h, d: 0, cd: 1 })
const mobs = {
  0: [['Zubat', 11, 5, 40]],
  4: [
    ['Geodude', 11, 9, 60],
    ['Zubat', 6, 5, 40],
    ['Sableye', 14, 4, 210],
  ],
  1: [['Onix', 11, 5, 420]],
  2: [
    ['Rattata', 19, 10, 26],
    ['Poochyena', 40, 10, 32],
  ],
  3: [],
}
const residents = () =>
  s.map === 3
    ? people.map(([n, x, y]) => unit(n, x, y))
    : s.map === 0
      ? [unit('Carbink', 10, 9)]
      : s.map === 2 && !s.sent
        ? [unit('Carbink', 2, 9), unit('Carbink', 3, 12), unit('Carbink', 5, 9)]
        : []

// Outdoor dimensions are in world pixels. One horizontal tile is 64px.
const outdoors = {
  2: { width: 3840, height: 1170, start: pos(3, 10), exit: pos(59, 10) },
  3: { width: 2496, height: 2484, start: pos(19, 39), exit: pos(19, 2) },
}
const gate = () => outdoors[s.map]?.exit ?? pos(11, 2)
const villageSolids = [
  // Bollards, quayside railings and lamp bases
  [16, 16, 31, 31],
  [22, 22, 31, 31],
  [16, 16, 25, 25],
  [22, 22, 25, 25],
  [14, 14, 23, 23],
  [24, 24, 23, 23],
  [14, 14, 14, 14],
  [24, 24, 14, 14],
  [16, 16, 4, 7],
  [22, 22, 4, 7],
  [16, 16, 13, 13],
  [22, 22, 13, 13],
  [26, 26, 20, 20],

  [2, 15, 2, 12],
  [23, 36, 2, 12], // elder's house and orchard
  [2, 12, 14, 20],
  [26, 36, 14, 20], // furnace and market
  [16, 22, 17, 20],
  [17, 21, 16, 16],
  [17, 21, 21, 21], // fountain
  [3, 11, 22, 29],
  [12, 12, 24, 27], // clinic and sign
  [27, 35, 22, 29],
  [25, 25, 24, 26], // tailor
]
function floor(x, y) {
  if (s.map === 2)
    return x >= 1 && x <= 59 && y >= 9 && y <= 12 && (x < 58 || y === 10)
  if (s.map === 3) {
    if (y >= 32) return y <= 43 && Math.abs(x - 19) <= 2
    if (y <= 3) return y >= 2 && x === 19
    if (x < 2 || x > 36) return false
    // Each rectangle includes the roof, steps and props beside the building.
    return !villageSolids.some(
      ([l, r, top, bottom]) => x >= l && x <= r && y >= top && y <= bottom,
    )
  }
  if (x < 0 || x > 22 || y < 2 || y > 13) return false
  let w = Math.abs(x - 11)
  if (y === 2) return w <= 1
  if (s.map === 4 && y === 6 && (x === 7 || x === 8 || x === 15)) return false
  return w <= [0, 0, 1, 3, 5, 6, 6, 7, 8, 8, 7, 6, 5, 2][y]
}
const far = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y))
function clear(a, b) {
  let l = far(a, b)
  for (let i = 1; i <= l; i++)
    if (
      !floor(
        Math.round(a.x + ((b.x - a.x) * i) / l),
        Math.round(a.y + ((b.y - a.y) * i) / l),
      )
    )
      return false
  return true
}
let s,
  p,
  mode,
  slot,
  aim = null,
  selected = -1,
  scene = [],
  after,
  fx = [],
  checkpoint,
  toastTimer,
  db,
  slots = [],
  audio
let settings = { sound: true, grid: false }
try {
  Object.assign(settings, JSON.parse(localStorage.getItem('tinkPrefs')))
} catch {}
function tone(f = 440, d = 0.12, v = 0.045) {
  if (!settings.sound || !audio) return
  const o = audio.createOscillator(),
    g = audio.createGain(),
    t = audio.currentTime
  o.type = 'triangle'
  o.frequency.value = f
  o.connect(g)
  g.connect(audio.destination)
  g.gain.setValueAtTime(v, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + d)
  o.start()
  o.stop(t + d)
}
function unlock() {
  audio ??= new AudioContext()
  audio.resume()
}
setInterval(() => {
  if (!audio || !settings.sound || document.hidden) return
  let notes =
    s && s.map !== 2 && s.map !== 3
      ? [147, 220, 294, 330, 440]
      : [196, 247, 294, 392, 440, 494, 587]
  let beat = Math.floor(Date.now() / 1800)
  tone(notes[[0, 2, 3, 1, 4, 2, 3, 2][beat % 8]], 3.4, 0.022)
  if (beat % 4 === 0) tone(notes[0] / 2, 6, 0.03)
}, 1800)
function toast(t) {
  let el = $('#toast')
  el.textContent = t
  el.className = 'show'
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (el.className = ''), 2300)
}
function screen(m, html = '', cl = '') {
  if (m !== 'play') stopWalking()
  mode = m
  overlay.className = cl
  overlay.innerHTML = html
  hud.hidden = m !== 'play'
  if (m !== 'play') $('#toast').className = ''
  if (m === 'play') refresh()
}
const btn = (label, action, cls = '') =>
  `<button class="${cls}" onclick="${action}">${label}</button>`
const panel = (name, html) => `<div class="panel"><h2>${name}</h2>${html}</div>`
function home() {
  s = p = null
  fx = []
  aim = null
  screen(
    'title',
    '<nav>' +
      btn('Continue', 'files(false)') +
      btn('New Game', 'files(true)') +
      btn('Settings', 'prefs()') +
      btn('Credits', 'credits()') +
      '</nav>',
    'title',
  )
  const buttons = [...overlay.querySelectorAll('button')]
  buttons[slots.some(Boolean) ? 0 : 1].className = 'active'
  for (let b of buttons)
    b.onmouseenter = () =>
      buttons.forEach((v) => (v.className = v === b ? 'active' : ''))
}
function credits() {
  screen(
    'credits',
    panel(
      'Fragments of Memory',
      `A non-commercial fan game<br>Sprites and portraits • PMDCollab and contributors<p><a href="story/credits.txt" target="_blank">Artist credits</a><a href="story/license.md" target="_blank">License</a><a href="story/OFL.txt" target="_blank">Pixelify Sans</a></p><p><a href="arena.html">Original arena</a><a href="tinkaton_prologue.html">Earlier prologue</a></p>` +
        btn('Back', 'home()'),
    ),
  )
}
function prefs() {
  screen(
    'prefs',
    panel(
      'Settings',
      ['sound', 'grid']
        .map((k, i) =>
          btn(
            ['Sound', 'Always show grid'][i] +
              ' • ' +
              (settings[k] ? 'On' : 'Off'),
            "togglePref('" + k + "')",
          ),
        )
        .join('') +
        '<p>WASD Move • F Talk • Space Attack • Q Wait<br>1–4 Aim • Click Cast • Right click Cancel<br>E Hammercraft • Esc Menu</p>' +
        btn('Back', 'back()'),
    ),
  )
}
function togglePref(k) {
  settings[k] = !settings[k]
  try {
    localStorage.setItem('tinkPrefs', JSON.stringify(settings))
  } catch {}
  prefs()
}
function journal() {
  const list = [
    'Speak to Carbink',
    'Clear the mine',
    'Reach Cloverbridge',
    'Visit Audino',
    'Show Torkoal the hammer',
  ]
  const flags = [s.rescue, s.rescued, s.map === 3, s.doctor, s.finish]
  screen(
    'journal',
    panel(
      'Journal',
      list
        .map((v, i) =>
          flags[i]
            ? '<p>✓ ' + v + '</p>'
            : i === flags.findIndex((a) => !a)
              ? '<p><b>◆ ' + v + '</b></p>'
              : '',
        )
        .join('') +
        '<hr>Rock Smash • 3 MP • Two tiles ahead' +
        (s.level >= 5
          ? '<br>Brutal Swing • 5 MP • All eight surrounding tiles'
          : '') +
        (s.splinter
          ? '<p>Black splinter • Lodged in the broken hammer</p>'
          : '<br>') +
        btn('Back', 'pause()'),
    ),
  )
}
function back() {
  s ? pause() : home()
}
function pause() {
  aim = null
  screen(
    'pause',
    panel(
      'Adventure',
      goal() +
        '<p>' +
        btn('Resume', 'resume()') +
        btn('Journal', 'journal()') +
        btn('Hammercraft', 'forge()') +
        btn('Settings', 'prefs()') +
        '</p>' +
        btn('Save game', 'manual()') +
        btn('Export .sav', 'download()') +
        btn('Return to title', 'quit()'),
    ),
  )
}
function quit() {
  screen(
    'quit',
    panel(
      'Return to title?',
      'Unsaved progress will be lost.<p>' +
        btn('Stay', 'pause()') +
        btn('Leave', 'home()') +
        '</p>',
    ),
  )
}
const resume = () => screen('play')
const data = () => structuredClone({ version: 1, s, checkpoint })
function persist(i, v) {
  slots[i] = v
  if (!db) {
    toast('Session only • export a .sav backup')
    return
  }
  const tx = db.transaction('saves', 'readwrite'),
    saves = tx.objectStore('saves')
  const old = saves.get(i)
  old.onsuccess = () => {
    if (old.result) saves.put(old.result, 'backup' + i)
    saves.put(v, i)
  }
  tx.onabort = () => toast('Save failed • export a backup')
  tx.oncomplete = () => {
    if (mode === 'play') toast('◆  Saved to file ' + (i + 1))
  }
}
function save(anchor = false) {
  if (anchor) checkpoint = structuredClone(s)
  persist(slot, data())
}
function manual() {
  if (battle()) return toast('Finish the encounter first')
  resume()
  save()
}
function download() {
  if (battle()) return toast('Finish the encounter first')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data())]))
  a.download = 'Fragments-' + (slot + 1) + '.sav'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1500)
}
function files(fresh) {
  screen(
    'files',
    panel(
      fresh ? 'New Game' : 'Continue',
      [0, 1, 2]
        .map((i) => {
          const v = slots[i]?.s
          return (
            '<p>' +
            btn(
              'File ' +
                (i + 1) +
                '　' +
                (v ? names[v.map] + '　Lv. ' + v.level : 'Empty'),
              fresh
                ? 'begin(' + i + ')'
                : v
                  ? 'restore(' + i + ')'
                  : "toast(\'Empty slot\')",
            ) +
            (!fresh && !v ? btn('Import', 'importFile(' + i + ')') : '') +
            '</p>'
          )
        })
        .join('') + btn('Back', 'home()'),
    ),
  )
}
function importFile(i) {
  let input = document.createElement('input')
  input.type = 'file'
  input.accept = '.sav'
  input.onchange = async () => {
    try {
      let v = JSON.parse(await input.files[0].text())
      if (v.version !== 1 || JSON.stringify(v).length > 500000) throw Error()
      for (const q of [v.s, v.checkpoint]) {
        if (
          ![
            q.map,
            q.level,
            q.xp,
            q.mp,
            q.turn,
            q.dir,
            q.p.x,
            q.p.y,
            q.p.h,
            q.p.d,
          ].every(Number.isSafeInteger) ||
          q.level < 1 ||
          q.level > 5 ||
          q.p.h < 1 ||
          q.dir < 0 ||
          q.dir > 3 ||
          !Array.isArray(q.drops)
        )
          throw Error()
        for (let e of q.foes)
          if (
            !mobs[q.map].some((a) => a[0] === e.n) ||
            ![e.x, e.y, e.d, e.h, e.max, e.cd].every(Number.isSafeInteger) ||
            e.warn
          )
            throw Error()
        if (
          !names[q.map] ||
          q.p.n !== 'Tinkaton' ||
          !Number.isInteger(q.level) ||
          !Array.isArray(q.foes) ||
          !Array.isArray(q.bag)
        )
          throw Error()
        for (let b of [...q.bag, ...q.drops.map((z) => z.b)])
          if (
            !b.cells?.length ||
            b.cells.length > 5 ||
            (b.at && ![b.at.x, b.at.y].every(Number.isInteger)) ||
            !Number.isInteger(b.stat) ||
            !stats[b.stat] ||
            !Array.isArray(b.cells) ||
            b.cells.some(
              (c) =>
                !Array.isArray(c) ||
                c.length !== 2 ||
                !c.every(Number.isInteger),
            )
          )
            throw Error()
      }
      persist(i, v)
      files(false)
    } catch {
      toast('Invalid save file')
    }
  }
  input.click()
}
function bind(state) {
  // Old saves use the northbound road and compact town coordinates.
  if (
    outdoors[state.map] &&
    (!state.wide || (state.map === 3 && state.villageVersion !== 2))
  ) {
    state.villageVersion = 2
    state.dir = state.map === 3 ? 2 : 3
    Object.assign(state.p, outdoors[state.map].start, { d: state.dir })
    for (const foe of state.foes) {
      const [, x, y] = mobs[2].find(([name]) => name === foe.n)
      Object.assign(foe, { x, y, active: false })
      delete foe.warn
    }
    state.wide = true
  }
  stopWalking()
  lastMap = -1
  s = state
  p = s.p
  fx = []
  aim = null
  selected = -1
}
function restore(i) {
  slot = i
  const v = structuredClone(slots[i])
  checkpoint = v.checkpoint
  bind(v.s)
  resume()
}
function begin(i) {
  if (slots[i] && !confirm('Replace this adventure?')) return
  slot = i
  bind({
    map: 0,
    p: unit('Tinkaton', 11, 10, 120),
    mp: 20,
    level: 1,
    xp: 0,
    bag: [],
    foes: [],
    drops: [],
    turn: 0,
    dir: 2,
  })
  enter(0)
  save(true)
  canvas.className = ''
  void canvas.offsetWidth
  canvas.className = 'fade'
  say([
    ['Diancie', '…Tinkaton.'],
    ['Diancie', 'If you can hear me, tap the crystal twice.'],
    ['Tinkaton', '…Where am I?'],
    [
      'Diancie',
      'The mine. I sent you down alone to check the seam. You told me the stone was ringing.',
    ],
    [
      'Tinkaton',
      'I remember the roof coming down. I wedged my hammer under a beam and then…',
    ],
    [
      'Diancie',
      'Listen. There’s another voice on the line. If it sounds like me, don’t—',
    ],
    [
      '',
      'A second voice repeats the last word. Then every crystal falls silent.',
    ],
    ['Tinkaton', 'The head’s split right through. What’s holding it together?'],
    ['Carbink', 'Over here! Can you stand?   [WASD] Move   [F] Talk'],
  ])
}
function say(lines, done = resume) {
  scene = lines
  after = done
  next()
}
function next() {
  if (!scene.length) return after()
  const [n, t] = scene.shift()
  screen(
    'dialog',
    `<div class="panel dialog">${cast[n] ? `<img src="story/${n}face.png">` : ''}<div><b>${n}</b><br>${t}</div></div>`,
    'story',
  )
  tone(520, 0.07)
}
function enter(m) {
  motion.delete(p)
  s.map = m
  s.foes = mobs[m].map((a) => unit(...a))
  s.drops = []
  s.turn = 0
  s.dir = 2
  aim = null
  fx = []
  s.wide = !!outdoors[m]
  if (m === 2) s.dir = 3
  s.villageVersion = 2
  Object.assign(p, outdoors[m]?.start ?? pos(11, m === 0 ? 10 : 12), {
    d: s.dir,
  })
  stopWalking()
  if (m === 4)
    s.drops = [
      { x: 6, y: 9, b: block(1, 'V') },
      { x: 16, y: 8, b: block(0, 'H') },
    ]
  if (m === 1) s.drops = [{ x: 8, y: 10, b: block(2, 'H') }]
}
function advance() {
  if (s.map === 0 && !s.rescue) return toast('Speak to Carbink first')
  if (s.foes.length && s.map !== 2)
    return toast('Clear the passage for the Carbink')
  if (s.map === 3)
    return say([
      [
        'Tinkaton',
        s.finish
          ? 'The castle can wait until morning.'
          : 'I should check on the others before I take the castle road.',
      ],
    ])
  if (s.map === 0) {
    enter(4)
    return say([
      ['Tinkaton', 'The rail line’s buried. I’ll have to cut straight across.'],
      [
        '',
        'Step onto loose Fragments to collect them. Q waits one turn. Each turn restores 1 MP.',
      ],
    ])
  }
  if (s.map === 4) {
    enter(1)
    return say([
      ['Tinkaton', 'Daylight. Just beyond those rocks.'],
      ['', 'The ground shifts. Two eyes open in the rubble.'],
    ])
  }
  if (s.map === 1) {
    enter(2)
    heal()
    s.rescued = true
    return say(
      [
        ['Carbink', 'That’s everyone. Hold still, your head’s bleeding.'],
        ['', 'A cool light closes the cut. HP and MP restored.'],
        [
          'Carbink',
          'Follow the road east to Cloverbridge Village. Ask for Audino across the bridge.',
        ],
        ['Tinkaton', 'And if you hear Diancie… tell her I made it out.'],
      ],
      () => {
        resume()
        save(true)
      },
    )
  }
  enter(3)
  s.xp = Math.max(s.xp, 400)
  levelUp()
  save(true)
  say([
    [
      'Carbink',
      'There you are! Audino’s at the clinic. Turn left after the bridge.',
    ],
    [
      '',
      'Cloverbridge Village • Town recovery unlocked. You learned Brutal Swing.',
    ],
  ])
}
const stats = ['DEF', 'HP', 'ATK', 'MP', 'Crit damage', 'Crit chance'],
  values = [3, 20, 10, 4, 2, 1],
  colors = ['#83829a', '#839f73', '#c25f54', '#5585bb', '#ad62ae', '#dda04c']
function block(stat, shape) {
  const b = { stat, cells: SHP[shape].split(',').map((v) => [+v[0], +v[1]]) }
  for (let n = Math.floor(Math.random() * 4); n; n--) rotate(b)
  return b
}
function rotate(b) {
  const h = Math.max(...b.cells.map((c) => c[1]))
  b.cells = b.cells.map(([x, y]) => [h - y, x])
}
function loot() {
  let r = Math.random() * 100
  return block(
    [30, 25, 20, 16, 6, 3].findIndex((w) => (r -= w) < 0),
    Object.keys(SHP)[Math.floor(Math.random() * 16)],
  )
}
const bonus = (k) =>
  s.bag.reduce(
    (v, b) => v + (b.at && b.stat === k ? values[k] * b.cells.length : 0),
    0,
  )
function totals() {
  p.max = 120 + 10 * (s.level - 1) + bonus(1)
  s.maxMP = 20 + bonus(3)
  s.atk = 24 + (s.level - 1) * 4 + bonus(2)
  p.h = Math.min(p.h, p.max)
  s.mp = Math.min(s.mp, s.maxMP)
}
function heal() {
  totals()
  p.h = p.max
  s.mp = s.maxMP
}
function levelUp() {
  while (s.level < 5 && s.xp >= s.level * 100) {
    s.level++
    p.h += 10
    toast('Level ' + s.level + ' • ATK +4   HP +10')
    tone(880, 0.6)
  }
  totals()
}
const labels = (b) =>
  'T1 ' +
  stats[b.stat] +
  ' +' +
  values[b.stat] * b.cells.length +
  (b.stat > 3 ? '%' : '')
const valid = (x, y) => x >= 0 && x < 5 && y >= 0 && y < 5 && (y < 2 || x === 2)
const owner = (x, y) =>
  s.bag.findIndex(
    (b) =>
      b.at && b.cells.some(([a, c]) => b.at.x + a === x && b.at.y + c === y),
  )
function fits(b, x, y) {
  return b.cells.every(
    ([a, c]) =>
      valid(x + a, y + c) &&
      (owner(x + a, y + c) < 0 || s.bag[owner(x + a, y + c)] === b),
  )
}
function place(x, y) {
  let b = s.bag[selected]
  if (!b) return
  if (!fits(b, x, y)) return toast('Choose an open space or rotate with R')
  b.at = pos(x, y)
  selected = -1
  tone(680)
  forge()
}
function lift(i) {
  delete s.bag[i].at
  selected = i
  forge()
}
function forge() {
  if (battle() && mode !== 'dialog') return toast('Finish the encounter first')
  aim = null
  totals()
  let board = '',
    bag = ''
  for (let y = 0; y < 5; y++)
    for (let x = 0; x < 5; x++) {
      if (!valid(x, y)) {
        board += '<span></span>'
        continue
      }
      let i = owner(x, y),
        b = s.bag[i]
      board += `<button draggable="${!!b}" ondragstart="selected=${i};event.dataTransfer.setData('text/plain','piece')" data-x="${x}" data-y="${y}" class="${b ? 'stone' : ''}" style="--c:${colors[b?.stat]}" title="${b ? labels(b) : 'Place here'}" onclick="${b ? 'lift(' + i + ')' : 'place(' + x + ',' + y + ')'}"></button>`
    }
  s.bag.forEach((b, i) => {
    if (b.at) return
    bag += `<button draggable="true" ondragstart="selected=${i};event.dataTransfer.setData('text/plain','piece')" onclick="selected=${i};forge()" class="${selected === i ? 'active' : ''}"><div class="piece">${b.cells.map(([x, y]) => `<i class="stone" style="--c:${colors[b.stat]};grid-area:${y + 1}/${x + 1}"></i>`).join('')}</div>${labels(b)}</button>`
  })
  screen(
    'forge',
    panel(
      'Hammercraft',
      `<div class="work"><div><p>Starter • 13 slots</p><div class="board">${board}</div></div><div>Fragments<div class="bag">${bag || '<p>No loose Fragments</p>'}</div><p>ATK ${s.atk}　DEF ${bonus(0)}　HP ${p.max}　MP ${s.maxMP}<br>Crit ${5 + bonus(5)}%　Crit damage ${150 + bonus(4)}%</p></div></div><small>Drag or select a piece and click its top-left position. Click fitted stone to lift.</small><br>` +
        btn('R  Rotate', 'turnPiece()') +
        btn('E  Done', 'resume()'),
    ),
  )
  overlay.ondragend = () => {
    if (mode === 'forge') forge()
  }
  $('.bag').ondragover = (e) => e.preventDefault()
  $('.bag').ondrop = (e) => {
    e.preventDefault()
    if (s.bag[selected]) lift(selected)
  }
  for (let el of overlay.querySelectorAll('[data-x]')) {
    const x = +el.dataset.x,
      y = +el.dataset.y
    el.ondragover = (e) => {
      e.preventDefault()
      let b = s.bag[selected]
      if (!b) return
      for (let a of overlay.querySelectorAll('[data-x]')) {
        a.classList.remove('valid', 'invalid')
        if (
          b.cells.some(
            ([u, v]) => u + x === +a.dataset.x && v + y === +a.dataset.y,
          )
        )
          a.classList.add(fits(b, x, y) ? 'valid' : 'invalid')
      }
    }
    el.ondrop = (e) => {
      e.preventDefault()
      place(x, y)
    }
  }
}
function turnPiece() {
  if (s.bag[selected] && !s.bag[selected].at) {
    rotate(s.bag[selected])
    forge()
  }
}
function nearby() {
  return residents()
    .sort((a, b) => dist(p, a) - dist(p, b))
    .find((a) => far(p, a) <= 1)
}
function talk(u = nearby()) {
  if (!u) return toast('Move beside a resident first')
  if (s.map === 0 && !s.rescue) {
    s.rescue = true
    s.splinter = true
    s.bag.push(block(2, 'H'), block(0, 'V'))
    selected = 0
    return say(
      [
        [
          'Carbink',
          'Three of us are trapped here. Clear the passage and we can follow once it’s safe.',
        ],
        [
          'Tinkaton',
          'There’s a black splinter in the break. The stone around it fits like a puzzle.',
        ],
        [
          'Carbink',
          'Try these Fragments. Fit the red one for a stronger swing. E opens Hammercraft.',
        ],
        [
          'Carbink',
          'Watch for red tiles. Step clear before your next turn ends. Press 1 to aim Rock Smash, then click to strike.',
        ],
      ],
      forge,
    )
  }
  if (s.map !== 3)
    return say([
      [
        'Carbink',
        s.map === 0
          ? 'We’ll meet you outside. The passage is north.'
          : 'Follow the road east to the bridge.',
      ],
    ])
  if (u.n === 'Audino') {
    heal()
    if (!s.doctor) {
      s.doctor = true
      return say(
        [
          [
            'Audino',
            'Follow my finger. Good. What’s the last thing you remember before the mine?',
          ],
          [
            'Tinkaton',
            'I can tell you how to temper steel. I can’t tell you where my workshop is.',
          ],
          [
            'Audino',
            'Give it time. While you’re here, let Torkoal look at that hammer. His furnace is just north of the clinic.',
          ],
        ],
        () => {
          resume()
          save()
        },
      )
    }
  }
  if (u.n === 'Torkoal' && s.doctor && !s.finish) {
    s.finish = true
    return say(
      [
        ['Torkoal', 'There’s no weld here. See? Light passes right through.'],
        ['Tinkaton', 'Can you get the splinter out?'],
        [
          'Torkoal',
          'I could. Though I think it’s the only thing holding this together.',
        ],
        [
          '',
          'From somewhere beyond the orchard comes the sound of metal dragging across stone.',
        ],
        ['', 'End of the prologue • Cloverbridge Village is yours to explore.'],
      ],
      () => {
        resume()
        save()
      },
    )
  }
  say([[u.n, people.find((a) => a[0] === u.n)[3]]])
}
const awake = (e) =>
  e.active || ((s.map !== 0 || s.rescue) && dist(e, p) <= (s.map === 2 ? 3 : 6))
const battle = () => s.foes.some((e) => e.active)
function goal() {
  if (!s.rescue) return 'Speak to Carbink'
  if (s.map === 2) return 'Follow the road east to the bridge'
  if (s.map === 3)
    return s.finish
      ? 'Explore Cloverbridge Village'
      : s.doctor
        ? 'Find Torkoal north of the clinic'
        : 'Visit the clinic west of the bridge'
  return s.foes.length
    ? 'Clear the way • ' + s.foes.length + ' left'
    : 'Take the north passage'
}
function refresh() {
  totals()
  let bar = (n, a, b, c) =>
    `<div class="bar"><i style="width:${(100 * a) / b}%;background-color:${c}"></i><span>${n}<span>${a} / ${b}</span></span></div>`
  const key = (k, t, a, m) =>
    btn('<kbd>' + k + '</kbd>' + t, a, aim === m ? 'active' : '')
  let note = nearby()
    ? 'F　Talk to ' + nearby().n
    : aim
      ? 'Left click to cast • Right click to cancel'
      : !s.rescue
        ? 'WASD　Move   •   F　Talk'
        : s.foes.some((e) => e.warn)
          ? 'Move clear of red tiles this turn'
          : ''
  const markup = `<div class="status"><img src="story/Tinkatonface.png"><div>Tinkaton　<b>Lv. ${s.level}</b> <small>${s.level < 5 ? (s.xp % 100) + '/100 XP' : ''}</small>${bar('HP', p.h, p.max, '#cb4960')}${bar('MP', s.mp, s.maxMP, '#377ebb')}</div></div><div class="goal"><b>${names[s.map]}</b><br>${goal()}</div><div class="skills">${key('Esc', 'Menu', 'pause()') + key('E', 'Hammer', 'forge()') + (s.map !== 3 ? key('Space', 'Attack', 'strike(0)') + key('1', 'Rock Smash · 3', 'target(1)', 1) + (s.level >= 5 ? key('2', 'Brutal Swing · 5', 'target(2)', 2) : '') + key('Q', 'Wait', 'waitTurn()') : '') + (nearby() ? key('F', 'Talk', 'talk()') : '')}</div>${note ? '<div class="action">' + note + '</div>' : ''}`
  if (hud.lastMarkup !== markup) {
    hud.innerHTML = markup
    hud.lastMarkup = markup
  }
}
function waitTurn() {
  aim = null
  endTurn()
}
function move(d) {
  aim = null
  s.dir = p.d = d
  const [a, b] = dirs[d],
    x = p.x + a,
    y = p.y + b,
    z = pos(x, y)
  if (same(z, gate())) return advance()
  if (s.map === 3 ? y > 43 : s.map === 2 ? x === 0 : y > 13 && x === 11)
    return say([['Tinkaton', 'I shouldn’t go back.']])
  if (
    !floor(x, y) ||
    s.foes.some((e) => same(e, z)) ||
    residents().some((e) => same(e, z))
  )
    return refresh()
  Object.assign(p, z)
  animate(p, 'Walk')
  if (s.map === 2 && x > 9) s.sent = true
  collect()
  endTurn()
}
function collect() {
  s.drops = s.drops.filter((v) => {
    if (!same(v, p)) return true
    s.bag.push(v.b)
    toast(labels(v.b) + ' • E Hammercraft')
    tone(760, 0.35)
    return false
  })
}
function targets(m) {
  if (m === 2) return area(p, 1).filter((z) => !same(z, p))
  let [x, y] = dirs[s.dir]
  return [1, 2]
    .slice(0, m === 0 ? 1 : 2)
    .map((i) => pos(p.x + i * x, p.y + i * y))
    .filter((z) => clear(p, z))
}
function area(u, r) {
  let cells = []
  for (let x = u.x - r; x <= u.x + r; x++)
    for (let y = u.y - r; y <= u.y + r; y++)
      if (clear(u, pos(x, y)) && floor(x, y)) cells.push(pos(x, y))
  return cells
}
function target(m) {
  stopWalking()
  if ((m === 2 && s.level < 5) || s.map === 3) return
  aim = aim === m ? null : m
  refresh()
}
function animate(u, a) {
  u.a = a
  u.start = performance.now()
}
function effect(z, c, t = '') {
  fx.push({ ...pos(z.x, z.y), c, t, time: performance.now() })
}
function strike(m) {
  stopWalking()
  if (s.map === 3) return
  let cost = [0, 3, 5][m]
  if (s.mp < cost) return toast('Low MP • Q to wait')
  s.mp -= cost
  aim = null
  animate(p, 'Attack')
  tone(108, 0.3, 0.12)
  let cells = targets(m)
  cells.forEach((z) => effect(z, m === 2 ? '#de93ff' : '#ffe1a0'))
  for (let e of s.foes)
    if (cells.some((z) => same(z, e))) {
      let crit = Math.random() * 100 < 5 + bonus(5)
      let hit = Math.round(
        s.atk * [1, 1.2, 1][m] * (crit ? (150 + bonus(4)) / 100 : 1),
      )
      e.h -= hit
      e.active = true
      animate(e, 'Hurt')
      effect(e, '#fff3a7', (crit ? '★ ' : '') + hit)
      if (e.h <= 0) {
        s.xp += { Zubat: 50, Geodude: 50, Sableye: 100, Onix: 100 }[e.n] || 20
        levelUp()
        if (e.max >= 40) s.drops.push({ ...pos(e.x, e.y), b: loot() })
      }
    }
  let cleared = s.foes.length > 0 && s.foes.every((e) => e.h <= 0)
  s.foes = s.foes.filter((e) => e.h > 0)
  endTurn()
  if (cleared && s.map === 1)
    say([
      [
        '',
        'Onix slips back beneath the rock. From the passage behind you, three clear notes ring out.',
      ],
      ['Tinkaton', 'I hear you. Come on through.'],
    ])
  else if (cleared && s.map !== 2) toast('Passage clear • E to fit Fragments')
}
function chase(e) {
  let q = [e],
    seen = new Set([e.x + ',' + e.y])
  for (let v of q)
    for (let [dx, dy] of dirs) {
      let z = pos(v.x + dx, v.y + dy),
        key = z.x + ',' + z.y
      if (
        !floor(z.x, z.y) ||
        seen.has(key) ||
        [...s.foes, ...residents()].some((a) => same(a, z))
      )
        continue
      seen.add(key)
      if (same(z, p)) {
        if (v.first) {
          e.x = v.first.x
          e.y = v.first.y
          animate(e, 'Walk')
        }
        return
      }
      q.push({ ...z, first: v.first || pos(z.x, z.y) })
    }
}
function endTurn() {
  s.turn++
  s.mp = Math.min(s.maxMP, s.mp + 1)
  for (let e of s.foes) {
    if (!awake(e)) continue
    e.active = true
    e.d = facing(p.x - e.x, p.y - e.y)
    let big = e.max >= 200,
      damage = 0
    if (e.warn) {
      animate(e, 'Attack')
      tone(78, 0.25)
      e.warn.forEach((z) => effect(z, '#ff765c'))
      if (e.warn.some((z) => same(z, p)))
        damage = e.n === 'Onix' ? 26 : big ? 18 : e.max < 40 ? 6 : 12
      delete e.warn
      e.cd = 3 + (s.turn % 4)
    } else if (--e.cd <= 0 && dist(e, p) <= 5 && clear(e, p)) {
      // Leave a cardinal escape even when the attack is centred on Tinkaton.
      const horizontal = e.d === 1 || e.d === 3
      const sideStep = (e.casts || 0) % 2 === 0
      e.casts = (e.casts || 0) + 1
      const candidates = area(p, e.n === 'Onix' ? 2 : big ? 1 : 0)
      e.warn = candidates.filter((z) => {
        if (!clear(e, z) || same(z, e)) return false
        if (e.n === 'Sableye' && sideStep)
          return Math.abs(z.x - p.x) === Math.abs(z.y - p.y)
        return horizontal === sideStep ? z.y === p.y : z.x === p.x
      })
      const escapes = dirs
        .map(([dx, dy]) => pos(p.x + dx, p.y + dy))
        .filter(
          (z) =>
            floor(z.x, z.y) &&
            ![...s.foes, ...residents()].some((u) => same(z, u)),
        )
      if (
        escapes.length &&
        escapes.every((z) => e.warn.some((w) => same(w, z)))
      )
        e.warn = e.warn.filter((z) => !same(z, escapes[0]))
    } else if (dist(e, p) === 1) {
      animate(e, 'Attack')
      damage = e.n === 'Onix' ? 12 : big ? 9 : e.max < 40 ? 3 : 6
    } else if (s.turn % 2 === 0) chase(e)
    if (damage) {
      let hit = Math.max(Math.ceil(damage * 0.25), damage - bonus(0))
      p.h -= hit
      effect(p, '#ff9393', '−' + hit)
      animate(p, 'Hurt')
    }
  }
  if (p.h <= 0)
    return say([['', 'You fainted. Return to the last safe place.']], () => {
      bind(structuredClone(checkpoint))
      resume()
    })
  refresh()
}
function facing(x, y) {
  return Math.abs(x) > Math.abs(y) ? (x > 0 ? 3 : 1) : y > 0 ? 0 : 2
}
canvas.onpointermove = (e) => {
  if (mode !== 'play') return
  let r = canvas.getBoundingClientRect(),
    x = ((e.clientX - r.left) * 1152) / r.width + cam.x - X(p),
    y = ((e.clientY - r.top) * 648) / r.height + cam.y - Y(p)
  if (Math.hypot(x, y) > 10) p.d = s.dir = facing(x, y)
}
canvas.oncontextmenu = (e) => {
  e.preventDefault()
  if (mode === 'play') {
    aim = null
    refresh()
  }
}
canvas.onclick = (e) => {
  if (mode === 'play') {
    canvas.onpointermove(e)
    if (aim) return strike(aim)
    let r = canvas.getBoundingClientRect()
    const u = residents().find(
      (a) =>
        Math.abs(X(a) - ((e.clientX - r.left) * 1152) / r.width - cam.x) < 32 &&
        Math.abs(Y(a) - 12 - ((e.clientY - r.top) * 648) / r.height - cam.y) <
          36,
    )
    if (u && far(p, u) <= 1) talk(u)
    else if (u) toast('Move closer to ' + u.n)
  }
}
window.addEventListener('pointerdown', unlock)
overlay.addEventListener('click', (e) => {
  if (mode === 'dialog' && !e.target.closest('button')) next()
})
// Exploration uses a continuous world-space stride. Resolve collision and
// encounter triggers once per crossed tile, independent of OS key repeat.
const held = new Set()
const stride = 135
let walk = null
function stopWalking() {
  held.clear()
  walk = null
}
function travel(d, time) {
  const from = pos(X(p), Y(p)),
    map = s.map
  move(d)
  if (mode !== 'play' || map !== s.map || battle()) {
    stopWalking()
    return
  }
  if (X(p) === from.x && Y(p) === from.y) {
    walk = null
    return
  }
  walk = { from, time }
}
function walkingFrame(t) {
  if (!walk || mode !== 'play') return
  if (battle()) {
    stopWalking()
    return
  }
  if (t >= walk.time + stride) {
    if (!held.size) {
      motion.set(p, pos(X(p), Y(p)))
      walk = null
      return
    }
    travel([...held].at(-1), Math.max(walk.time + stride, t - stride + 1))
  }
  if (walk) {
    const k = Math.max(0, (t - walk.time) / stride)
    motion.set(
      p,
      pos(
        walk.from.x + (X(p) - walk.from.x) * k,
        walk.from.y + (Y(p) - walk.from.y) * k,
      ),
    )
  }
}
window.onkeyup = (e) => held.delete('sawd'.indexOf(e.key.toLowerCase()))
window.onblur = stopWalking
document.addEventListener('visibilitychange', stopWalking)
window.onkeydown = (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return
  unlock()
  const k = e.key.toLowerCase(),
    ok = k === ' ' || k === 'enter'
  if (ok || k.startsWith('arrow')) e.preventDefault()
  if (e.repeat) return
  if (mode === 'title') {
    let buttons = [...overlay.querySelectorAll('button')],
      b = $('nav .active')
    if (ok) b.click()
    if (['arrowup', 'arrowdown', 'w', 's'].includes(k))
      buttons[
        (buttons.indexOf(b) + (['arrowup', 'w'].includes(k) ? 3 : 1)) % 4
      ].onmouseenter()
    return
  }
  if (mode === 'dialog') {
    if (ok || k === 'f') next()
    return
  }
  if (mode === 'forge' && k === 'r') return turnPiece()
  if (mode !== 'play') {
    if (k === 'escape' || (mode === 'forge' && k === 'e')) s ? resume() : home()
    else if (ok && e.target.tagName === 'BUTTON') e.target.click()
    return
  }
  if (k === 'escape') {
    if (aim) {
      aim = null
      refresh()
    } else pause()
  } else if (k === 'e') forge()
  else if (k === 'f' || (k === 'enter' && nearby() && !aim)) talk()
  else if (k === 'q') waitTurn()
  else if (k === ' ') strike(0)
  else if (k === '1' || k === '2') target(+k)
  else if (k === 'enter' && aim) strike(aim)
  else if (k.length === 1 && 'sawd'.includes(k)) {
    const d = 'sawd'.indexOf(k)
    if (battle()) return move(d)
    held.add(d)
    travel(d, performance.now())
  }
}
function init() {
  let request = indexedDB.open('fragments-of-memory', 1)
  request.onupgradeneeded = () => request.result.createObjectStore('saves')
  request.onsuccess = () => {
    db = request.result
    let tx = db.transaction('saves')
    for (let i = 0; i < 3; i++)
      tx.objectStore('saves').get(i).onsuccess = (e) =>
        (slots[i] = e.target.result)
    tx.oncomplete = home
  }
  request.onerror = home
}
try {
  init()
} catch {
  home()
}
