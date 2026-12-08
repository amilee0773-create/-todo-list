const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const ROOT = path.join(__dirname, '..')
const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8')
function liveFiles(dir) {
  return fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap(entry => {
    const file = path.join(dir, entry.name)
    return entry.isDirectory() ? liveFiles(file) : /\.(wxss|wxml|json)$/.test(file) ? [file] : []
  })
}
const files = ['app.wxss', 'app.json', ...liveFiles('styles'), ...liveFiles('pages'), ...liveFiles('components'), ...liveFiles('custom-tab-bar')]
const styles = files.filter(file => file.endsWith('.wxss'))
function rules(file) {
  const source = read(file).replace(/\/\*[\s\S]*?\*\//g, '').replace(/@import[^;]+;/g, '')
  return Array.from(source.matchAll(/([^{}]+)\{([^{}]*)\}/g), match => ({ selector: match[1].trim(), body: match[2] }))
}
function rule(file, selector) {
  const result = rules(file).find(rule => rule.selector.split(',').some(value => value.trim() === selector))
  assert.ok(result, `missing rule: ${file}: ${selector}`)
  return result.body
}

test('UI keeps neutral colors, with the approved cool-white surface on the companion pages', () => {
  for (const file of files) {
    const source = read(file).replace(/\/\*[\s\S]*?\*\//g, '').replace(/--shadow-[\w-]+:[^;]+;/g, '')
    for (const match of source.matchAll(/#([0-9a-f]{3,8})\b/gi)) {
      const hex = match[1]
      if (hex.toUpperCase() === 'F4F5F8' && ['styles/tokens.wxss', 'styles/component-tokens.wxss', ...['home', 'achievements', 'settings', 'select'].map(page => `pages/${page}/${page}.json`)].includes(file)) continue
      const rgb = hex.length <= 4 ? hex.slice(0, 3).split('').map(x => x + x) : [hex.slice(0, 2), hex.slice(2, 4), hex.slice(4, 6)]
      assert.ok(rgb.every(x => x.toLowerCase() === rgb[0].toLowerCase()), `${file}: non-neutral ${match[0]}`)
    }
    for (const match of source.matchAll(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/gi)) {
      assert.ok(match[1] === match[2] && match[2] === match[3], `${file}: non-neutral ${match[0]}`)
    }
  }
})

test('all ten V1.0 color roles are defined centrally and page/component styles use tokens', () => {
  const tokens = read('styles/tokens.wxss')
  const expected = { 'page-bg': 'FFFFFF', surface: 'FFFFFF', 'surface-white': 'FFFFFF', 'surface-muted': 'F2F2F2', 'text-primary': '171717', 'text-secondary': '707070', 'text-muted': '999999', border: 'D5D5D5', 'control-dark': '202020', 'control-light': 'FFFFFF' }
  for (const [name, hex] of Object.entries(expected)) assert.match(tokens, new RegExp(`--color-${name}:\\s*#${hex};`, 'i'))
  for (const file of styles.filter(file => !['styles/tokens.wxss', 'styles/component-tokens.wxss', 'pages/onboarding/onboarding.wxss'].includes(file))) {
    assert.doesNotMatch(read(file), /#[0-9a-f]{3,8}\b|rgba?\(/i, `${file}: scattered paint value`)
  }
  const definitions = new Set(Array.from(tokens.matchAll(/(--[\w-]+):/g), match => match[1]))
  for (const file of styles) for (const match of read(file).matchAll(/var\((--[\w-]+)/g)) {
    assert.ok(definitions.has(match[1]) || match[1] === '--home-hero-inline-pad', `${file}: undefined ${match[1]}`)
  }
  assert.match(read('custom-tab-bar/index.wxss'), /@import "\.\.\/styles\/component-tokens.wxss"/)
  assert.equal(read('styles/component-tokens.wxss').split('\n').slice(1).join('\n'), tokens.replace('page, .ui-tokens', '.ui-tokens'))
  assert.match(read('custom-tab-bar/index.wxml'), /class="tab-bar ui-tokens"/)
})

test('only explicit panels and interactive card states cast token shadows', () => {
  const elevated = new Set(['.glass-card-strong', '.glass-card-dark-strong', '.companion-hero', '.home-page .glass-card-strong', '.home-page .companion-hero.glass-card-strong', '.delete-confirm-card', '.hero', '.roleHero', '.styleModalCard', '.clearConfirmDialog', '.role-card::before', '.role-card.is-selected::before', '.selection-dock::before', '.style-sheet-panel', '.add-modal-card', '.celebration-card', '.celebration-card.intensity-low', '.celebration-card.intensity-medium', '.celebration-card.intensity-high'])
  const neuHome = new Set(['.home-page .task-section::after', '.task-done-check', '.home-page .task-done-btn:active .task-done-check', '.home-page .glass-fab', '.home-page .glass-fab:active'])
  const neuComponents = {
    'pages/achievements/achievements.wxss': new Set(['.todayPill', '.todayPill.tappable:active', '.focusCard', '.hiddenAchievementCard']),
    'pages/settings/settings.wxss': new Set(['.styleActivePill', '.groupCard', '.dangerBtn', '.dangerBtn:active', '.styleModalBtn', '.styleModalBtn:active', '.clearConfirmButton', '.clearConfirmButton:active', '.preference-switch', '.preference-switch::before']),
    'pages/select/select.wxss': new Set(['.select-profile-icon', '.dock-confirm::before', '.dock-confirm:active::before', '.style-sheet-confirm', '.style-sheet-confirm--pressed']),
    'components/TaskAddPanel/TaskAddPanel.wxss': new Set(['.add-input-glass', '.add-control-item', '.ai-steps', '.add-main-btn', '.add-main-btn:active', '.add-picker-cabin', '.add-input-glass:focus-within'])
  }
  for (const file of styles.filter(file => !['styles/tokens.wxss', 'styles/component-tokens.wxss'].includes(file))) {
    for (const { selector, body } of rules(file)) {
      for (const match of body.matchAll(/(?:^|;)\s*box-shadow:\s*([^;]+)/g)) {
        if (match[1].trim() === 'none' || match[1].trim() === 'none !important') continue
        assert.match(match[1].trim(), /^var\(--shadow-(?:floating|elevated|card-rest|card-hover|card-selected|neu-raised|neu-inset|neu-control-raised|neu-control-inset)\)$/, `${file}: custom shadow`)
        for (const item of selector.split(',')) {
          const value = item.trim()
          const cardState = /^(?:\.glass-card(?:-dark)?-strong:active|\.home-page \.(?:task-card\.glass-card:active|companion-hero\.glass-card-strong:(?:active|hover)|task-swipe-body:not\(\.is-swiping\):hover)|\.(?:hiddenAchievementCard|styleOption|add-control-item)(?::active|\.(?:is-expanded|is-selected|is-picking)|:not\(\.[\w-]+\):hover)|\.(?:hero|roleHero):hover|\.carousel-stage:not\(\.is-dragging\) \.role-card:not\(\.is-selected\):hover::before|\.style-sheet-option\.is-selected|\.tab-item-inner\.is-selected|\.task-card:active|\.focusCard\.tappable:active)$/.test(value)
          const neuControl = file === 'pages/home/home.wxss' && neuHome.has(value) || file === 'custom-tab-bar/index.wxss' && value === '.tab-item-inner:active'
          assert.ok(elevated.has(value) || cardState || neuControl || neuComponents[file]?.has(value), `${file}: unapproved shadow on ${value}`)
        }
      }
    }
  }
  assert.match(read('styles/tokens.wxss'), /--shadow-card-hover: 0 8px 20px rgba\(30, 25, 45, 0\.06\), 0 2px 5px rgba\(30, 25, 45, 0\.035\)/)
  assert.match(read('styles/tokens.wxss'), /--card-hover-lift: -2px;/)
  for (const file of ['app.wxss', 'pages/home/home.wxss', 'pages/achievements/achievements.wxss', 'pages/settings/settings.wxss', 'components/TaskAddPanel/TaskAddPanel.wxss', 'components/CelebrationModal/CelebrationModal.wxss']) {
    assert.doesNotMatch(read(file), /var\(--shadow-(?:floating|elevated)\)/, `${file}: legacy heavy shadow`)
  }
})

test('UI surfaces are opaque and free of glass, glows and theme-specific paint', () => {
  for (const file of styles) {
    const source = read(file).replace(/--shadow-neu-[\w-]+:[^;]+;/g, '')
    assert.doesNotMatch(source, /backdrop-filter:\s*(?!none)[a-z]+\(|inset\s+\d|(?:linear|radial)-gradient\(|\.theme-[\w-]+\s*\{/i)
  }
  assert.match(rule('pages/home/home.wxss', '.task-done-btn'), /color: var\(--color-neu-text\)/)
  assert.match(rule('components/CelebrationModal/CelebrationModal.wxss', '.celebration-close'), /background: var\(--color-control-dark\)/)
  assert.match(rule('components/TaskAddPanel/TaskAddPanel.wxss', '.add-main-btn'), /color: var\(--color-neu-text\)/)
})

test('onboarding media contract and role wheel motion remain protected', () => {
  const onboarding = read('pages/onboarding/onboarding.wxml')
  assert.match(onboarding, /autoplay="\{\{true\}\}"/)
  assert.match(onboarding, /loop="\{\{true\}\}"/)
  assert.match(onboarding, /object-fit="contain"/)
  assert.match(onboarding, /bindloadedmetadata="onOnboardingVideoLoadedMetadata"/)
  assert.match(rule('pages/onboarding/onboarding.wxss', '.onboardingHeroMedia'), /width: 530rpx/)
  assert.match(rule('pages/onboarding/onboarding.wxss', '.onboardingHeroMedia'), /height: 298rpx/)
  assert.match(rule('pages/select/select.wxss', '.role-card-anchor'), /left 420ms cubic-bezier\(0\.22, 0\.78, 0\.18, 1\)/)
  assert.match(rule('pages/select/select.wxss', '.role-card'), /transform 420ms cubic-bezier\(0\.22, 0\.78, 0\.18, 1\)/)
  assert.match(read('pages/select/select.wxml'), /catchtouchcancel="onCarouselTouchCancel"/)
  assert.match(read('components/CelebrationModal/CelebrationModal.wxml'), /mode="aspectFit"/)
})
