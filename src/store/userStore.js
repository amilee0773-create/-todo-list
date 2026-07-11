const { getRoleByMbti } = require('../content/roles')

const STORAGE_KEY = 'local_user'

// 临时映射：鼓励风格 -> MBTI
// 要点：映射逻辑放在 store 层，页面只负责触发选择。
const ENCOURAGEMENT_STYLE_TO_MBTI = {
  '冷静推进型': 'INTJ',
  '温柔陪伴型': 'INFP',
  '稳定照顾型': 'ESFJ',
  '热闹夸夸型': 'ESFP'
}

const ENCOURAGEMENT_STYLE_LIST = [
  '冷静推进型',
  '温柔陪伴型',
  '稳定照顾型',
  '热闹夸夸型'
]

const ANIMATION_INTENSITY_LIST = ['低', '中', '高']
const ENERGY_STATE_LIST = ['普通', '低电量', '深夜收尾']

const DEFAULT_SETTINGS = {
  animation_intensity: '中',
  show_completion_data: true,
  chill_mode: false,
  energy_state: '普通',
  message_greeting: false
}

function nowTs() {
  return Date.now()
}

function readStorage() {
  const raw = wx.getStorageSync(STORAGE_KEY)
  if (raw && typeof raw === 'object') return raw
  return null
}

function writeStorage(v) {
  wx.setStorageSync(STORAGE_KEY, v)
}

function normalizeSettings(raw) {
  const s = raw && typeof raw === 'object' ? raw : {}
  return {
    animation_intensity: ANIMATION_INTENSITY_LIST.includes(s.animation_intensity)
      ? s.animation_intensity
      : DEFAULT_SETTINGS.animation_intensity,
    show_completion_data: typeof s.show_completion_data === 'boolean'
      ? s.show_completion_data
      : DEFAULT_SETTINGS.show_completion_data,
    chill_mode: typeof s.chill_mode === 'boolean'
      ? s.chill_mode
      : DEFAULT_SETTINGS.chill_mode,
    energy_state: ENERGY_STATE_LIST.includes(s.energy_state)
      ? s.energy_state
      : DEFAULT_SETTINGS.energy_state,
    message_greeting: typeof s.message_greeting === 'boolean'
      ? s.message_greeting
      : DEFAULT_SETTINGS.message_greeting
  }
}

function ensureUser() {
  const existing = readStorage()
  if (existing && existing.user_id === 'local_user') {
    const settings = normalizeSettings(existing.settings)
    if (!existing.settings || JSON.stringify(existing.settings) !== JSON.stringify(settings)) {
      const next = { ...existing, settings, updated_at: existing.updated_at || nowTs() }
      writeStorage(next)
      return next
    }
    return existing
  }

  const fresh = {
    user_id: 'local_user',
    mbti_type: '',
    encouragement_style: '',
    role_id: '',
    role_name: '',
    color_group: 'sky',
    settings: { ...DEFAULT_SETTINGS },
    created_at: nowTs(),
    updated_at: nowTs()
  }
  writeStorage(fresh)
  return fresh
}

const userStore = {
  getUser() {
    return ensureUser()
  },

  getProfile() {
    const u = ensureUser()
    return {
      user_id: u.user_id,
      mbti_type: u.mbti_type,
      encouragement_style: u.encouragement_style || '',
      role_id: u.role_id,
      role_name: u.role_name,
      color_group: u.color_group,
      settings: normalizeSettings(u.settings)
    }
  },

  getSettings() {
    return normalizeSettings(ensureUser().settings)
  },

  getMbtiTypeFromEncouragementStyle(encouragement_style) {
    if (!encouragement_style) return ''
    return ENCOURAGEMENT_STYLE_TO_MBTI[encouragement_style] || ''
  },

  getEncouragementStyles() {
    return ENCOURAGEMENT_STYLE_LIST.slice()
  },

  getAnimationIntensities() {
    return ANIMATION_INTENSITY_LIST.slice()
  },

  getEnergyStates() {
    return ENERGY_STATE_LIST.slice()
  },

  setProfileFromMbti(mbti_type) {
    if (!mbti_type) return
    const role = getRoleByMbti(mbti_type)

    const u = ensureUser()
    const next = {
      ...u,
      mbti_type,
      // 通过 MBTI 入口选择时，鼓励风格清空为“未知/未选择”
      encouragement_style: '',
      role_id: role ? role.role_id : '',
      role_name: role ? role.role_name : '',
      color_group: role ? role.color_group : 'sky',
      settings: normalizeSettings(u.settings),
      updated_at: nowTs()
    }
    writeStorage(next)
  },

  setProfileFromEncouragementStyle(encouragement_style) {
    if (!encouragement_style) return
    const mbti_type = ENCOURAGEMENT_STYLE_TO_MBTI[encouragement_style]
    if (!mbti_type) return

    const role = getRoleByMbti(mbti_type)
    const u = ensureUser()
    const next = {
      ...u,
      encouragement_style,
      mbti_type,
      role_id: role ? role.role_id : '',
      role_name: role ? role.role_name : '',
      color_group: role ? role.color_group : 'sky',
      settings: normalizeSettings(u.settings),
      updated_at: nowTs()
    }
    writeStorage(next)
  },

  updateSettings(partial) {
    if (!partial || typeof partial !== 'object') return normalizeSettings(ensureUser().settings)
    const u = ensureUser()
    const merged = normalizeSettings({ ...normalizeSettings(u.settings), ...partial })
    writeStorage({
      ...u,
      settings: merged,
      updated_at: nowTs()
    })
    return merged
  },

  clear() {
    writeStorage({
      user_id: 'local_user',
      mbti_type: '',
      encouragement_style: '',
      role_id: '',
      role_name: '',
      color_group: 'sky',
      settings: { ...DEFAULT_SETTINGS },
      created_at: nowTs(),
      updated_at: nowTs()
    })
  }
}

module.exports = userStore
