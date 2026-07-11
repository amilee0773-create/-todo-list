# Black, White, and PANTONE 2412 C Color System

## Goal

Replace the Mini Program's blue, lilac, pink, yellow, and neutral-gray palette with a strict three-color system grounded in the supplied reference image:

- Black: `#000000`
- White: `#FFFFFF`
- Action green: `#00FFB9` (screen value; closest print reference: PANTONE 2412 C)

This change is color-only. The approved role-carousel card dimensions, centers, rotations, radii, spacing, clipping, dock geometry, and interaction structure must not change.

## Chosen Direction

The user selected a mixed light/dark system:

- Emotional and celebratory moments use black backgrounds.
- Daily utility screens use white backgrounds.
- Green is reserved for action, selected, active, progress, and completion states.

No gray color token, alternate green, blue, purple, pink, yellow, cream, or tinted neutral is allowed. Glass depth is created only by alpha compositing black, white, and `#00FFB9`; this does not introduce a fourth palette color.

## Page Assignment

### Dark emotional surfaces

- Onboarding page
- Role-selection page
- Completion celebration modal

These screens use black surfaces, white primary content, and `#00FFB9` accents.

### Light daily surfaces

- Home page
- Add-task panel
- Achievements page
- Settings page

These screens use white surfaces, black content, and `#00FFB9` accents.

## Component Color Mapping

### Backgrounds and cards

- Dark page background: solid black.
- Dark cards and panels: translucent black or white glass over black, with white borders.
- Light page background: solid white.
- Light cards and panels: translucent white glass over black/green/white background fields, with black borders.
- Selected and primary-action surfaces: solid `#00FFB9` with black text/icons.
- Decorative blue mist, lilac glow, warm cover gradients, and the blue role-selection ambient reference layer are removed from rendering.

### Glass treatment on every page

- Every page and modal uses the same transparent-glass language for its cards, panels, docks, sheets, and grouped controls.
- Glass uses `backdrop-filter` / `-webkit-backdrop-filter`, a transparent surface made only from black or white, and a one-color black/white edge.
- Green glass is reserved for selected or active surfaces; it is not a general neutral card fill.
- Large background depth fields may use only black, white, or `#00FFB9` with transparency and blur.
- No literal gray value is permitted. Apparent neutral depth may occur only as the optical result of transparent black/white layers.
- Existing radii, card silhouettes, component dimensions, and layout remain unchanged; only fill, border, shadow, blur, and foreground colors change.

### Typography and hierarchy

- Text on black: white.
- Text on white: black.
- Text on green: black.
- Secondary hierarchy is communicated with font size, weight, spacing, and line style—not gray text.
- Disabled or low-priority states use outline/dash/pattern differences and explicit copy—not gray.

### Controls and states

- Primary buttons, active switches, progress, selected tabs, check states, and completion feedback: `#00FFB9` with black foreground.
- Inactive controls: black/white according to their page surface.
- Bottom tab bar: white background, black inactive items, green active item.
- Destructive actions remain black/white and use explicit wording; red is not introduced.

### Role-selection page

- Preserve all five approved carousel keyframes exactly.
- Preserve card width, height, radius, center-anchor rendering, meter position, and dock geometry.
- Replace the mist-blue page with black.
- Keep card bodies black with white borders and white copy.
- Use green for the selected role cover and selected/active indicators.
- Non-selected role covers remain within the same three-color system; no per-role rainbow gradients.

## Implementation Boundary

- Add one canonical color-token section to `app.wxss` and consume those values consistently where Mini Program WXSS inheritance permits, including shared glass alpha and blur tokens.
- Replace hard-coded chromatic values across page and component WXSS/WXML/JSON files.
- Do not edit `src/ui/roleCarousel.js` geometry constants.
- Do not edit layout measurements, transforms, card dimensions, or spacing as part of this change.
- Existing reference images and product IP assets may remain in the repository, but blue/purple reference imagery must not be rendered in the live UI.

## Verification

- Add a source audit test that rejects banned chromatic literals in live WXSS, WXML, and page JSON files.
- Keep the existing five-slot carousel geometry tests unchanged and passing.
- Run JavaScript syntax checks.
- Verify each page in WeChat Developer Tools with user-supplied screenshots.
- Compare the role-selection screenshot against the approved static-geometry checkpoint to confirm that only color changed.

## Success Criteria

- Every visible live UI surface uses only black, white, and `#00FFB9` as intentional colors.
- Every page retains a coherent transparent-glass treatment without introducing gray tokens.
- No blue, purple, pink, yellow, cream, or explicit gray remains in rendered styles.
- Green is visually meaningful and not used as a general background everywhere.
- Text contrast remains readable: green always carries black foreground text/icons.
- The committed carousel geometry snapshot remains byte-for-byte unchanged.
