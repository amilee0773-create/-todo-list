const fs = require('node:fs/promises')
const path = require('node:path')
const sharp = require('sharp')

const [targetPath, implementationPath, outputDir] = process.argv.slice(2)

if (!targetPath || !implementationPath || !outputDir) {
  throw new Error('usage: node tools/build-select-calibration.js <target> <implementation> <output-dir>')
}

const ARTBOARD_WIDTH = 750
const ARTBOARD_HEIGHT = 1651
const TARGET_CROP = { left: 61, top: 61, width: 751, height: 1653 }
const IMPLEMENTATION_CROP = { left: 334, top: 182, width: 610, height: 1318 }
const CARD = { width: 534, height: 208 }
const SLOTS = [
  { relative: -2, cx: 205, cy: 201, rotation: -30 },
  { relative: -1, cx: 319, cy: 509, rotation: -15 },
  { relative: 0, cx: 357, cy: 826, rotation: 0 },
  { relative: 1, cx: 320, cy: 1141, rotation: 15 },
  { relative: 2, cx: 198, cy: 1441, rotation: 30 }
]

function guideSvg(label) {
  const verticals = []
  const horizontals = []

  for (let x = 0; x <= ARTBOARD_WIDTH; x += 50) {
    verticals.push(`<path d="M ${x} 0 V ${ARTBOARD_HEIGHT}"/>`)
    if (x < ARTBOARD_WIDTH) {
      verticals.push(`<text x="${x + 3}" y="13">${x}</text>`)
    }
  }

  for (let y = 0; y <= ARTBOARD_HEIGHT; y += 50) {
    horizontals.push(`<path d="M 0 ${y} H ${ARTBOARD_WIDTH}"/>`)
    horizontals.push(`<text x="3" y="${y + 13}">${y}</text>`)
  }

  const slotGuides = SLOTS.map(slot => `
    <g transform="translate(${slot.cx} ${slot.cy}) rotate(${slot.rotation})">
      <rect x="${-CARD.width / 2}" y="${-CARD.height / 2}" width="${CARD.width}" height="${CARD.height}" rx="38"/>
      <path d="M -12 0 H 12 M 0 -12 V 12"/>
    </g>
    <text class="slot-label" x="${slot.cx + 10}" y="${slot.cy - 12}">slot ${slot.relative}</text>
  `).join('')

  return Buffer.from(`
    <svg width="${ARTBOARD_WIDTH}" height="${ARTBOARD_HEIGHT}" viewBox="0 0 ${ARTBOARD_WIDTH} ${ARTBOARD_HEIGHT}" xmlns="http://www.w3.org/2000/svg">
      <style>
        path { fill: none; stroke: rgba(255, 55, 55, .58); stroke-width: 1; }
        text { fill: rgba(185, 0, 0, .9); font: 10px -apple-system, sans-serif; }
        g rect, g path { fill: none; stroke: #2dff8a; stroke-width: 3; }
        .slot-label { fill: #092d1c; font: 700 14px -apple-system, sans-serif; paint-order: stroke; stroke: rgba(255,255,255,.9); stroke-width: 3; }
        .fixed { fill: none; stroke: #ffe45c; stroke-width: 3; }
        .title { fill: white; font: 700 18px -apple-system, sans-serif; paint-order: stroke; stroke: rgba(0,0,0,.6); stroke-width: 4; }
      </style>
      ${verticals.join('')}
      ${horizontals.join('')}
      ${slotGuides}
      <rect class="fixed" x="40" y="1422" width="672" height="157" rx="38"/>
      <rect class="fixed" x="678" y="738" width="33" height="176"/>
      <rect class="fixed" x="41" y="112" width="340" height="126"/>
      <text class="title" x="18" y="32">${label}</text>
    </svg>
  `)
}

async function normalize(input, crop, output, label) {
  const resizedHeight = Math.round(crop.height * ARTBOARD_WIDTH / crop.width)
  const base = await sharp(input)
    .extract(crop)
    .resize({ width: ARTBOARD_WIDTH, height: resizedHeight, fit: 'fill' })
    .png()
    .toBuffer()

  await sharp({
    create: {
      width: ARTBOARD_WIDTH,
      height: ARTBOARD_HEIGHT,
      channels: 4,
      background: { r: 25, g: 28, b: 34, alpha: 1 }
    }
  })
    .composite([
      { input: base, left: 0, top: 0 },
      { input: guideSvg(label), left: 0, top: 0 }
    ])
    .png()
    .toFile(output)
}

async function main() {
  await fs.mkdir(outputDir, { recursive: true })
  const targetOut = path.join(outputDir, 'approved-grid.png')
  const implementationOut = path.join(outputDir, 'implementation-grid.png')

  await normalize(targetPath, TARGET_CROP, targetOut, 'APPROVED TARGET')
  await normalize(implementationPath, IMPLEMENTATION_CROP, implementationOut, 'CURRENT DEVTOOLS')

  await sharp({
    create: {
      width: ARTBOARD_WIDTH * 2,
      height: ARTBOARD_HEIGHT,
      channels: 4,
      background: { r: 20, g: 22, b: 27, alpha: 1 }
    }
  })
    .composite([
      { input: targetOut, left: 0, top: 0 },
      { input: implementationOut, left: ARTBOARD_WIDTH, top: 0 }
    ])
    .png()
    .toFile(path.join(outputDir, 'approved-vs-implementation-grid.png'))
}

main().catch(error => {
  console.error(error)
  process.exitCode = 1
})
