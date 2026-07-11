// Approved-frame geometry for the role wheel.
//
// Coordinates are measured from the phone-screen crop in the approved
// 873 x 1801 target and mapped onto Mini Program's 750-rpx design width.
// Store card centres here: using a rotated card's visual bounding-box origin is
// the source of the large drift in the previous implementation.
const CARD_WIDTH = 534
const CARD_HEIGHT = 208
const DRAG_STEP_RPX = 315
const VISIBLE_RADIUS = 2.55

const SLOT_KEYFRAMES = Object.freeze({
  '-2': Object.freeze({
    cx: 205,
    cy: 201,
    rotation: -30,
    scale: 1,
    opacity: 0.52,
    zIndex: 80
  }),
  '-1': Object.freeze({
    cx: 319,
    cy: 509,
    rotation: -15,
    scale: 1,
    opacity: 0.94,
    zIndex: 90
  }),
  '0': Object.freeze({
    cx: 357,
    cy: 826,
    rotation: 0,
    scale: 1,
    opacity: 1,
    zIndex: 100
  }),
  '1': Object.freeze({
    cx: 320,
    cy: 1141,
    rotation: 15,
    scale: 1,
    opacity: 0.94,
    zIndex: 90
  }),
  '2': Object.freeze({
    cx: 198,
    cy: 1441,
    rotation: 30,
    scale: 1,
    opacity: 0.52,
    zIndex: 80
  })
})

const FRAME_FIELDS = ['cx', 'cy', 'rotation', 'scale', 'opacity', 'zIndex']

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max)
}

function round(value, places = 3) {
  const factor = 10 ** places
  return Math.round(value * factor) / factor
}

function wrapIndex(index, count) {
  if (!Number.isFinite(count) || count <= 0) return 0
  return ((index % count) + count) % count
}

function shortestRelative(index, activePosition, count) {
  const normalizedPosition = wrapIndex(activePosition, count)
  let relative = index - normalizedPosition

  if (relative > count / 2) relative -= count
  if (relative < -count / 2) relative += count

  return relative
}

function positionFromDrag(startPosition, deltaY, pixelsPerStep) {
  if (!Number.isFinite(pixelsPerStep) || pixelsPerStep <= 0) {
    return startPosition
  }

  return startPosition - deltaY / pixelsPerStep
}

function snapPosition(position, count) {
  return wrapIndex(Math.round(position), count)
}

function frameAtInteger(slot) {
  const direct = SLOT_KEYFRAMES[String(slot)]
  if (direct) return direct

  const edge = slot < -2 ? -2 : 2
  const neighbour = edge < 0 ? -1 : 1
  const edgeFrame = SLOT_KEYFRAMES[String(edge)]
  const neighbourFrame = SLOT_KEYFRAMES[String(neighbour)]
  const distance = slot - edge
  const frame = {}

  for (const field of FRAME_FIELDS) {
    frame[field] = edgeFrame[field] + (edgeFrame[field] - neighbourFrame[field]) * distance
  }

  frame.opacity = 0
  frame.zIndex = 1
  return frame
}

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t
  const t3 = t2 * t
  return 0.5 * (
    2 * p1 +
    (-p0 + p2) * t +
    (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
    (-p0 + 3 * p1 - 3 * p2 + p3) * t3
  )
}

function frameAtRelative(relative) {
  if (!Number.isFinite(relative)) return { ...SLOT_KEYFRAMES['0'] }

  const nearest = Math.round(relative)
  if (Math.abs(relative - nearest) < 0.0000001 && SLOT_KEYFRAMES[String(nearest)]) {
    return { ...SLOT_KEYFRAMES[String(nearest)] }
  }

  const start = Math.floor(relative)
  const t = relative - start
  const p0 = frameAtInteger(start - 1)
  const p1 = frameAtInteger(start)
  const p2 = frameAtInteger(start + 1)
  const p3 = frameAtInteger(start + 2)
  const frame = {}

  for (const field of FRAME_FIELDS) {
    frame[field] = round(catmullRom(p0[field], p1[field], p2[field], p3[field], t))
  }

  const distance = Math.abs(relative)
  if (distance > 2) {
    frame.opacity = round(clamp(frame.opacity * (2.6 - distance) / 0.6, 0, 1))
    frame.zIndex = Math.max(1, Math.round(frame.zIndex))
  }

  return frame
}

function buildCards(items, activePosition) {
  const count = Array.isArray(items) ? items.length : 0
  if (!count) return []

  return items.map((item, index) => {
    const relative = shortestRelative(index, activePosition, count)
    const distance = Math.abs(relative)
    const frame = frameAtRelative(relative)
    const isVisible = distance <= VISIBLE_RADIUS

    return {
      ...item,
      index,
      relative: round(relative),
      distance: round(distance),
      cx: frame.cx,
      cy: frame.cy,
      rotation: frame.rotation,
      scale: frame.scale,
      opacity: isVisible ? frame.opacity : 0,
      zIndex: frame.zIndex,
      width: CARD_WIDTH,
      height: CARD_HEIGHT,
      halfWidth: CARD_WIDTH / 2,
      halfHeight: CARD_HEIGHT / 2,
      isSelected: distance < 0.001,
      isVisible,
      isInteractive: distance <= 2.1
    }
  })
}

module.exports = {
  CARD_HEIGHT,
  CARD_WIDTH,
  DRAG_STEP_RPX,
  SLOT_KEYFRAMES,
  buildCards,
  frameAtRelative,
  positionFromDrag,
  snapPosition,
  wrapIndex
}
