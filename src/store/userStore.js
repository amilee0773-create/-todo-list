const { getRoleByMbti } = require('../content/roles')

const STORAGE_KEY = 'local_user'

const SELECTION_MODE_MBTI = 'mbti'
const SELECTION_MODE_ENCOURAGEMENT = 'encouragement_style'

const ENCOURAGEMENT_STYLE_LIST = [
  '冷静推进型',
  '温柔陪伴型',
  '稳定照顾型',
  '热闹夸夸型'
]

const ENCOURAGEMENT_STYLE_COLOR_GROUP = {
  '冷静推进型': 'ice',
  '温柔陪伴型': 'mist',
  '稳定照顾型': 'azure',
  '热闹夸夸型': 'sky'
}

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

function normalizeSelectionMode(raw) {
  if (raw === SELECTION_MODE_MBTI || raw === SELECTION_MODE_ENCOURAGEMENT) return raw
  return ''
}

function createFreshUser() {
  return {
    user_id: 'local_user',
    selection_mode: '',
    mbti_type: '',
    encouragement_style: '',
    role_id: '',
    role_name: '',
    color_group: 'sky',
    settings: { ...DEFAULT_SETTINGS },
    created_at: nowTs(),
    updated_at: nowTs()
  }
}

/**
 * 集中规范化用户身份：补齐 selection_mode、互斥清理、修正角色一致性。
 * 不信任页面各自推断。
 */
function normalizeIdentity(raw) {
  const base = raw && typeof raw === 'object' ? raw : {}
  const settings = normalizeSettings(base.settings)

  let mbti_type = typeof base.mbti_type === 'string' ? base.mbti_type : ''
  let encouragement_style = typeof base.encouragement_style === 'string'
    ? base.encouragement_style
    : ''
  let role_id = typeof base.role_id === 'string' ? base.role_id : ''
  let role_name = typeof base.role_name === 'string' ? base.role_name : ''
  let color_group = typeof base.color_group === 'string' && base.color_group
    ? base.color_group
    : 'sky'
  let selection_mode = normalizeSelectionMode(base.selection_mode)

  const hasMbti = Boolean(mbti_type)
  const hasStyle = Boolean(encouragement_style)

  if (selection_mode === SELECTION_MODE_MBTI && !hasMbti) {
    selection_mode = hasStyle ? SELECTION_MODE_ENCOURAGEMENT : ''
  } else if (selection_mode === SELECTION_MODE_ENCOURAGEMENT && !hasStyle) {
    selection_mode = hasMbti ? SELECTION_MODE_MBTI : ''
  } else if (!selection_mode) {
    if (hasMbti && hasStyle) {
      selection_mode = SELECTION_MODE_MBTI
    } else if (hasMbti) {
      selection_mode = SELECTION_MODE_MBTI
    } else if (hasStyle) {
      selection_mode = SELECTION_MODE_ENCOURAGEMENT
    } else {
      selection_mode = ''
    }
  }

  if (selection_mode === SELECTION_MODE_MBTI) {
    encouragement_style = ''
    const role = getRoleByMbti(mbti_type)
    if (role) {
      role_id = role.role_id
      role_name = role.role_name
      color_group = role.color_group
    } else {
      role_id = ''
      role_name = ''
    }
  } else if (selection_mode === SELECTION_MODE_ENCOURAGEMENT) {
    mbti_type = ''
    role_id = ''
    role_name = ''
    color_group = ENCOURAGEMENT_STYLE_COLOR_GROUP[encouragement_style] || 'sky'
  } else {
    mbti_type = ''
    encouragement_style = ''
    role_id = ''
    role_name = ''
    color_group = 'sky'
  }

  return {
    ...base,
    user_id: 'local_user',
    selection_mode,
    mbti_type,
    encouragement_style,
    role_id,
    role_name,
    color_group,
    settings,
    created_at: base.created_at || nowTs(),
    updated_at: base.updated_at || nowTs()
  }
}

function identityFingerprint(u) {
  return JSON.stringify({
    selection_mode: u.selection_mode || '',
    mbti_type: u.mbti_type || '',
    encouragement_style: u.encouragement_style || '',
    role_id: u.role_id || '',
    role_name: u.role_name || '',
    color_group: u.color_group || '',
    settings: u.settings || null
  })
}

function hasValidProfileSelection(u) {
  if (!u || typeof u !== 'object') return false
  if (u.selection_mode === SELECTION_MODE_MBTI) return Boolean(u.mbti_type)
  if (u.selection_mode === SELECTION_MODE_ENCOURAGEMENT) {
    return Boolean(u.encouragement_style)
  }
  return false
}

function ensureUser() {
  const existing = readStorage()
  if (existing && existing.user_id === 'local_user') {
    const normalized = normalizeIdentity(existing)
    if (identityFingerprint(existing) !== identityFingerprint(normalized)) {
      const next = { ...normalized, updated_at: nowTs() }
      writeStorage(next)
      return next
    }
    return normalized
  }

  const fresh = createFreshUser()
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
      selection_mode: u.selection_mode || '',
      mbti_type: u.mbti_type || '',
      encouragement_style: u.encouragement_style || '',
      role_id: u.role_id || '',
      role_name: u.role_name || '',
      color_group: u.color_group || 'sky',
      settings: normalizeSettings(u.settings)
    }
  },

  getSelectionMode() {
    return ensureUser().selection_mode || ''
  },

  hasValidProfileSelection(profile) {
    const u = profile && typeof profile === 'object' ? profile : ensureUser()
    return hasValidProfileSelection(u)
  },

  getSettings() {
    return normalizeSettings(ensureUser().settings)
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
      selection_mode: SELECTION_MODE_MBTI,
      mbti_type,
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
    if (!ENCOURAGEMENT_STYLE_LIST.includes(encouragement_style)) return

    const u = ensureUser()
    const next = {
      ...u,
      selection_mode: SELECTION_MODE_ENCOURAGEMENT,
      encouragement_style,
      mbti_type: '',
      role_id: '',
      role_name: '',
      color_group: ENCOURAGEMENT_STYLE_COLOR_GROUP[encouragement_style] || 'sky',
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
    writeStorage(createFreshUser())
  }
}

module.exports = userStore
