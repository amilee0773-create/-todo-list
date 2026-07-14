const STORAGE_KEY = 'local_tasks_local_user'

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

function readStorage() {
  const raw = wx.getStorageSync(STORAGE_KEY)
  if (raw && typeof raw === 'object') return raw
  return null
}

function writeStorage(v) {
  wx.setStorageSync(STORAGE_KEY, v)
}

function ensureState() {
  const existing = readStorage()
  if (existing && Array.isArray(existing.tasks)) return existing
  const fresh = { tasks: [], updated_at: nowTs() }
  writeStorage(fresh)
  return fresh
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

    const s = ensureState()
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
      ...s,
      tasks: [task, ...s.tasks],
      updated_at: nowTs()
    }
    writeStorage(next)
    return task
  },

  completeTask(task_id) {
    if (!task_id) return null
    const s = ensureState()
    const ts = nowTs()
    let completed = null
    const nextTasks = s.tasks.map(t => {
      if (t.task_id !== task_id) return t
      completed = { ...t, status: 'completed', completed_at: ts }
      return completed
    })
    writeStorage({ ...s, tasks: nextTasks, updated_at: ts })
    return completed
  },

  deleteTask(task_id) {
    if (!task_id) return false
    const s = ensureState()
    const target = s.tasks.find(t => t.task_id === task_id)
    if (!target) return false
    if (target.status === 'completed') return false

    const nextTasks = s.tasks.filter(t => t.task_id !== task_id)
    if (nextTasks.length === s.tasks.length) return false
    writeStorage({ ...s, tasks: nextTasks, updated_at: nowTs() })
    return true
  },

  migrateTaskDueDate(task_id, ymd) {
    if (!task_id || !ymd) return null
    const s = ensureState()
    let updated = null
    const nextTasks = s.tasks.map(t => {
      if (t.task_id !== task_id) return t
      updated = { ...t, due_date: ymd }
      return updated
    })
    if (!updated) return null
    writeStorage({ ...s, tasks: nextTasks, updated_at: nowTs() })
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
