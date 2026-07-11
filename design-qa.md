# Select Arc Carousel Design QA

- source visual truth path: `/Users/Zhuanz/Desktop/已生成图像 1.png`
- latest captured implementation path: `/var/folders/3_/zcnzkb9s7jz7wj28whvfv_q80000gp/T/TemporaryItems/NSIRD_screencaptureui_uF4vLQ/截屏2026-07-11 11.23.00.png`
- normalized side-by-side evidence: `/Users/Zhuanz/todo-list/docs/qa/select/approved-vs-implementation-grid.png`
- viewport: target and implementation screen regions normalized to a `750rpx` design width
- state: one role centered, before confirmation

## Full-view comparison evidence

The normalized comparison confirmed that slots `-1`, `0`, and `+1` match the approved target. The user then manually drag-calibrated the two ambiguous partially clipped outer slots. The latest implementation screenshot predates those final two keyframe changes, so a new Developer Tools capture is required before the result can pass.

## Focused region comparison evidence

- Header: latest supplied screenshot is within a few rpx of the target and includes the circular profile icon.
- Carousel: slots `-1`, `0`, and `+1` align with the approved target. The latest screenshot still shows the pre-calibration outer slots; the new code uses the user's confirmed outer centers.
- Visual treatment: background and real role content remain separate follow-up concerns; this pass is intentionally limited to card geometry.
- Dock: remains bottom-safe-area anchored. Its absolute Y differs from the generated target because the real iPhone 12/13 viewport is shorter.

## Comparison history

### Pass 1

- Blocked before capture because the Developer Tools service port was disabled.

### Pass 2

- Evidence: user-supplied Developer Tools screenshot plus normalized side-by-side and 50% overlay.
- Findings: P1 carousel proportions/anchors, P1 outer-card clipping, P1 header hierarchy, P1 background depth, and P2 dock proportions/content.
- Fixes made:
  - Center anchor changed from `126,650` to `90,710` in the 750-rpx geometry system.
  - Card height changed from `176rpx` to `202rpx`; adjacent step changed from `270rpx` to `315rpx`.
  - Top and bottom outer-slot compression split into independently measured values.
  - Upper outer card gains an extra left exit offset while the lower continuation remains visible.
  - Header moved upward and left, with the existing `assets/tab/settings.png` used as the profile icon.
  - Role typography and cover size increased to match the target scale.
  - Dock widened to `668rpx`, increased to `154rpx` high, lowered, and its visible confirmation text was removed.
  - Background tokens were shifted toward deeper mist blue and lilac-gray.
- Post-fix visual evidence: not captured yet.

## Automated evidence

- `node --test tests/roleCarousel.test.js`: 7 passed, 0 failed after the user-calibrated correction.
- `node --check pages/select/select.js`: passed.
- `node --check src/ui/roleCarousel.js`: passed.

### Pass 3

- The three central slot centers and rotations were held fixed.
- User-confirmed outer keyframes replaced automatic edge estimates:
  - slot `-2`: `(205, 201)`, `-30deg`
  - slot `+2`: `(198, 1441)`, `30deg`
- Regression tests now treat these five positions as the approved static frame.
- Post-fix visual evidence: not captured yet.

### Pass 4 — static geometry checkpoint

- Evidence: user-supplied WeChat Developer Tools screenshot at `2026-07-11 11:23`.
- The user visually confirmed that all five static card positions are correct.
- This checkpoint locks the five integer keyframes before motion work begins.
- Static geometry result: passed.

## Remaining blocker

The Developer Tools CLI service port did not become available. Per the user's privacy preference, further desktop capture automation is disabled; visual verification uses only screenshots the user explicitly supplies.

Static geometry is approved. Drag interpolation and snap behavior still require a separate Developer Tools interaction pass after motion work begins.

final result: blocked
