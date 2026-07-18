const STORAGE_KEY = 'local_tasks_local_user'
const CURRENT_STORAGE_VERSION = 1

function pad2(n) {
  return n < 10 ? `0${n}` : `${n}`
}

function formatDateYMD(d) {
  const y = d.getFullYear()
  const m = pad2(d.getMonth() + 1)
  const day = pad2(d.getDate())
  return `${y}-${m}-${day}`
}

function todayYMD() {
  return formatDateYMD(new Date())
}

function tomorrowYMD() {
  const d = new Date()
  d.setDate(d.getDate() + 1)
  return formatDateYMD(d)
}

function nowTs() {
  return Date.now()
}

function isPlainObject(v) {
  return !!v && typeof v === 'object' && !Array.isArray(v)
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
 * 纯函数：version 0 → 1。不写 Storage，不改传入对象，不改 tasks 内容/顺序。
 * 未来/非法版本返回 null。
 */
function migrateTaskState(raw) {
  if (!isPlainObject(raw)) return null
  const info = getStorageVersion(raw)
  if (info.status === 'untrusted' || info.status === 'future') return null
  return {
    ...raw,
    storage_version: CURRENT_STORAGE_VERSION
  }
}

function createFreshState() {
  return {
    storage_version: CURRENT_STORAGE_VERSION,
    tasks: [],
    updated_at: nowTs()
  }
}

/**
 * 区分「key 明确存在」「key 明确不存在」「无法确认」。
 * 仅当 getStorageInfoSync 成功且 keys 明确不含任务 key 时，
 * 才允许返回 exists: false（读取路径才可初始化写回）。
 */
function probeTasksStorage() {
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
      return { exists: false, value: null }
    }
  } catch (e) {
    // getStorageInfoSync 抛错：无法确认，走保守保护
  }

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

function isValidCompletedAt(ts) {
  return typeof ts === 'number' && !Number.isNaN(ts) && ts > 0
}

/**
 * 单条任务保守规范化。无可识别 task_id 的项返回 null（仅内存忽略，不写回）。
 * completed 的合法 completed_at 原样保留；非法 completed_at 用 0，不虚构 Date.now()。
 */
function normalizeTask(raw) {
  if (!isPlainObject(raw)) return null

  const task_id = typeof raw.task_id === 'string' ? raw.task_id.trim() : ''
  if (!task_id) return null

  const title = typeof raw.title === 'string' ? raw.title : ''
  const category =
    typeof raw.category === 'string' && raw.category.trim()
      ? raw.category.trim()
      : '其他'
  const difficulty =
    typeof raw.difficulty === 'string' && raw.difficulty
      ? raw.difficulty
      : '一般'
  const due_date =
    typeof raw.due_date === 'string' && raw.due_date
      ? raw.due_date
      : todayYMD()

  const status = raw.status === 'completed' ? 'completed' : 'pending'

  const created_at =
    typeof raw.created_at === 'number' && !Number.isNaN(raw.created_at) && raw.created_at >= 0
      ? raw.created_at
      : 0

  let completed_at = 0
  if (status === 'completed') {
    completed_at = isValidCompletedAt(raw.completed_at) ? raw.completed_at : 0
  }

  return {
    ...raw,
    task_id,
    title,
    category,
    difficulty,
    due_date,
    status,
    created_at,
    completed_at
  }
}

/**
 * 状态对象内存规范化：逐条保留可识别任务，不整表判废，不写回 Storage。
 */
function normalizeState(raw) {
  if (!isPlainObject(raw)) {
    return createFreshState()
  }

  const sourceTasks = Array.isArray(raw.tasks) ? raw.tasks : []
  const tasks = []
  for (let i = 0; i < sourceTasks.length; i += 1) {
    const normalized = normalizeTask(sourceTasks[i])
    if (normalized) tasks.push(normalized)
  }

  const updated_at =
    typeof raw.updated_at === 'number' && !Number.isNaN(raw.updated_at)
      ? raw.updated_at
      : 0

  return {
    ...raw,
    tasks,
    updated_at
  }
}

/**
 * 读取并返回可供页面使用的任务状态。
 * 仅在任务 key 明确不存在时初始化并持久化空状态；
 * 其余读取 / 规范化 / 内存迁移均不隐式写回。
 */
function ensureState() {
  const probed = probeTasksStorage()

  if (!probed.exists) {
    const fresh = createFreshState()
    writeStorage(fresh)
    return fresh
  }

  if (isPlainObject(probed.value)) {
    const info = getStorageVersion(probed.value)
    if (info.status === 'untrusted' || info.status === 'future') {
      return normalizeState(probed.value)
    }
    const migrated = migrateTaskState(probed.value)
    return normalizeState(migrated || probed.value)
  }

  return createFreshState()
}

/**
 * 显式写操作底稿：返回原始 tasks（含异常项），不经 normalizeState 过滤。
 * 仅在 Storage key 存在性可明确确认且版本可写（0 或 1）时允许写入。
 */
function readRawStateForMutation() {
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
    const state = createFreshState()
    return { writable: true, state, tasks: state.tasks.slice() }
  }

  let raw
  try {
    raw = wx.getStorageSync(STORAGE_KEY)
  } catch (e) {
    return { writable: false }
  }

  if (!isPlainObject(raw) || !Array.isArray(raw.tasks)) {
    return { writable: false }
  }

  const info = getStorageVersion(raw)
  if (info.status === 'untrusted' || info.status === 'future') {
    return { writable: false }
  }

  return {
    writable: true,
    state: {
      ...raw,
      storage_version: CURRENT_STORAGE_VERSION
    },
    tasks: raw.tasks.slice()
  }
}

function genId() {
  return `t_${Date.now()}_${Math.floor(Math.random() * 10000)}`
}

function isSameDay(ts, ymd) {
  if (!ts) return false
  return formatDateYMD(new Date(ts)) === ymd
}

function shiftLocalYMD(ymd, deltaDays) {
  const parts = String(ymd || '').split('-')
  if (parts.length !== 3) return ''
  const y = Number(parts[0])
  const m = Number(parts[1])
  const d = Number(parts[2])
  if (!y || !m || !d) return ''
  const date = new Date(y, m - 1, d)
  date.setDate(date.getDate() + deltaDays)
  return formatDateYMD(date)
}

function collectLitDaySet(tasks) {
  const days = new Set()
  const today = todayYMD()
  ;(tasks || []).forEach((t) => {
    if (!t || t.status !== 'completed') return
    const ts = t.completed_at
    if (!ts || typeof ts !== 'number' || ts <= 0) return
    const date = new Date(ts)
    if (Number.isNaN(date.getTime())) return
    const ymd = formatDateYMD(date)
    if (!ymd || ymd > today) return
    days.add(ymd)
  })
  return days
}

function getCurrentLitStreakDaysFromTasks(tasks) {
  const litDays = collectLitDaySet(tasks)
  if (litDays.size === 0) return 0

  const today = todayYMD()
  const yesterday = shiftLocalYMD(today, -1)
  let cursor = ''
  if (litDays.has(today)) cursor = today
  else if (yesterday && litDays.has(yesterday)) cursor = yesterday
  else return 0

  let streak = 0
  while (cursor && litDays.has(cursor)) {
    streak += 1
    cursor = shiftLocalYMD(cursor, -1)
  }
  return streak
}

const taskStore = {
  formatDateYMD,
  todayYMD,
  tomorrowYMD,

  listPendingByDueDate(due_date_ymd) {
    const s = ensureState()
    return s.tasks
      .filter(t => t.status === 'pending' && t.due_date === due_date_ymd)
      .sort((a, b) => (a.created_at || 0) - (b.created_at || 0))
  },

  listOverduePending(ymd) {
    const day = ymd || todayYMD()
    const s = ensureState()
    return s.tasks
      .filter(t => t.status === 'pending' && t.due_date && t.due_date < day)
      .sort((a, b) => String(a.due_date).localeCompare(String(b.due_date)) || (a.created_at || 0) - (b.created_at || 0))
  },

  listHomePending(ymd) {
    const day = ymd || todayYMD()
    const todayList = this.listPendingByDueDate(day)
    const overdueList = this.listOverduePending(day)
    const seen = {}
    const merged = []
    overdueList.concat(todayList).forEach(t => {
      if (!t || !t.task_id || seen[t.task_id]) return
      seen[t.task_id] = true
      merged.push({
        ...t,
        is_overdue: !!(t.due_date && t.due_date < day)
      })
    })
    return merged
  },

  getAll() {
    return ensureState().tasks.slice()
  },

  addTask({ title, category, difficulty, due_date }) {
    const safeTitle = (title || '').trim()
    if (!safeTitle) return null

    const draft = readRawStateForMutation()
    if (!draft.writable) return null

    const task = {
      task_id: genId(),
      title: safeTitle,
      category: (category || '其他').trim() || '其他',
      difficulty: difficulty || '一般',
      due_date: due_date || todayYMD(),
      status: 'pending',
      created_at: nowTs(),
      completed_at: 0
    }
    const next = {
      ...draft.state,
      storage_version: CURRENT_STORAGE_VERSION,
      tasks: [task, ...draft.tasks],
      updated_at: nowTs()
    }
    writeStorage(next)
    return task
  },

  completeTask(task_id) {
    if (!task_id) return null

    const draft = readRawStateForMutation()
    if (!draft.writable) return null

    const target = draft.tasks.find(
      t => t && typeof t === 'object' && !Array.isArray(t) && t.task_id === task_id
    )
    if (!target) return null
    if (target.status !== 'pending') return null

    const ts = nowTs()
    let completed = null
    const nextTasks = draft.tasks.map((t) => {
      if (t !== target) return t
      completed = { ...t, status: 'completed', completed_at: ts }
      return completed
    })

    writeStorage({
      ...draft.state,
      storage_version: CURRENT_STORAGE_VERSION,
      tasks: nextTasks,
      updated_at: ts
    })
    return completed
  },

  deleteTask(task_id) {
    if (!task_id) return false

    const draft = readRawStateForMutation()
    if (!draft.writable) return false

    const target = draft.tasks.find(
      t => t && typeof t === 'object' && !Array.isArray(t) && t.task_id === task_id
    )
    if (!target) return false
    if (target.status === 'completed') return false

    const nextTasks = draft.tasks.filter((t) => {
      if (!t || typeof t !== 'object' || Array.isArray(t)) return true
      return t.task_id !== task_id
    })
    if (nextTasks.length === draft.tasks.length) return false

    writeStorage({
      ...draft.state,
      storage_version: CURRENT_STORAGE_VERSION,
      tasks: nextTasks,
      updated_at: nowTs()
    })
    return true
  },

  migrateTaskDueDate(task_id, ymd) {
    if (!task_id || !ymd) return null

    const draft = readRawStateForMutation()
    if (!draft.writable) return null

    let updated = null
    const nextTasks = draft.tasks.map((t) => {
      if (!t || typeof t !== 'object' || Array.isArray(t) || t.task_id !== task_id) {
        return t
      }
      updated = { ...t, due_date: ymd }
      return updated
    })
    if (!updated) return null

    writeStorage({
      ...draft.state,
      storage_version: CURRENT_STORAGE_VERSION,
      tasks: nextTasks,
      updated_at: nowTs()
    })
    return updated
  },

  countCompletedOnDay(ymd) {
    const s = ensureState()
    return s.tasks.filter(t => t.status === 'completed' && isSameDay(t.completed_at, ymd)).length
  },

  countCompletedTotal() {
    const s = ensureState()
    return s.tasks.filter(t => t.status === 'completed').length
  },

  listCompletedOnDay(ymd) {
    const s = ensureState()
    return s.tasks
      .filter(t => t.status === 'completed' && isSameDay(t.completed_at, ymd))
      .sort((a, b) => (b.completed_at || 0) - (a.completed_at || 0))
  },

  listCompletedTotal() {
    const s = ensureState()
    return s.tasks
      .filter(t => t.status === 'completed')
      .sort((a, b) => (b.completed_at || 0) - (a.completed_at || 0))
  },

  getCurrentLitStreakDays() {
    return getCurrentLitStreakDaysFromTasks(ensureState().tasks)
  },

  isFirstCompletionTodayBefore(tsNow) {
    const ymd = formatDateYMD(new Date(tsNow))
    const s = ensureState()
    const completedToday = s.tasks
      .filter(t => t.status === 'completed' && isSameDay(t.completed_at, ymd))
      .sort((a, b) => (a.completed_at || 0) - (b.completed_at || 0))

    if (completedToday.length === 0) return true
    const earliest = completedToday[0].completed_at || 0
    return earliest >= tsNow
  }
}

module.exports = taskStore
