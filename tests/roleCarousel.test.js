const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

const {
  CARD_HEIGHT,
  CARD_WIDTH,
  DRAG_STEP_RPX,
  SLOT_KEYFRAMES,
  buildCards,
  frameAtRelative,
  positionFromDrag,
  snapPosition,
  wrapIndex
} = require('../src/ui/roleCarousel')

const ITEMS = Array.from({ length: 6 }, (_, index) => ({
  role_id: `role-${index}`,
  role_name: `Role ${index}`
}))

// The three central slots are measurements from the approved 873 x 1801 image;
// the two outer slots are the user's final drag-calibrated positions. All use
// the same 750-rpx artboard.
// Keep the expected values here (outside the implementation fixture) so a
// future geometry change cannot make its own tests pass by changing both sides.
const APPROVED_SLOTS = {
  '-2': { cx: 205, cy: 201, rotation: -30, scale: 1, opacity: 0.52, zIndex: 80 },
  '-1': { cx: 319, cy: 509, rotation: -15, scale: 1, opacity: 0.94, zIndex: 90 },
  '0': { cx: 357, cy: 826, rotation: 0, scale: 1, opacity: 1, zIndex: 100 },
  '1': { cx: 320, cy: 1141, rotation: 15, scale: 1, opacity: 0.94, zIndex: 90 },
  '2': { cx: 198, cy: 1441, rotation: 30, scale: 1, opacity: 0.52, zIndex: 80 }
}

test('uses the approved image measurements as exact integer keyframes', () => {
  assert.equal(CARD_WIDTH, 534)
  assert.equal(CARD_HEIGHT, 208)

  for (const [relative, expected] of Object.entries(APPROVED_SLOTS)) {
    assert.deepEqual(SLOT_KEYFRAMES[relative], expected)
    assert.deepEqual(frameAtRelative(Number(relative)), expected)
  }
})

test('renders every card from a center anchor rather than a rotated AABB origin', () => {
  const cards = buildCards(ITEMS, 2)
  const selected = cards.find(card => card.index === 2)

  assert.equal(selected.cx, APPROVED_SLOTS[0].cx)
  assert.equal(selected.cy, APPROVED_SLOTS[0].cy)
  assert.equal(selected.rotation, 0)
  assert.equal(selected.width, CARD_WIDTH)
  assert.equal(selected.height, CARD_HEIGHT)
  assert.equal(selected.isSelected, true)
})

test('preserves the approved five-slot fan', () => {
  const cards = buildCards(ITEMS, 2)
  const upperOuter = cards.find(card => card.index === 0)
  const above = cards.find(card => card.index === 1)
  const below = cards.find(card => card.index === 3)
  const lowerOuter = cards.find(card => card.index === 4)

  assert.equal(upperOuter.cx, APPROVED_SLOTS[-2].cx)
  assert.equal(upperOuter.cy, APPROVED_SLOTS[-2].cy)
  assert.equal(above.cx, APPROVED_SLOTS[-1].cx)
  assert.equal(below.cx, APPROVED_SLOTS[1].cx)
  assert.equal(lowerOuter.cx, APPROVED_SLOTS[2].cx)
  assert.equal(lowerOuter.cy, APPROVED_SLOTS[2].cy)
  assert.equal(upperOuter.rotation, -30)
  assert.equal(lowerOuter.rotation, 30)
})

test('interpolates continuously between approved slots during a drag', () => {
  const epsilon = 0.0001

  for (const knot of [-1, 0, 1]) {
    const left = frameAtRelative(knot - epsilon)
    const exact = frameAtRelative(knot)
    const right = frameAtRelative(knot + epsilon)

    assert.ok(Math.abs(left.cx - exact.cx) < 0.2)
    assert.ok(Math.abs(right.cx - exact.cx) < 0.2)
    assert.ok(Math.abs(left.cy - exact.cy) < 0.2)
    assert.ok(Math.abs(right.cy - exact.cy) < 0.2)
    assert.ok(Math.abs(left.rotation - exact.rotation) < 0.1)
    assert.ok(Math.abs(right.rotation - exact.rotation) < 0.1)
  }

  const half = frameAtRelative(0.5)
  assert.ok(half.cx < APPROVED_SLOTS[0].cx)
  assert.ok(half.cx > APPROVED_SLOTS[1].cx)
  assert.ok(half.cy > APPROVED_SLOTS[0].cy)
  assert.ok(half.cy < APPROVED_SLOTS[1].cy)
})

test('uses one drag step source and advances on upward drag', () => {
  assert.equal(DRAG_STEP_RPX, 315)
  assert.equal(positionFromDrag(2, -DRAG_STEP_RPX / 2, DRAG_STEP_RPX), 2.5)
})

test('snaps to the nearest role and wraps circularly', () => {
  assert.equal(snapPosition(2.49, 6), 2)
  assert.equal(snapPosition(2.5, 6), 3)
  assert.equal(snapPosition(5.7, 6), 0)
  assert.equal(snapPosition(-0.7, 6), 5)
  assert.equal(wrapIndex(-1, 6), 5)
  assert.equal(wrapIndex(6, 6), 0)
})

test('select page binds the center-anchor carousel interaction contract', () => {
  const pageDir = path.join(__dirname, '..', 'pages', 'select')
  const markup = fs.readFileSync(path.join(pageDir, 'select.wxml'), 'utf8')
  const script = fs.readFileSync(path.join(pageDir, 'select.js'), 'utf8')
  const styles = fs.readFileSync(path.join(pageDir, 'select.wxss'), 'utf8')

  assert.match(markup, /catchtouchstart="onCarouselTouchStart"/)
  assert.match(markup, /catchtouchmove="onCarouselTouchMove"/)
  assert.match(markup, /catchtouchend="onCarouselTouchEnd"/)
  assert.match(markup, /wx:for="\{\{cards\}\}"/)
  assert.match(markup, /class="role-card-anchor/)
  assert.match(markup, /left: \{\{item\.cx\}\}rpx; top: \{\{item\.cy\}\}rpx;/)
  assert.match(markup, /bindtap="onConfirmRole"/)
  assert.doesNotMatch(markup, /trace-card/)
  assert.match(script, /DRAG_STEP_RPX/)
  assert.doesNotMatch(script, /const CARD_STEP_RPX/)
  assert.match(script, /buildCards/)
  assert.match(script, /positionFromDrag/)
  assert.match(script, /snapPosition/)
  assert.match(markup, /src="\/assets\/tab\/settings\.png"/)
  assert.match(styles, /width: 668rpx;/)
  assert.match(styles, /height: 154rpx;/)
})
