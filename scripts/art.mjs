// Offline texture baker. Uses the macOS image converter only at authoring time.
import { writeFileSync, readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { deflateSync, crc32 } from 'node:zlib'
let seed = 4928
const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
const table = Float32Array.from({ length: 65536 }, random)
const { floor, abs, pow, sin, cos, exp, sqrt, PI } = Math
const clamp = (x) => Math.max(0, Math.min(1, x)),
  smooth = (x) => x * x * (3 - 2 * x)
function n(x, y) {
  const a = floor(x),
    b = floor(y),
    i = a + b * 389,
    u = smooth(x - a),
    v = smooth(y - b)
  return (
    (table[i & 65535] * (1 - u) + table[(i + 1) & 65535] * u) * (1 - v) +
    (table[(i + 389) & 65535] * (1 - u) + table[(i + 390) & 65535] * u) * v
  )
}
function f(x, y, count = 7, r = 0.54) {
  let sum = 0,
    a = 0.5
  for (let k = 0; k < count; k++) {
    sum += a * (n(x, y) - 0.5)
    let t = 1.76 * x + 1.01 * y + 37
    y = 1.76 * y - 1.01 * x + 17
    x = t
    a *= r
  }
  return sum
}
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * clamp(t))
const scale = (a, t) => a.map((v) => v * t)
const word = (x) => {
  let b = Buffer.alloc(4)
  b.writeUInt32BE(x)
  return b
}
function chunk(tag, d) {
  let t = Buffer.concat([Buffer.from(tag), d])
  return Buffer.concat([word(d.length), t, word(crc32(t))])
}
function bake(name, w, h, fn, stars = 0) {
  const data = Buffer.alloc((w * 3 + 1) * h)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let c = fn(x / w, y / h, x, y)
      for (let k = 0; k < 3; k++) data[y * (w * 3 + 1) + x * 3 + 1 + k] = 255 * clamp(c[k] / 255)
    }
  for (let i = 0; i < stars; i++) {
    let x = (random() * w) | 0,
      y = (random() * h) | 0,
      j = y * (w * 3 + 1) + x * 3 + 1
    let bright = pow(random(), 6) * 125 + 10 + data[j + 2] * random() * 0.45
    for (let k = 0; k < 3; k++) data[j + k] = Math.min(255, data[j + k] + bright)
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([word(w), word(h), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0)),
  ])
  writeFileSync('.local/' + name + '.png', png)
  execFileSync('sips', [
    '-s',
    'format',
    'jpeg',
    '-s',
    'formatOptions',
    '93',
    '.local/' + name + '.png',
    '--out',
    'public/' + name + '.jpg',
  ])
}
function cloud(u, v) {
  const x = u * 6 + 8,
    y = v * 4 + 5
  const a = f(x, y, 6),
    b = f(x + 21, y - a * 1.6),
    c = f(x * 3 + b * 2, y * 3 + a * 2, 8, 0.62)
  const d = v - 0.87 + 0.78 * u + 0.08 * sin(u * 9) + 0.13 * a + 0.05 * b
  const dust = f(x * 9 + c * 2, y * 9 + b * 3, 6, 0.67)
  const density = 0.4 + 0.85 * a + 0.62 * b + 0.58 * c + 0.42 * dust
  const lane = exp(-d * d * 24),
    core = exp(-d * d * 230)
  const light =
    pow(Math.max(0, density), 2) * (0.14 + 1.15 * lane + 1.55 * core) * (0.8 + random() * 0.35)
  let hue = mix([43, 79, 209], [159, 66, 203], 0.48 + 1.8 * b + 0.44 * sin(u * 14 + 1) + d)
  hue = mix(hue, [248, 157, 206], core * (0.35 + c) + light * 0.25)
  const shadow = 0.35 + 0.65 * smooth(clamp((0.14 + c + 0.6 * dust) * 4))
  return hue.map(
    (h, i) =>
      [3, 4, 14][i] +
      (h * light * shadow + [12, 9, 32][i] * lane) +
      [5, 5, 12][i] * random() * 0.45,
  )
}
if (!process.argv[2] || process.argv[2] === 'sky') {
  bake('sky', 2560, 1536, cloud, 89000)
  bake(
    'drift',
    320,
    320,
    (u, v) => {
      let x = u - 0.5,
        y = v - 0.5,
        d = sqrt(x * x + y * y),
        t = Math.atan2(y, x) + d * 10
      const a = f(d * 6 + sin(t) * 0.9, cos(t) + d * 6, 8, 0.67)
      return mix(
        [13, 6, 44],
        mix([100, 87, 255], [255, 136, 193], 0.52 + 0.5 * sin(t)),
        (0.7 + a * 2) * exp(-d * d * 6),
      ).map((h) => h + 225 * exp(-d * d * 370))
    },
    2300,
  )
  bake('sun', 1024, 512, (u, v) => {
    const a = f(u * 24, v * 12),
      b = f(u * 96 + a * 3, v * 48, 6, 0.64),
      p = f(u * 230 + b * 2, v * 115 + a * 4)
    return scale([255, 255, 255], 0.52 + a * 0.63 + b * 0.82 + p * 0.63 + random() * 0.08)
  })
}

if (process.argv[2] !== 'sky') {
  // Scan-convert public domain land polygons into a mask.
  const W = 1024,
    H = 512,
    mask = new Uint8Array(W * H)
  for (const { geometry } of JSON.parse(readFileSync('.local/land.json')).features) {
    const ring = geometry.coordinates[0].map(([x, y]) => [
      ((x + 180) / 360) * W,
      ((90 - y) / 180) * H,
    ])
    for (let y = 0; y < H; y++) {
      const edges = []
      for (let i = 1; i < ring.length; i++) {
        const [x1, y1] = ring[i - 1],
          [x2, y2] = ring[i]
        if (y1 > y != y2 > y) edges.push(x1 + ((x2 - x1) * (y - y1)) / (y2 - y1))
      }
      edges.sort((a, b) => a - b)
      for (let j = 0; j + 1 < edges.length; j += 2)
        mask.fill(1, y * W + Math.ceil(edges[j]), y * W + Math.ceil(edges[j + 1]))
    }
  }
  for (const name of [
    'earth',
    'jupiter',
    'saturn',
    'mars',
    'venus',
    'mercury',
    'neptune',
    'uranus',
  ]) {
    const rock = name === 'mercury' || name === 'mars'
    const pits = new Float32Array(W * H)
    if (rock)
      for (let j = 0; j < 4500; j++) {
        let x = floor(random() * W),
          y = floor(random() * H),
          r = 1 + pow(random(), 8) * 18
        for (let i = -floor(r); i <= r; i++)
          for (let k = -floor(r); k <= r; k++) {
            let d = sqrt(i * i + k * k) / r
            if (d < 1)
              pits[(y + i) * W + x + k] +=
                (d < 0.73 ? -0.06 : 0.05) + (i / r) * (d < 0.73 ? 0.18 : -0.21)
          }
      }
    function sample(u, v, x, y) {
      const a = f(u * 10, v * 5),
        b = f(u * 35 + a, v * 18, 7, 0.63),
        c = f(u * 110 + b, v * 54 + a)
      if (name === 'earth') {
        let land = mix([35, 81, 52], [203, 166, 100], a * 2 + b + 1.1 - abs(v - 0.48) * 6)
        let base = mask[x + y * W]
          ? scale(land, 0.99 + b + c)
          : mix([8, 34, 92], [34, 126, 194], 0.5 + a + 0.7 * b)
        let clouds = f(u * 22 + a * 2, v * 18 + a * 1.7, 8, 0.7) + b * 0.4
        return mix(
          base,
          [246, 250, 255],
          Math.max((abs(0.5 - v) - 0.39) * 11 + b, clouds * 3.8 - 0.12),
        )
      }
      if (rock) {
        const l = 0.5 + 1.05 * a + 0.76 * b + 0.62 * c + pits[y * W + x] + random() * 0.12
        return name === 'mars'
          ? mix([72, 24, 18], [255, 148, 82], l)
          : mix([56, 51, 52], [225, 221, 212], l)
      }
      const j = name === 'jupiter',
        s = name === 'saturn'
      let y1 = v + 0.009 * sin(u * 13 + a * 7) + (0.012 * b + 0.004 * c) * (s ? 0.23 : 1)
      if (name === 'venus')
        return mix([130, 53, 20], [255, 236, 176], 0.59 + a + b + f(u * 7, y1 * 80))
      const dx = (u - 0.27) * 2,
        dy = v - 0.61,
        r = sqrt(dx * dx + dy * dy * 3)
      if (j) y1 += exp(-r * r * 96) * (0.044 * sin(r * 59 + 1) + 0.005 * c)
      const band =
        n(12, y1 * 36) * 0.46 + n(2, y1 * 135) * 0.27 + n(33, y1 * 390) * 0.14 + 0.09 + 0.12 * a
      if (j) {
        let col = mix(
          [151, 79, 49],
          [255, 232, 193],
          0.23 + 0.35 * cos((y1 - 0.5) * 39) + band * 0.55 + 0.48 * b + 0.27 * c,
        )
        return mix(col, [179, 67, 30], clamp((0.081 - r) * 67) * (0.75 + sin(r * 160) * 0.18 + b))
      }
      if (s)
        return mix([144, 99, 66], [255, 233, 182], band + 0.14 + 0.11 * cos(y1 * 43) + 0.07 * b)
      return name === 'uranus'
        ? mix([44, 155, 186], [180, 255, 250], 0.35 + band * 0.48 + a * 0.36)
        : mix([14, 33, 145], [68, 163, 255], 0.13 + band * 0.66 + a + 0.36 * b)
    }
    bake(name, W, H, (u, v, x, y) =>
      u < 0.965
        ? sample(u, v, x, y)
        : mix(sample(u, v, x, y), sample(u - 1, v, x, y), smooth((u - 0.965) / 0.035)),
    )
  }
}
