const g = canvas.getContext('2d', { alpha: false, willReadFrequently: true }),
  cam = { x: 0, y: 0 },
  X = (u) => 64 * u.x + 32,
  Y = (u) => 55 * u.y + 20
const image = (file) => {
  let im = new Image()
  im.src = 'story/' + file
  return im
}
const maps = names.map((_, i) => image(i + '.webp')),
  frames = {}
for (let n in cast) for (let a in cast[n]) frames[n + a] = image(n + a + '.png')
let lastMap = -1,
  previous = 0
const motion = new WeakMap()
function coords(u, delta) {
  if (u === p && walk && motion.has(p)) return motion.get(p)
  let q = motion.get(u) || pos(X(u), Y(u))
  q.x += (X(u) - q.x) * delta
  q.y += (Y(u) - q.y) * delta
  motion.set(u, q)
  return q
}
function glow(x, y, r, color) {
  let gradient = g.createRadialGradient(x, y, 0, x, y, r)
  gradient.addColorStop(0, color)
  gradient.addColorStop(1, color.slice(0, 7) + '00')
  g.fillStyle = gradient
  g.fillRect(x - r, y - r, r * 2, r * 2)
}
function text(t, x, y, c = '#fff0ce', size = 19) {
  g.font = size + 'px Pixel,monospace'
  g.textAlign = 'center'
  g.lineWidth = 4
  g.strokeStyle = '#150e20'
  g.strokeText(t, x, y)
  g.fillStyle = c
  g.fillText(t, x, y)
}
function tile(z, c, edge) {
  let x = X(z) - 31,
    y = Y(z) - 26
  g.fillStyle = c
  g.fillRect(x, y, 62, 52)
  g.strokeStyle = edge
  g.lineWidth = 2
  g.strokeRect(x, y, 62, 52)
}
// March rays through the collision grid, clipping the moving light to solid tiles.
function illuminate(q, t) {
  g.save()
  g.beginPath()
  for (let i = 0; i < 112; i++) {
    let a = (i * Math.PI) / 56,
      dx = Math.cos(a),
      dy = Math.sin(a),
      r = 10
    for (; r < 215; r += 8)
      if (
        !floor(
          Math.floor((q.x + r * dx) / 64),
          Math.round((q.y + r * dy - 20) / 55),
        )
      )
        break
    g.lineTo(q.x + r * dx, q.y + r * dy)
  }
  g.closePath()
  g.clip()
  g.globalCompositeOperation = 'screen'
  glow(q.x, q.y, 200 + 6 * Math.sin(t * 0.003), '#ffba6d46')
  g.restore()
}
function actor(u, t, delta) {
  let a = u.a || 'Idle',
    dt = (t - u.start) * 0.06
  if (!u.start || dt < 0 || dt > ({ Walk: 10, Attack: 19, Hurt: 9 }[a] || 0))
    a = 'Idle'
  if (u === p && walk) a = 'Walk'
  const [w, h, d] = cast[u.n][a],
    im = frames[u.n + a]
  if (!im.naturalWidth) return
  let f = 0,
    total = d.reduce((a, b) => a + b)
  let v =
    a === 'Walk' && u === p && walk
      ? (t * 0.085) % total
      : a === 'Idle'
        ? (t * 0.06 + u.x * 3) % total
        : Math.min(
            total - 0.01,
            (dt * total) / { Walk: 10, Attack: 19, Hurt: 9 }[a],
          )
  while (v >= d[f] && f < d.length - 1) v -= d[f++]
  let q = coords(u, delta),
    x = Math.round(q.x),
    y = Math.round(q.y),
    scale = 2
  let row = im.height >= 8 * h ? u.d * 2 : 0
  if (y < cam.y - 100 || y > cam.y + 768) return
  if (x < cam.x - 100 || x > cam.x + 1252) return
  const blit = (src = im) =>
    g.drawImage(
      src,
      f * w,
      row * h,
      w,
      h,
      (-w * scale) / 2,
      (-h * scale) / 2,
      w * scale,
      h * scale,
    )
  // Trace the projected silhouette away from the key light until it hits terrain.
  const sun = s.map === 3 ? sunlightAt(x, y) : 0
  let side = s.map === 4 ? -1 : 1
  let length = 1
  for (let step = 1; step <= 5; step++) {
    if (
      !floor(
        Math.floor((x - side * step * 10) / 64),
        Math.round((y + step * 6 - 20) / 55),
      )
    ) {
      length = step / 5
      break
    }
  }
  g.save()
  g.translate(x, y + 14)
  g.transform(1, 0, side * 0.76 * length, -0.52 * length, 0, 0)
  g.globalAlpha = s.map === 3 ? 0.23 + 0.34 * sun : 0.43
  if (!im.shade) {
    const mask = document.createElement('canvas')
    mask.width = im.width
    mask.height = im.height
    const b = mask.getContext('2d')
    b.drawImage(im, 0, 0)
    b.globalCompositeOperation = 'source-in'
    b.fillStyle = '#100b20'
    b.fillRect(0, 0, mask.width, mask.height)
    im.shade = mask
  }
  g.translate(0, -14)
  blit(im.shade)
  g.restore()
  g.fillStyle = '#110e257d'
  g.beginPath()
  g.ellipse(x, y + 12, 19, 6, 0, 0, 7)
  g.fill()
  g.save()
  g.translate(x, y - 2)
  g.imageSmoothingEnabled = false
  // Reuse lit frames across walks through similar pools of sunlight.
  if (s.map === 3) {
    const band = Math.round(sun * 4)
    const key = ((row * im.width) / w + f) * 5 + band
    im.lit ??= new Map()
    if (!im.lit.has(key)) {
      const sprite = document.createElement('canvas')
      sprite.width = w * 2 + 16
      sprite.height = h * 2 + 16
      const b = sprite.getContext('2d', { willReadFrequently: true })
      b.imageSmoothingEnabled = false
      b.filter =
        'saturate(.78) sepia(.13) brightness(' + (0.83 + band * 0.1025) + ')'
      b.shadowBlur = 6
      b.shadowColor = 'rgba(255,204,130,' + band * 0.12 + ')'
      b.shadowOffsetX = 1
      b.shadowOffsetY = -2
      b.drawImage(im, f * w, row * h, w, h, 8, 8, w * 2, h * 2)
      im.lit.set(key, sprite)
    }
    g.drawImage(im.lit.get(key), -w - 8, -h - 8)
  } else {
    if (a === 'Hurt') g.filter = 'brightness(1.7)'
    blit()
  }
  g.restore()
  if (u === p) {
    const [dx, dy] = dirs[s.dir]
    g.save()
    g.translate(x + dx * 33, y + dy * 29)
    g.rotate(Math.atan2(dy, dx))
    g.beginPath()
    g.moveTo(8, 0)
    g.lineTo(-4, -7)
    g.lineTo(-4, 7)
    g.closePath()
    g.strokeStyle = '#47253d'
    g.lineWidth = 3
    g.stroke()
    g.fillStyle = '#ffdd89'
    g.fill()
    g.restore()
  } else if (u.max > 1) {
    let top = y - (u.n === 'Onix' ? 86 : 54)
    g.fillStyle = '#161126'
    g.fillRect(x - 30, top, 60, 8)
    g.fillStyle = '#fa6764'
    g.fillRect(x - 28, top + 2, (56 * u.h) / u.max, 4)
    text(u.n + (u.active ? ' ' + u.h : ''), x, top - 6, '#fff1cd', 16)
  } else if (far(p, u) < 3 || ['Audino', 'Carbink', 'Torkoal'].includes(u.n))
    text(u.n, x, y - 46, '#ffe5a3', 17)
}
// Cache the lens blur and a small irradiance map once. Only the blend
// between the soft and sharp planes follows the camera.
function townLight(im, t, W, H) {
  if (!im.lens) {
    const soft = document.createElement('canvas')
    soft.width = im.width
    soft.height = im.height
    const b = soft.getContext('2d', { willReadFrequently: true })
    b.filter = 'blur(2.8px)'
    b.drawImage(im, 0, 0)
    im.lens = soft
    const probe = document.createElement('canvas')
    probe.width = 78
    probe.height = 90
    const l = probe.getContext('2d')
    l.imageSmoothingQuality = 'high'
    l.drawImage(im, 0, 0, 78, 90)
    // Browsers may restrict sampling when launched directly from disk.
    try {
      im.light = l.getImageData(0, 0, 78, 90).data
    } catch (error) {
      if (error.name !== 'SecurityError') throw error
    }
  }
  g.save()
  const cy = Math.round(cam.y)
  for (let i = 0; i < 150; i += 5) {
    for (const near of [false, true]) {
      let y = cy + (near ? 643 - i : i)
      g.globalAlpha = (near ? 0.96 : 0.72) * (1 - i / 150) ** 2
      let x = Math.round(cam.x)
      g.drawImage(im.lens, x / 2, y / 2, 576, 2.5, x, y, 1152, 5)
    }
  }
  g.globalAlpha = 1
  g.scale(W / 1254, H / 1254)
  g.globalCompositeOperation = 'screen'
  // Lights anchored to the lamp glass, windows, forge and water.
  for (const [x, y, r] of [
    [545, 99, 33],
    [710, 99, 33],
    [143, 501, 39],
    [1118, 493, 37],
    [355, 517, 57],
    [528, 850, 43],
    [723, 850, 43],
    [523, 1057, 35],
    [730, 1057, 35],
    [271, 696, 25],
    [1011, 779, 30],
    [394, 300, 22],
    [230, 157, 19],
    [305, 157, 19],
    [376, 157, 19],
  ]) {
    glow(x, y, r * (1 + 0.06 * Math.sin(t * 0.005 + x)), '#ff9f485f')
    glow(x, y, r * 0.38, '#ffe2aa78')
  }
  for (let i = 0; i < 95; i++) {
    const x = 150 + ((i * 317) % 927) + Math.sin(t / 790 + i) * 3
    if (x > 491 && x < 765) continue
    g.globalAlpha = 0.38 + 0.35 * Math.sin(t * 0.004 + i * 7)
    g.fillStyle = x < 420 || x > 851 ? '#ffe4aa' : '#bad8d8'
    g.fillRect(x, 961 + ((i * 13) % 133), 2 + (i % 7), 1)
  }
  for (let i = 0; i < 32; i++) {
    let h = (t * 0.037 + i * 5) % 33
    g.fillStyle = '#daefff'
    g.globalAlpha = 0.48
    g.fillRect(627 + Math.sin(i * 6.9) * (20 + h * 0.37), 482 + h, 1, 3)
  }
  g.restore()
}
function sunlightAt(x, y) {
  const light = maps[3].pixel?.light
  if (!light) return 0.5
  const j = (Math.floor(y / 27.6) * 78 + Math.floor(x / 32)) * 4
  return Math.min(1, (light[j] + light[j + 1]) / 310)
}

function landscape(im, q, t, W, H) {
  // Sample the outdoor maps at sprite resolution once, then present at 2x.
  if (outdoors[s.map]) {
    if (!im.pixel) {
      const layer = document.createElement('canvas')
      const pixelSize = 2
      layer.width = W / pixelSize
      layer.height = H / pixelSize
      const b = layer.getContext('2d')
      b.imageSmoothingQuality = 'high'
      if (s.map === 3) b.imageSmoothingEnabled = false
      if (s.map === 2) b.filter = 'saturate(0.56) contrast(0.88)'
      b.drawImage(im, 0, 0, layer.width, layer.height)
      im.pixel = layer
    }
    im = im.pixel
  }
  g.save()
  g.imageSmoothingEnabled = false
  g.drawImage(im, 0, 0, W, H)
  g.restore()
  if (s.map === 3) return townLight(im, t, W, H)
  // Cache soft focus once per scene; feather it over the distant edge.
  if (!im.soft) {
    let layer = document.createElement('canvas')
    layer.width = W
    layer.height = 180
    let b = layer.getContext('2d')
    b.filter = 'blur(3px)'
    b.drawImage(im, -3, -3, W + 6, H + 6)
    b.filter = 'none'
    b.globalCompositeOperation = 'destination-in'
    let m = b.createLinearGradient(0, 25, 0, 180)
    m.addColorStop(0, '#000')
    m.addColorStop(1, '#0000')
    b.fillStyle = m
    b.fillRect(0, 0, W, 180)
    im.soft = layer
  }
  g.drawImage(im.soft, 0, 0)
  if ([0, 1, 4].includes(s.map)) {
    g.fillStyle = '#08082747'
    g.fillRect(0, 0, W, H)
    illuminate(q, t)
  }
  g.save()
  g.globalCompositeOperation = 'screen'
  for (const light of [
    [1340],
    [760],
    [520, 1820, 3370],
    [480, 1510, 2690],
    [316],
  ][s.map]) {
    let angle = s.map === 4 ? 0.47 : -0.64
    for (let i = 0; i < 6; i++) {
      let x = light + Math.sin(i * 21) * 125
      let gradient = g.createLinearGradient(0, 0, 0, 570)
      gradient.addColorStop(0, '#ffe7b72a')
      gradient.addColorStop(1, '#fff5d900')
      g.fillStyle = gradient
      g.beginPath()
      g.moveTo(x, 0)
      g.lineTo(x + 15 + i * 3, 0)
      g.lineTo(x + 570 * angle + 115, 570)
      g.lineTo(x + 570 * angle - 30, 570)
      g.fill()
    }
    glow(light, 120, 340, '#ffcf8422')
  }
  for (let i = 0; i < 64; i++) {
    let x = (i * 913.4 + t * 0.012) % W,
      y = (i * 219.9 + H - ((t * 0.016) % H)) % H
    g.globalAlpha = 0.5 + 0.45 * Math.sin(t * 0.002 + i)
    glow(x, y, 4, '#ffe6a6dc')
  }
  g.restore()
}
const foliage = document.createElement('canvas')
foliage.width = 320
foliage.height = 230
{
  const b = foliage.getContext('2d')
  b.filter = 'blur(4px)'
  for (let i = 0; i < 30; i++) {
    const x = 10 + ((i * 131) % 285),
      y = 24 + x * 0.51 + ((i * 43) % 68)
    b.strokeStyle = '#3d5328'
    b.lineWidth = 5
    b.beginPath()
    b.moveTo(x - 40, 235)
    b.lineTo(x, y)
    b.stroke()
    for (let j = 0; j < 5; j++) {
      b.fillStyle = ['#172e26', '#476124', '#768b35', '#b0b354'][i % 4]
      b.beginPath()
      b.ellipse(
        x - 8 * j + (j % 2 ? 10 : -10),
        y + j * 21,
        9,
        23,
        j % 2 ? 0.93 : -0.61,
        0,
        7,
      )
      b.fill()
    }
    if (i % 4 === 1) {
      b.fillStyle = i % 3 ? '#fffad1' : '#efaece'
      for (let j = 0; j < 5; j++) {
        b.beginPath()
        b.arc(
          x + Math.sin(j * 1.257) * 11,
          y + Math.cos(j * 1.257) * 11,
          9,
          0,
          7,
        )
        b.fill()
      }
      b.fillStyle = '#ffc254'
      b.fillRect(x - 6, y - 6, 12, 12)
    }
  }
}
function draw(t) {
  requestAnimationFrame(draw)
  if (!s || !maps[s.map]?.naturalWidth) return
  walkingFrame(t)
  const W = outdoors[s.map]?.width ?? 1472,
    H = outdoors[s.map]?.height ?? 828
  let delta = 1 - Math.exp(-Math.min(t - previous, 120) / 43)
  previous = t
  let q = coords(p, delta),
    snap = lastMap !== s.map
  lastMap = s.map
  cam.x +=
    (Math.max(0, Math.min(W - 1152, q.x - 576)) - cam.x) *
    (snap ? 1 : delta * 0.54)
  cam.y +=
    (Math.max(0, Math.min(H - 648, q.y - (s.map === 3 ? 376 : 324))) - cam.y) *
    (snap ? 1 : delta * 0.54)
  g.save()
  g.translate(-Math.round(cam.x), -Math.round(cam.y))
  landscape(maps[s.map], q, t, W, H)
  if (settings.grid || aim || battle())
    for (let y = 2; y <= (s.map === 3 ? 43 : 13); y++)
      for (let x = Math.floor(cam.x / 64); x < (cam.x + 1152) / 64; x++)
        if (floor(x, y)) tile(pos(x, y), '#0d10230c', '#f7eedd30')
  if (aim) targets(aim).forEach((z) => tile(z, '#6afaff70', '#b6ffff'))
  for (let e of s.foes)
    if (e.warn)
      for (let z of e.warn) {
        tile(z, '#dc173b99', '#ff9580')
        text('!', X(z), Y(z) + 7)
      }
  for (let z of s.drops) {
    let x = X(z),
      y = Y(z) + 3 * Math.sin(t / 300)
    glow(x, y, 35, colors[z.b.stat] + 'aa')
    g.fillStyle = '#211533'
    g.fillRect(x - 12, y - 12, 24, 24)
    g.fillStyle = colors[z.b.stat]
    g.fillRect(x - 10, y - 10, 20, 20)
    g.fillStyle = '#fff8'
    g.fillRect(x - 10, y - 10, 20, 4)
    text('✦', x + 11, y - 8)
  }
  const exit = gate()
  if ((!s.foes.length || s.map === 2) && (s.map === 2 || cam.y < 130))
    text(
      s.map === 3 ? 'Castle road' : s.map === 2 ? '▶' : '▲',
      X(exit),
      Y(exit) + 7 * Math.sin(t / 400),
      '#ffe097',
    )
  if (s.map !== 3 && (battle() || aim || settings.grid))
    tile(p, '#fff0a21c', '#ffe89586')
  ;[p, ...s.foes, ...residents()]
    .sort((a, b) => a.y - b.y)
    .forEach((u) => actor(u, t, delta))
  fx = fx.filter((f) => t - f.time < (f.t ? 750 : 300))
  for (let f of fx) {
    let k = Math.max(0, (t - f.time) / (f.t ? 750 : 300)),
      x = X(f),
      y = Y(f)
    g.globalAlpha = 1 - k
    if (f.t) text(f.t, x, y - 38 - k * 48, f.c, 27)
    else {
      glow(x, y, 55, f.c + 'b0')
      g.strokeStyle = f.c
      g.lineWidth = 5 * (1 - k)
      g.beginPath()
      g.arc(x, y, 9 + 30 * k, 0, 7)
      g.stroke()
      for (let i = 0; i < 8; i++) {
        g.fillStyle = f.c
        g.fillRect(
          x + Math.cos(i * 7) * k * 54,
          y + Math.sin(i * 7) * k * 46,
          5,
          5,
        )
      }
    }
  }
  g.restore()
  // Near silhouettes and motes move faster than the floor.
  if (s.map === 2) {
    g.save()
    for (let i = 0; i < 7; i++) {
      g.save()
      g.translate(
        i * 760 - 110 - cam.x * 1.25,
        796 - (cam.y - (H - 648) / 2) * 0.35,
      )
      if (i % 2) g.scale(-1, 1)
      g.drawImage(foliage, 0, -210)
      g.restore()
    }
    g.restore()
  }
  // Foreground motes move faster than the camera.
  for (let i = 1; i <= (s.map === 3 ? 24 : 18); i++) {
    let x = (i * 391 + t * 0.018 + 9000 - cam.x * 1.32) % 1500,
      y = 684 - ((i * 251 + t * 0.015) % 720) - (cam.y % 620) * 0.24
    glow(x, y, 8 + (i % 5), '#ffedac70')
  }
  let vignette = g.createRadialGradient(576, 320, 235, 576, 320, 690)
  vignette.addColorStop(0, '#10082000')
  vignette.addColorStop(1, s.map === 3 ? '#080816b5' : '#0c081dbc')
  g.fillStyle = vignette
  g.fillRect(0, 0, 1152, 648)
}
requestAnimationFrame(draw)
