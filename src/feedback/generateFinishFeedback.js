const userStore = require('../store/userStore')
const taskStore = require('../store/taskStore')
const { getRoleByMbti } = require('../content/roles')
const { getCopyLibraryMock } = require('../content/copyLibrary')
const { getAnimationsMock } = require('../content/animations')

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

function resolveScene({ completedTask, completedAtTs }) {
  const h = hourOf(completedAtTs)
  const isNight = (h >= 22 && h <= 23) || (h >= 0 && h <= 5)
  if (isNight) return 'night'

  const isHard = completedTask && completedTask.difficulty === '很难'
  if (isHard) return 'hard'

  const isFirst = taskStore.isFirstCompletionTodayBefore(completedAtTs)
  if (isFirst) return 'first'

  return 'normal'
}

function resolveIntensity(scene) {
  if (scene === 'normal') return 1
  if (scene === 'first') return 2
  if (scene === 'hard') return 3
  if (scene === 'night') return 3
  return 1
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

function pickAnimation({ scene, intensity, theme_color_group }) {
  const all = getAnimationsMock()
  const candidates = all.filter(a => {
    if (a.scene_type !== scene) return false
    if (a.intensity_level !== intensity) return false
    if (a.theme_color_group && a.theme_color_group !== theme_color_group) return false
    return true
  })
  return pickRandom(candidates) || pickRandom(all.filter(a => a.scene_type === scene)) || pickRandom(all)
}

function makeAchievementHint(scene, litToday) {
  if (scene === 'night') return '深夜完成也算数。'
  if (scene === 'hard') return '困难任务已点亮。'
  if (scene === 'first') return '今天的第一盏灯亮了。'
  return litToday >= 3 ? '今天已经点亮好几件小事了。' : '小事被完成，就会慢慢变成底气。'
}

function splitCopyEmphasis(copy_text) {
  const keys = ['真的很棒', '你真的有力量']
  const text = copy_text || ''
  for (let i = 0; i < keys.length; i += 1) {
    const key = keys[i]
    const idx = text.indexOf(key)
    if (idx < 0) continue
    return {
      copy_before: text.slice(0, idx),
      copy_emphasis: key,
      copy_after: text.slice(idx + key.length)
    }
  }
  return {
    copy_before: text,
    copy_emphasis: '',
    copy_after: ''
  }
}

function makeRoleActionIdPlaceholder(scene) {
  return `role_action_${scene}_placeholder`
}

function generateFinishFeedback({ completedTask }) {
  const profile = userStore.getProfile()
  const role = getRoleByMbti(profile.mbti_type) || null
  const completedAtTs = (completedTask && completedTask.completed_at) || Date.now()

  const scene = resolveScene({ completedTask, completedAtTs })
  const intensity = resolveIntensity(scene)

  const theme_color_group = (role && role.color_group) || profile.color_group || 'sky'
  const role_name = (role && role.role_name) || profile.role_name || '你的角色'

  const difficulty_level = completedTask && completedTask.difficulty === '很难' ? 'hard' : 'any'
  const pickedCopy = pickCopy({ mbti_type: profile.mbti_type || 'ANY', scene, difficulty_level })
  const pickedAnim = pickAnimation({ scene, intensity, theme_color_group })

  const today = taskStore.todayYMD()
  const litToday = taskStore.countCompletedOnDay(today)
  const copy_text = pickedCopy ? pickedCopy.copy_text : '完成了，就值得被认真庆祝。'
  const achievement_hint = makeAchievementHint(scene, litToday)
  const emphasis = splitCopyEmphasis(copy_text)

  return {
    animation_id: pickedAnim ? pickedAnim.animation_id : 'a_placeholder',
    role_action_id: makeRoleActionIdPlaceholder(scene),
    copy_id: pickedCopy ? pickedCopy.copy_id : 'c_placeholder',
    copy_text,
    copy_before: emphasis.copy_before,
    copy_emphasis: emphasis.copy_emphasis,
    copy_after: emphasis.copy_after,
    achievement_hint,
    button_texts: ['收下这次庆祝', '查看今日进度'],
    role_name,
    theme_color_group
  }
}

module.exports = generateFinishFeedback

