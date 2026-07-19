const { getRoleByMbti } = require('../content/roles')

const STORAGE_KEY = 'local_user'
const CURRENT_STORAGE_VERSION = 1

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

const RETURN_GAP_MS = 72 * 60 * 60 * 1000

function nowTs() {
  return Date.now()
}

function isPlainObject(v) {
  return !!v && typeof v === 'object' && !Array.isArray(v)
}

function normalizeActivityTimestamp(v) {
  if (typeof v !== 'number' || !Number.isFinite(v) || v < 0) return 0
  return Math.floor(v)
}

function normalizeReturnCompletionPending(v) {
  return v === true
}

function resolveActivityNow(nowTsArg) {
  if (typeof nowTsArg === 'number' && Number.isFinite(nowTsArg) && nowTsArg >= 0) {
    return Math.floor(nowTsArg)
  }
  return Date.now()
}

/**
 * 版本识别：
 * - 字段缺失 → legacy version 0
 * - 合法整数 0..CURRENT → supported
 * - > CURRENT → future
 * - 字段存在但非法 → untrusted
 */
function getStorageVersion(raw) {
  if (!isPlainObject(raw)) {
    return { status: 'untrusted', version: null }
  }
  if (!Object.prototype.hasOwnProperty.call(raw, 'storage_version')) {
    return { status: 'legacy', version: 0 }
  }
  const v = raw.storage_version
  if (typeof v !== 'number' || !Number.isFinite(v) || !Number.isInteger(v) || v < 0) {
    return { status: 'untrusted', version: null }
  }
  if (v > CURRENT_STORAGE_VERSION) {
    return { status: 'future', version: v }
  }
  return { status: 'supported', version: v }
}

/**
 * 纯函数：version 0 → 1。不写 Storage，不改传入对象。
 * 未来/非法版本返回 null。
 */
function migrateUserState(raw) {
  if (!isPlainObject(raw)) return null
  const info = getStorageVersion(raw)
  if (info.status === 'untrusted' || info.status === 'future') return null
  return {
    ...raw,
    storage_version: CURRENT_STORAGE_VERSION
  }
}

/**
 * 区分「key 明确存在」「key 明确不存在」「无法确认」。
 * 仅当 getStorageInfoSync 成功且 keys 明确不含 local_user 时，
 * 才允许返回 exists: false（读取路径才可初始化写回）。
 * 其余无法确认的情况一律按 exists: true 保护，禁止误覆盖。
 */
function probeLocalUser() {
  try {
    const info = wx.getStorageInfoSync()
    if (info && Array.isArray(info.keys)) {
      if (info.keys.indexOf(STORAGE_KEY) !== -1) {
        let value
        try {
          value = wx.getStorageSync(STORAGE_KEY)
        } catch (e) {
          value = undefined
        }
        return { exists: true, value }
      }
      // 唯一允许「不存在」：合法 keys 明确不含 local_user
      return { exists: false, value: null }
    }
  } catch (e) {
    // getStorageInfoSync 抛错：无法确认，走保守保护
  }

  // info 失败或结构无法识别：无法确认是否存在，一律按存在保护
  let value
  try {
    value = wx.getStorageSync(STORAGE_KEY)
  } catch (e) {
    value = undefined
  }
  return { exists: true, value }
}

function writeStorage(v) {
  wx.setStorageSync(STORAGE_KEY, v)
}

function normalizeSettings(raw) {
  const s = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}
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
    storage_version: CURRENT_STORAGE_VERSION,
    user_id: 'local_user',
    selection_mode: '',
    mbti_type: '',
    encouragement_style: '',
    role_id: '',
    role_name: '',
    color_group: 'sky',
    settings: { ...DEFAULT_SETTINGS },
    last_active_at: 0,
    return_completion_pending: false,
    created_at: nowTs(),
    updated_at: nowTs()
  }
}

/**
 * 集中规范化用户身份：补齐 selection_mode、互斥清理、修正角色一致性。
 * 不信任页面各自推断。只产生内存结果，不负责写回 Storage。
 */
function normalizeIdentity(raw) {
  const base = isPlainObject(raw) ? raw : {}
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
    last_active_at: normalizeActivityTimestamp(base.last_active_at),
    return_completion_pending: normalizeReturnCompletionPending(
      base.return_completion_pending
    ),
    created_at: base.created_at || nowTs(),
    updated_at: base.updated_at || nowTs()
  }
}

function hasValidProfileSelection(u) {
  if (!u || typeof u !== 'object') return false
  if (u.selection_mode === SELECTION_MODE_MBTI) return Boolean(u.mbti_type)
  if (u.selection_mode === SELECTION_MODE_ENCOURAGEMENT) {
    return Boolean(u.encouragement_style)
  }
  return false
}

/**
 * 读取并返回可供页面使用的用户对象。
 * 仅在 local_user 确实不存在时初始化并持久化；
 * 其余读取 / 规范化 / 内存迁移均不隐式写回。
 */
function ensureUser() {
  const probed = probeLocalUser()

  if (!probed.exists) {
    const fresh = createFreshUser()
    writeStorage(fresh)
    return fresh
  }

  if (isPlainObject(probed.value)) {
    const info = getStorageVersion(probed.value)
    if (info.status === 'untrusted' || info.status === 'future') {
      // 只读安全视图，保留原版本字段，不写回
      return normalizeIdentity(probed.value)
    }
    const migrated = migrateUserState(probed.value)
    return normalizeIdentity(migrated || probed.value)
  }

  // key 存在但非普通对象（字符串 / 数字 / 数组等）：内存兜底，不覆盖原值
  return createFreshUser()
}

/**
 * 用户资料显式写底稿。仅在 key 存在性可确认且版本可写（0 或 1）时允许。
 * version 0 仅在内存底稿升为 1，不单独写迁移。
 */
function readRawUserForMutation() {
  let keys = null
  try {
    const info = wx.getStorageInfoSync()
    if (info && Array.isArray(info.keys)) {
      keys = info.keys
    }
  } catch (e) {
    return { writable: false }
  }

  if (!keys) {
    return { writable: false }
  }

  if (keys.indexOf(STORAGE_KEY) === -1) {
    return { writable: true, state: createFreshUser() }
  }

  let raw
  try {
    raw = wx.getStorageSync(STORAGE_KEY)
  } catch (e) {
    return { writable: false }
  }

  if (!isPlainObject(raw)) {
    return { writable: false }
  }

  const info = getStorageVersion(raw)
  if (info.status === 'untrusted' || info.status === 'future') {
    return { writable: false }
  }

  const migrated = migrateUserState(raw)
  if (!migrated) {
    return { writable: false }
  }

  return { writable: true, state: migrated }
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
      settings: normalizeSettings(u.settings),
      last_active_at: normalizeActivityTimestamp(u.last_active_at),
      return_completion_pending: normalizeReturnCompletionPending(
        u.return_completion_pending
      )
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
    const draft = readRawUserForMutation()
    if (!draft.writable) return

    const role = getRoleByMbti(mbti_type)
    const u = draft.state
    const next = {
      ...u,
      storage_version: CURRENT_STORAGE_VERSION,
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

    const draft = readRawUserForMutation()
    if (!draft.writable) return

    const u = draft.state
    const next = {
      ...u,
      storage_version: CURRENT_STORAGE_VERSION,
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
    if (!partial || typeof partial !== 'object') {
      return normalizeSettings(ensureUser().settings)
    }

    const draft = readRawUserForMutation()
    if (!draft.writable) {
      return normalizeSettings(ensureUser().settings)
    }

    const u = draft.state
    const merged = normalizeSettings({ ...normalizeSettings(u.settings), ...partial })
    writeStorage({
      ...u,
      storage_version: CURRENT_STORAGE_VERSION,
      settings: merged,
      last_active_at: normalizeActivityTimestamp(u.last_active_at),
      return_completion_pending: normalizeReturnCompletionPending(
        u.return_completion_pending
      ),
      updated_at: nowTs()
    })
    return merged
  },

  beginUserActivitySession(nowTsArg) {
    const resolvedNow = resolveActivityNow(nowTsArg)
    const draft = readRawUserForMutation()
    if (!draft.writable) {
      // fail closed：不可写时不触发欢迎/不暴露无法消费的 pending，也不虚报已写入
      const u = ensureUser()
      const previous = normalizeActivityTimestamp(u.last_active_at)
      return {
        is_returning: false,
        previous_last_active_at: previous,
        last_active_at: previous,
        return_completion_pending: false
      }
    }

    const u = draft.state
    const previous = normalizeActivityTimestamp(u.last_active_at)
    const hasValidPrevious = previous > 0 && previous <= resolvedNow
    const isReturning =
      hasValidPrevious && resolvedNow - previous >= RETURN_GAP_MS
    const returnPending =
      normalizeReturnCompletionPending(u.return_completion_pending) ||
      isReturning

    writeStorage({
      ...u,
      storage_version: CURRENT_STORAGE_VERSION,
      settings: normalizeSettings(u.settings),
      last_active_at: resolvedNow,
      return_completion_pending: returnPending,
      updated_at: nowTs()
    })

    return {
      is_returning: isReturning,
      previous_last_active_at: previous,
      last_active_at: resolvedNow,
      return_completion_pending: returnPending
    }
  },

  hasReturnCompletionPending() {
    const draft = readRawUserForMutation()
    if (!draft.writable) {
      return false
    }
    return normalizeReturnCompletionPending(
      draft.state.return_completion_pending
    )
  },

  consumeReturnCompletionPending() {
    const draft = readRawUserForMutation()
    if (!draft.writable) return false

    const u = draft.state
    if (normalizeReturnCompletionPending(u.return_completion_pending) !== true) {
      return false
    }

    writeStorage({
      ...u,
      storage_version: CURRENT_STORAGE_VERSION,
      settings: normalizeSettings(u.settings),
      last_active_at: normalizeActivityTimestamp(u.last_active_at),
      return_completion_pending: false,
      updated_at: nowTs()
    })
    return true
  },

  // 用户明确清空：保持既有语义，写入标准新用户（含 storage_version: 1）
  clear() {
    writeStorage(createFreshUser())
  }
}

module.exports = userStore
module.exports.RETURN_GAP_MS = RETURN_GAP_MS
