const userStore = require('../store/userStore')
const taskStore = require('../store/taskStore')
const { getCopyLibraryMock } = require('../content/copyLibrary')
const {
  getEncouragementStyleDefinition,
  isSupportedEncouragementStyle,
  getFinishCopyCatalog,
  getStyleCardMotion
} = require('../content/finish-feedback/encouragement-styles/index')
const chillModeDefinition = require('../content/finish-feedback/chill-mode/index')
const returningUserDefinition = require('../content/finish-feedback/returning-user/index')

const DEFAULT_MODIFIERS = Object.freeze({
  encouragement_style: '',
  chill_mode: false,
  returning_first_completion: false
})

const DEFAULT_ENVIRONMENT = Object.freeze({
  is_night: false
})

const CARD_MOTION = Object.freeze({
  standard_float: 'standard_float',
  gentle_float: 'gentle_float',
  confident_pop: 'confident_pop',
  calm_glide: 'calm_glide',
  steady_breathe: 'steady_breathe',
  cheerful_pop: 'cheerful_pop',
  chill_breathe: 'chill_breathe'
})

const INTJ_CELEBRATION_GIFS = Object.freeze([
  '/assets/characters/intj/intj-celebrate-1.gif',
  '/assets/characters/intj/intj-celebrate-2.gif',
  '/assets/characters/intj/intj-celebrate-3.gif',
  '/assets/characters/intj/intj-celebrate-4.gif',
  '/assets/characters/intj/intj-celebrate-5.gif'
])

function hourOf(ts) {
  try {
    return new Date(ts).getHours()
  } catch (e) {
    return -1
  }
}

function pickRandom(list) {
  if (!list || list.length === 0) return null
  const idx = Math.floor(Math.random() * list.length)
  return list[idx]
}

function createFeedbackResult(overrides) {
  const src = overrides || {}
  const rest = Object.assign({}, src)
  delete rest.modifiers
  delete rest.environment
  return {
    main_scene: 'normal',
    intensity: 'medium',
    card_motion: CARD_MOTION.standard_float,
    visual_image: null,
    copy_text: '',
    achievement_hint: '',
    role_action_id: '',
    ...rest,
    modifiers: {
      ...DEFAULT_MODIFIERS,
      ...(src.modifiers || {})
    },
    environment: {
      ...DEFAULT_ENVIRONMENT,
      ...(src.environment || {})
    }
  }
}

function collectCompletionFacts(completedTask) {
  const completedAtTs = (completedTask && completedTask.completed_at) || Date.now()
  const h = hourOf(completedAtTs)
  const isNight = (h >= 22 && h <= 23) || (h >= 0 && h <= 5)
  const isHard = Boolean(completedTask && completedTask.difficulty === '很难')
  const isFirst = taskStore.isFirstCompletionTodayBefore(completedAtTs)
  return {
    completedTask,
    completedAtTs,
    isNight,
    isHard,
    isFirst
  }
}

function resolveMainScene(facts) {
  if (facts.isFirst) return 'first_completion'
  if (facts.isHard) return 'hard_task'
  return 'normal'
}

function resolveModifiers(context) {
  const ctx = context || {}
  const rawStyle = typeof ctx.encouragement_style === 'string'
    ? ctx.encouragement_style
    : ''
  const encouragement_style = isSupportedEncouragementStyle(rawStyle)
    ? getEncouragementStyleDefinition(rawStyle).style_id
    : ''
  const chill_mode = ctx.chill_mode === true
  const returning_first_completion = ctx.returning_first_completion === true
  return {
    encouragement_style,
    chill_mode,
    returning_first_completion
  }
}

function resolveEnvironment(facts) {
  return {
    is_night: Boolean(facts.isNight)
  }
}

/**
 * Priority: chill → night → returning first → main_scene energy.
 */
function resolveIntensity(main_scene, environment, modifiers) {
  if (modifiers && modifiers.chill_mode) return 'low'
  if (environment && environment.is_night) return 'low'
  if (modifiers && modifiers.returning_first_completion) return 'low'
  if (main_scene === 'hard_task') return 'high'
  if (main_scene === 'first_completion') return 'medium'
  return 'low'
}

/**
 * Priority: chill → night → returning first → style motion → main_scene.
 */
function resolveCardMotion(main_scene, environment, modifiers) {
  if (modifiers && modifiers.chill_mode) {
    return CARD_MOTION.chill_breathe
  }

  if (environment && environment.is_night) {
    return CARD_MOTION.gentle_float
  }

  if (modifiers && modifiers.returning_first_completion) {
    return CARD_MOTION.gentle_float
  }

  const styleMotion = getStyleCardMotion(
    modifiers && modifiers.encouragement_style
  )
  if (styleMotion) {
    return styleMotion
  }

  if (main_scene === 'hard_task') {
    return CARD_MOTION.confident_pop
  }
  if (main_scene === 'first_completion') {
    return CARD_MOTION.gentle_float
  }
  return CARD_MOTION.standard_float
}

/**
 * Copy library legacy keys: normal / first / hard / night.
 * Main celebration facts win; night copy only applies to ordinary night completions.
 */
function resolveCopyLibrarySceneKey(main_scene, environment) {
  if (main_scene === 'first_completion') return 'first'
  if (main_scene === 'hard_task') return 'hard'
  if (environment && environment.is_night) return 'night'
  return 'normal'
}

/**
 * Encouragement / chill / returning finish catalog keys.
 * first_completion / hard_task win over ordinary night.
 */
function resolveStyleCopySceneKey(main_scene, environment) {
  if (main_scene === 'first_completion') return 'first_completion'
  if (main_scene === 'hard_task') return 'hard_task'
  if (environment && environment.is_night) return 'night'
  return 'normal'
}

function resolveChillCopySceneKey(main_scene, environment) {
  return resolveStyleCopySceneKey(main_scene, environment)
}

function resolveReturningCopySceneKey(main_scene, environment) {
  return resolveStyleCopySceneKey(main_scene, environment)
}

function pickCopy({ mbti_type, scene, difficulty_level }) {
  const all = getCopyLibraryMock().filter(c => c.enabled)
  const candidates = all.filter(c => {
    if (c.scene_type !== scene) return false
    if (c.mbti_type !== 'ANY' && c.mbti_type !== mbti_type) return false
    if (scene === 'hard' && c.difficulty_level !== 'hard') return false
    if (scene !== 'hard' && c.difficulty_level !== 'any') return false
    return true
  })
  return pickRandom(candidates) || pickRandom(all.filter(c => c.scene_type === scene)) || pickRandom(all)
}

function resolveMbtiCopyText({ profile, facts, main_scene, environment }) {
  const libraryScene = resolveCopyLibrarySceneKey(main_scene, environment)
  const difficulty_level = facts.isHard ? 'hard' : 'any'
  const pickedCopy = pickCopy({
    mbti_type: (profile && profile.mbti_type) || 'ANY',
    scene: libraryScene,
    difficulty_level
  })
  return pickedCopy ? pickedCopy.copy_text : '完成了，就值得被认真庆祝。'
}

/**
 * Priority: returning → chill → style → MBTI → fallback.
 * Never concatenate fragments.
 */
function resolveCopyText({ profile, facts, main_scene, environment, modifiers }) {
  if (modifiers && modifiers.returning_first_completion) {
    const returningScene = resolveReturningCopySceneKey(main_scene, environment)
    const returningCopy = returningUserDefinition.finish[returningScene]
    if (typeof returningCopy === 'string' && returningCopy.trim()) {
      return returningCopy.trim()
    }
  }

  if (modifiers && modifiers.chill_mode) {
    const chillScene = resolveChillCopySceneKey(main_scene, environment)
    const chillCopy = chillModeDefinition.finish[chillScene]
    if (typeof chillCopy === 'string' && chillCopy.trim()) {
      return chillCopy.trim()
    }
  }

  const styleScene = resolveStyleCopySceneKey(main_scene, environment)
  const styleCatalog = getFinishCopyCatalog(
    modifiers && modifiers.encouragement_style,
    styleScene
  )
  const stylePicked = pickRandom(styleCatalog)
  if (typeof stylePicked === 'string' && stylePicked.trim()) {
    return stylePicked.trim()
  }
  return resolveMbtiCopyText({ profile, facts, main_scene, environment })
}

function resolveAchievementHint(main_scene, environment, litToday, modifiers) {
  if (modifiers && modifiers.returning_first_completion) {
    const returningScene = resolveReturningCopySceneKey(main_scene, environment)
    const returningHint = returningUserDefinition.achievement_hint[returningScene]
    if (typeof returningHint === 'string' && returningHint.trim()) {
      return returningHint.trim()
    }
  }

  if (modifiers && modifiers.chill_mode) {
    const chillScene = resolveChillCopySceneKey(main_scene, environment)
    const chillHint = chillModeDefinition.achievement_hint[chillScene]
    if (typeof chillHint === 'string' && chillHint.trim()) {
      return chillHint.trim()
    }
  }

  if (main_scene === 'first_completion') {
    return '今天的第一盏灯亮了。'
  }
  if (main_scene === 'hard_task') {
    return '困难任务已点亮。'
  }
  if (environment && environment.is_night) {
    return '深夜完成也算数。'
  }
  return litToday >= 3
    ? '今天已经点亮好几件小事了。'
    : '小事被完成，就会慢慢变成底气。'
}

function resolveRoleActionId(main_scene, environment) {
  if (main_scene === 'first_completion') {
    return 'role_action_first_placeholder'
  }
  if (main_scene === 'hard_task') {
    return 'role_action_hard_placeholder'
  }
  if (environment && environment.is_night) {
    return 'role_action_night_placeholder'
  }
  return 'role_action_normal_placeholder'
}

function resolveVisualImage(profile) {
  const mbti = profile && typeof profile.mbti_type === 'string'
    ? profile.mbti_type
    : ''
  if (mbti !== 'INTJ') return null
  return pickRandom(INTJ_CELEBRATION_GIFS)
}

function readOptionalContext(input) {
  if (!input || typeof input !== 'object') return {}
  if (input.context && typeof input.context === 'object') {
    return {
      encouragement_style: input.context.encouragement_style,
      chill_mode: input.context.chill_mode,
      returning_first_completion: input.context.returning_first_completion
    }
  }
  return {
    encouragement_style: input.encouragement_style,
    chill_mode: input.chill_mode,
    returning_first_completion: input.returning_first_completion
  }
}

function generateFinishFeedback(input) {
  const completedTask = input && input.completedTask
  const optionalContext = readOptionalContext(input)

  const facts = collectCompletionFacts(completedTask)
  const main_scene = resolveMainScene(facts)
  const modifiers = resolveModifiers(optionalContext)
  const environment = resolveEnvironment(facts)

  const profile = userStore.getProfile()
  const today = taskStore.todayYMD()
  const litToday = taskStore.countCompletedOnDay(today)

  const copy_text = resolveCopyText({
    profile,
    facts,
    main_scene,
    environment,
    modifiers
  })
  const intensity = resolveIntensity(main_scene, environment, modifiers)
  const card_motion = resolveCardMotion(main_scene, environment, modifiers)
  const achievement_hint = resolveAchievementHint(
    main_scene,
    environment,
    litToday,
    modifiers
  )
  const role_action_id = resolveRoleActionId(main_scene, environment)
  const visual_image = resolveVisualImage(profile)

  return createFeedbackResult({
    main_scene,
    modifiers,
    environment,
    intensity,
    card_motion,
    visual_image,
    copy_text,
    achievement_hint,
    role_action_id
  })
}

module.exports = generateFinishFeedback
