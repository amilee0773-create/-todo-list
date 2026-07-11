# Select Arc Carousel Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a functional curved role wheel on the existing WeChat Mini Program select page that matches the approved visual target and preserves the existing role-selection business flow.

**Architecture:** Put all carousel math in a small CommonJS module so it can be tested outside WeChat. The page owns touch state, converts drag pixels to floating role positions, asks the geometry module for card render data, and persists the centered role only when the user confirms.

**Tech Stack:** WeChat Mini Program WXML/WXSS/JavaScript, CommonJS modules, Node.js built-in test runner.

## Global Constraints

- Preserve the approved card positions, proportions, fan rhythm, right-side meter, and fixed bottom dock.
- Use one shared curved path; never assign unrelated per-card positions.
- Keep all moving cards the same size.
- Do not generate or invent people or IP characters.
- Preserve the existing `userStore.setProfileFromMbti()` and `wx.switchTab()` business flow.
- Keep the WeChat capsule and safe areas unobstructed.

---

### Task 1: Carousel Geometry

**Files:**
- Create: `src/ui/roleCarousel.js`
- Create: `tests/roleCarousel.test.js`

**Interfaces:**
- Produces: `wrapIndex(index, count)`, `positionFromDrag(start, deltaY, pixelsPerStep)`, `snapPosition(position, count)`, and `buildCards(items, activePosition)`.

- [ ] **Step 1: Write failing geometry tests**

Tests must assert that the center card is horizontal, adjacent cards rotate symmetrically, every card keeps the same dimensions, upward drag advances the floating position, and snapping wraps across the list.

- [ ] **Step 2: Run the tests and verify RED**

Run: `node --test tests/roleCarousel.test.js`

Expected: failure because `src/ui/roleCarousel.js` does not exist.

- [ ] **Step 3: Implement the minimum geometry module**

Use a 750-rpx coordinate system with a quadratic horizontal arc, piecewise-compressed outer vertical positions, linear rotation, progressive scale/opacity, and circular role wrapping.

- [ ] **Step 4: Run the tests and verify GREEN**

Run: `node --test tests/roleCarousel.test.js`

Expected: all role-carousel tests pass with zero failures.

### Task 2: Interactive Select Page

**Files:**
- Modify: `pages/select/select.js`
- Modify: `pages/select/select.wxml`
- Modify: `pages/select/select.wxss`
- Modify: `pages/select/select.json`

**Interfaces:**
- Consumes: `buildCards`, `positionFromDrag`, `snapPosition`, and `wrapIndex` from Task 1.
- Produces: touch handlers, tap-to-center behavior, selected-role dock state, and confirmation behavior.

- [ ] **Step 1: Add a failing static contract test**

Extend `tests/roleCarousel.test.js` to assert that the page markup includes touch handlers, a repeated card template, a fixed dock confirmation binding, and no legacy `trace-card` classes.

- [ ] **Step 2: Run the tests and verify RED**

Run: `node --test tests/roleCarousel.test.js`

Expected: failure while the legacy static trace markup remains.

- [ ] **Step 3: Implement page behavior and markup**

Load roles, shorten display names from the existing role data, compute the card render model, handle drag/tap/snap, update the dock, and confirm through the existing store.

- [ ] **Step 4: Implement the approved visual system**

Replace the trace stylesheet with safe-area-aware mist background, uniform glass cards, curved fan positioning driven by inline transforms, abstract role color fields, right-side meter, and a fixed bottom dock.

- [ ] **Step 5: Run the tests and verify GREEN**

Run: `node --test tests/roleCarousel.test.js`

Expected: every geometry and static contract test passes.

### Task 3: Verification and Design QA

**Files:**
- Create: `design-qa.md`
- Save: implementation screenshots under `docs/qa/select/`

**Interfaces:**
- Consumes: approved target image and the rendered Developer Tools screenshot.
- Produces: a design-QA result with exact evidence paths and `final result: passed` or `final result: blocked`.

- [ ] **Step 1: Run fresh automated verification**

Run: `node --test tests/roleCarousel.test.js`

Expected: zero failures.

- [ ] **Step 2: Inspect the page in WeChat Developer Tools**

Verify initial center selection, vertical drag, snap behavior, tap-to-center behavior, dock update, and confirmation navigation.

- [ ] **Step 3: Capture and compare**

Capture the implementation at the same state as the approved target, place source and implementation together for comparison, and record all P0/P1/P2 mismatches.

- [ ] **Step 4: Fix blocking visual differences and repeat**

Repeat capture and comparison until no actionable P0/P1/P2 mismatch remains or a named platform blocker is reached.

- [ ] **Step 5: Write the final QA report**

Write source path, implementation screenshot path, viewport, state, comparison history, interaction checks, console state, and the exact final result to `design-qa.md`.
