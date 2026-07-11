# Select Arc Carousel Design

## Goal

Rebuild the WeChat Mini Program role-selection page as a faithful adaptation of the approved visual target at `/Users/Zhuanz/Desktop/已生成图像 1.png`.

The screen lets a user browse companion roles through one continuous curved wheel, settle one role into the horizontal center position, and confirm the choice from the fixed bottom dock.

## Visual Structure

- The page uses a full-screen mist-blue background with blurred blue, cyan, and lilac light fields.
- The WeChat status bar and top-right capsule remain system-owned; content leaves that area clear.
- The header sits at upper left and contains the title `选择陪伴角色` and subtitle `MBTI / 鼓励方式`.
- Five card positions are visible at once: two above center, one selected center, and two below center.
- Every card has identical dimensions, radius, border, and content layout.
- The selected center card is horizontal, brightest, and visually sharpest.
- Cards above and below follow one shared arc. Five approved keyframes determine their centers and rotations; drag motion is interpolated continuously between those keyframes.
- A subtle vertical meter sits to the right of the selected card.
- A fixed glass dock sits above the bottom safe area and shows the selected role plus a confirmation control.
- Role artwork is intentionally represented by abstract color fields until the user's IP assets are provided. No people or generated characters are introduced.

## Motion Model

- A vertical drag changes a floating active-role position.
- Upward drag advances to later roles; downward drag returns to earlier roles.
- During drag, card centers move continuously along the shared arc and their rotation changes continuously.
- On release, the floating position rounds to the nearest role and wraps circularly across the six roles.
- Tapping a visible card animates that role into the center slot.
- The bottom dock updates with the centered role.
- Confirming persists the role through the existing `userStore` flow and switches to the home tab.

## Geometry

The geometry is expressed in the Mini Program's 750-rpx design coordinate system.

- Card size: `534rpx × 208rpx`.
- Slot `-2`: center `(205, 201)`, rotation `-30deg` (user drag-calibrated).
- Slot `-1`: center `(319, 509)`, rotation `-15deg`.
- Slot `0`: center `(357, 826)`, rotation `0deg`.
- Slot `+1`: center `(320, 1141)`, rotation `15deg`.
- Slot `+2`: center `(198, 1441)`, rotation `30deg` (user drag-calibrated).
- Integer slots are immutable visual targets; fractional drag positions use continuous interpolation between them.
- Cards farther than the two outer slots become non-interactive and invisible.

## Accessibility and Platform Constraints

- Cards and confirmation control expose explicit labels.
- Text remains readable over glass surfaces with a stronger blue backdrop and text shadow.
- Touch handling is confined to the carousel region so the bottom dock remains reliable.
- The page accounts for status-bar height and bottom safe area.
- No horizontal page scroll is introduced.

## Verification

- Pure geometry and snapping behavior are covered by Node tests.
- WXML, WXSS, and JavaScript are checked for syntax and expected bindings.
- The rendered page is captured in WeChat Developer Tools at the same state as the approved target.
- Design QA compares the approved target and implementation screenshot at matching crop and viewport before handoff.
