const calmProgress = require('./calm-progress/index')
const gentleCompanion = require('./gentle-companion/index')
const steadyCare = require('./steady-care/index')
const cheerfulPraise = require('./cheerful-praise/index')

const EMPTY_CATALOG = Object.freeze([])

const FINISH_SCENE_KEYS = Object.freeze({
  normal: true,
  first_completion: true,
  hard_task: true,
  night: true
})

const STYLE_BY_ID = Object.freeze({
  [calmProgress.style_id]: calmProgress,
  [gentleCompanion.style_id]: gentleCompanion,
  [steadyCare.style_id]: steadyCare,
  [cheerfulPraise.style_id]: cheerfulPraise
})

function getEncouragementStyleDefinition(styleId) {
  if (typeof styleId !== 'string' || !styleId) return null
  return STYLE_BY_ID[styleId] || null
}

function isSupportedEncouragementStyle(styleId) {
  return getEncouragementStyleDefinition(styleId) !== null
}

function getHomeCompanionCatalog(styleId) {
  const def = getEncouragementStyleDefinition(styleId)
  if (!def || !def.copy_catalog || !Array.isArray(def.copy_catalog.home_companion)) {
    return EMPTY_CATALOG
  }
  return def.copy_catalog.home_companion
}

function getFinishCopyCatalog(styleId, sceneKey) {
  if (!FINISH_SCENE_KEYS[sceneKey]) return EMPTY_CATALOG
  const def = getEncouragementStyleDefinition(styleId)
  if (!def || !def.copy_catalog || !def.copy_catalog.finish) return EMPTY_CATALOG
  const list = def.copy_catalog.finish[sceneKey]
  if (!Array.isArray(list)) return EMPTY_CATALOG
  return list
}

function getStyleCardMotion(styleId) {
  const def = getEncouragementStyleDefinition(styleId)
  if (!def || !def.motion_profile) return ''
  const motion = def.motion_profile.card_motion
  return typeof motion === 'string' ? motion : ''
}

module.exports = {
  getEncouragementStyleDefinition,
  isSupportedEncouragementStyle,
  getHomeCompanionCatalog,
  getFinishCopyCatalog,
  getStyleCardMotion
}
