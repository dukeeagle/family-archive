// bun run banner. The versioned renderer is only fetched for this artwork.
import { createCanvas, GlobalFonts } from '@napi-rs/canvas@1.2.1'
import { geoGraticule10, geoOrthographic, geoPath } from 'd3-geo'
import { feature } from 'topojson-client'
import world from 'world-atlas/land-50m.json'

const scale = 2
const width = 1200,
  height = 320
const canvas = createCanvas(width * scale, height * scale)
const pen = canvas.getContext('2d')
pen.scale(scale, scale)
const X = 921,
  Y = 160,
  R = 134
const ink = '#101018',
  blue = '#1111ee',
  pink = '#ff0087'
let seed = 108
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647

function gradient(fill, colors) {
  for (const [stop, color] of colors) fill.addColorStop(stop, color)
  return fill
}
function circle(x, y, r, fill) {
  pen.fillStyle = fill
  pen.beginPath()
  pen.arc(x, y, r, 0, 2 * Math.PI)
  pen.fill()
}
function line(points, color, thickness) {
  pen.strokeStyle = color
  pen.lineWidth = thickness
  pen.beginPath()
  for (const [x, y] of points) pen.lineTo(x, y)
  pen.stroke()
}

// A pedigree under the glass. Each fork halves the distance to the next pair.
function fork(x, y, gap, direction) {
  const end = x + 40 * direction
  for (const h of [-gap, gap]) {
    line(
      [
        [x, y],
        [x + 15 * direction, y],
        [x + 15 * direction, y + h],
        [end, y + h],
      ],
      '#2531b076',
      0.65,
    )
    if (gap > 6) fork(end, y + h, gap / 2, direction)
    circle(end, y + h, gap > 10 ? 3.2 : 1.75, gap === 32 ? pink : blue)
  }
}
function globe() {
  pen.save()
  const map = geoPath(
    geoOrthographic().translate([X, Y]).scale(R).rotate([38, -36, -16]),
    pen,
  )
  circle(
    X,
    Y,
    R,
    gradient(pen.createRadialGradient(X - 40, Y - 66, 4, X, Y, R), [
      [0, '#ffffff'],
      [0.54, '#edf6ff'],
      [0.84, '#d5ddff'],
      [0.955, '#8089ea'],
      [0.99, '#cedeff'],
      [1, '#f9ffff'],
    ]),
  )
  pen.clip()
  pen.beginPath()
  map(feature(world, world.objects.land))
  pen.fillStyle = gradient(
    pen.createLinearGradient(X - R, Y - R, X + R, Y + R),
    [
      [0, '#61daff'],
      [0.31, '#231bff'],
      [0.59, '#0404db'],
      [0.88, '#050c80'],
      [1, '#7d79ff'],
    ],
  )
  pen.fill()
  pen.lineWidth = 0.45
  pen.strokeStyle = '#0d05ed'
  pen.stroke()
  pen.beginPath()
  map(geoGraticule10())
  pen.strokeStyle = '#384af055'
  pen.stroke()
  pen.strokeStyle = '#ffffff88'
  pen.lineWidth = 0.33
  pen.stroke()

  // Emulate a printed map beneath a convex lens. Highlights follow the surface normal.
  const cx = (X - R) * scale,
    cy = (Y - R) * scale,
    radius = R * scale
  const image = pen.getImageData(cx, cy, radius * 2, radius * 2)
  for (let i = 0; i < image.data.length; i += 4) {
    const x = ((i / 4) % (2 * radius)) / radius - 1,
      y = Math.floor(i / 4 / (2 * radius)) / radius - 1
    if (x * x + y * y > 1) continue
    const z = Math.sqrt(1 - x * x - y * y)
    const rim = Math.exp(-((z - 0.19) ** 2) * 120)
    const spec = Math.max(0, -0.43 * x - 0.69 * y + 0.58 * z)
    const sky =
      Math.exp(-((y + 0.58 - 0.17 * x + 0.24 * (1 - z)) ** 2) * 90) * 0.19
    const glint = 0.8 * rim + 0.7 * spec ** 155 + 0.34 * spec ** 14 + sky
    const fiber = (random() - 0.5) * 38 + (random() < 0.05 ? 80 : 0)
    for (let k = 0; k < 3; k++) {
      const value = image.data[i + k]
      image.data[i + k] = value + (255 - value) * glint + fiber
    }
  }
  pen.putImageData(image, cx, cy)
  pen.restore()
}

// Offset lanes along the curve's normal. A narrow spread turns the ribbon edge-on.
const samples = 48
function lanes(knots) {
  const path = []
  for (let i = 0; i < knots.length - 1; i++) {
    const a = knots[i - 1] || knots[i],
      b = knots[i],
      c = knots[i + 1],
      d = knots[i + 2] || c
    for (let n = 0; n < samples; n++) {
      const t = n / samples
      path.push(
        b.map(
          (v, j) =>
            v +
            t *
              0.5 *
              (c[j] -
                a[j] +
                t *
                  (2 * a[j] -
                    5 * v +
                    4 * c[j] -
                    d[j] +
                    t * (3 * (v - c[j]) + d[j] - a[j]))),
        ),
      )
    }
  }
  return [-2, -1, 0, 1, 2].map((lane) =>
    path.slice(1, -1).map(([x, y, pitch], i) => {
      const dx = path[i + 2][0] - path[i][0],
        dy = path[i + 2][1] - path[i][1]
      const offset = (lane * pitch) / Math.hypot(dx, dy)
      return [x - dy * offset, y + dx * offset]
    }),
  )
}

function ribbon(paths, colors, weight, from, until) {
  const dye = gradient(pen.createLinearGradient(360, 0, 1150, 0), colors)
  for (const path of paths) {
    const points = path.slice(from * samples, until * samples)
    line(points, '#ffffffcc', weight + 1.2)
    line(points, dye, weight)
  }
}

pen.fillStyle = '#f8f8f5'
pen.fillRect(0, 0, width, height)
for (const x of [36, 1164])
  for (const y of [31, 289]) {
    line(
      [
        [x - 5, y],
        [x + 5, y],
      ],
      ink,
      0.7,
    )
    line(
      [
        [x, y - 5],
        [x, y + 5],
      ],
      ink,
      0.7,
    )
  }
fork(689, 160, 64, 1)
fork(1182, 160, 64, -1)
for (const x of [689, 1182]) circle(x, 160, 5.5, blue)
// Keep the same tangents where the orbit turns behind the sphere.
const orbit = lanes([
  [100, 430, 19],
  [336, 265, 9],
  [571, 265, 4],
  [814, 239, 6],
  [1048, 153, 4.5],
  [1117, 80, 5],
  [1090, 44, 4],
  [875, 82, 4],
  [741, 147, 4],
  [754, 199, 5],
  [922, 205, 4],
  [1065, 197, 4],
  [1166, 180, 6],
  [1325, 44, 4],
])
const front = [
  [0, pink],
  [0.33, '#4213f9'],
  [0.59, '#ec0aeb'],
  [0.75, '#ff007c'],
  [0.99, pink],
]
const back = [
  [0, blue],
  [0.51, blue],
  [0.73, '#45c1ff'],
  [1, pink],
]
// The two ends meet under the globe. Only the first pass crosses its face.
ribbon(orbit, back, 2.15, 7, 13)
ribbon(orbit, front, 3.3, 0, 7)
globe()
pen.save()
pen.beginPath()
pen.arc(X, Y, R, 0, 2 * Math.PI)
pen.clip()
ribbon(orbit, front, 3.3, 2, 5)
pen.restore()

for (const [face, size, spacing, label, x] of [
  ['bold', 101, -7.1, 'Family', 50],
  ['italic', 117, -4.4, 'Archive', 360],
]) {
  GlobalFonts.register(
    await Bun.file('web/fonts/' + face + '.woff').bytes(),
    'Archive' + face,
  )
  pen.fillStyle = ink
  pen.font = size + 'px Archive' + face
  pen.letterSpacing = spacing + 'px'
  pen.fillText(label, x, 186)
}
const print = pen.getImageData(0, 0, canvas.width, canvas.height)
for (let i = 0; i < print.data.length; i += 4) {
  const grain = Math.round((random() + random() - 1) * 3) * 2
  for (let k = 0; k < 3; k++) print.data[i + k] += grain
}
pen.putImageData(print, 0, 0)
await Bun.write('assets/banner.png', canvas.toBuffer('image/png'))
