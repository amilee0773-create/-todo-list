const userStore = require('../../src/store/userStore')
const taskStore = require('../../src/store/taskStore')
const { getRoleByMbti } = require('../../src/content/roles')
const generateFinishFeedback = require('../../src/feedback/generateFinishFeedback')
const {
  getHomeCompanionCatalog
} = require('../../src/content/finish-feedback/encouragement-styles/index')
const chillModeDefinition = require('../../src/content/finish-feedback/chill-mode/index')
const returningUserDefinition = require('../../src/content/finish-feedback/returning-user/index')

const CELEBRATION_EXIT_MS = 260

function resolveHomeCompanionLine({
  returningUser,
  chillMode,
  encouragementStyle,
  fallbackLine
}) {
  if (returningUser) {
    return returningUserDefinition.home_companion
  }

  if (chillMode) {
    return chillModeDefinition.home_companion
  }

  const catalog = getHomeCompanionCatalog(encouragementStyle)
  const firstLine = Array.isArray(catalog) ? catalog[0] : ''
  return typeof firstLine === 'string' && firstLine.trim()
    ? firstLine.trim()
    : fallbackLine
}

function buildAISplitSteps(title) {
  const safe = (title || '').trim() || '这件事'
  return [
    `先写下「${safe}」的第一步`,
    `找到「${safe}」的最小可执行动作`,
    `完成一个「${safe}」的 10 分钟版本`
  ]
}

function pad2(n) {
  const num = Number(n) || 0
  return num < 10 ? `0${num}` : `${num}`
}

function daysInMonth(year, month) {
  return new Date(year, month, 0).getDate()
}

function buildPickerYears() {
  const cy = new Date().getFullYear()
  const years = []
  for (let y = cy - 5; y <= cy + 10; y += 1) years.push(String(y))
  return years
}

function buildPickerMonths() {
  const months = []
  for (let m = 1; m <= 12; m += 1) months.push(pad2(m))
  return months
}

function buildPickerDays(year, month) {
  const total = daysInMonth(Number(year), Number(month))
  const days = []
  for (let d = 1; d <= total; d += 1) days.push(pad2(d))
  return days
}

function parseDueDateParts(ymd) {
  const fallback = taskStore.todayYMD()
  const raw = (ymd || fallback).split('-')
  const year = String(Number(raw[0]) || Number(fallback.slice(0, 4)))
  const month = pad2(Number(raw[1]) || Number(fallback.slice(5, 7)))
  const day = pad2(Number(raw[2]) || Number(fallback.slice(8, 10)))
  return { year, month, day }
}

function dateValueFromYmd(ymd, years, months, days) {
  const parts = parseDueDateParts(ymd)
  let yIdx = years.indexOf(parts.year)
  if (yIdx < 0) yIdx = 0
  let mIdx = months.indexOf(parts.month)
  if (mIdx < 0) mIdx = 0
  let dIdx = days.indexOf(parts.day)
  if (dIdx < 0) dIdx = Math.min(Number(parts.day) - 1, days.length - 1)
  if (dIdx < 0) dIdx = 0
  return [yIdx, mIdx, dIdx]
}

function ymdFromDateValue(value, years, months, days) {
  const yIdx = Math.min(Math.max(Number(value[0]) || 0, 0), years.length - 1)
  const mIdx = Math.min(Math.max(Number(value[1]) || 0, 0), months.length - 1)
  const dIdx = Math.min(Math.max(Number(value[2]) || 0, 0), days.length - 1)
  return `${years[yIdx]}-${months[mIdx]}-${days[dIdx]}`
}

Page({
  data: {
    today_ymd: '',
    lit_count: 0,
    show_completion_data: true,
    role_name: '',
    role_line: '',
    theme_color_group: 'sky',
    pending_tasks: [],
    openSwipeTaskId: '',
    swipeActiveTaskId: '',
    swipeOffsetPx: 0,
    swipeOpenPx: 0,
    showDeleteConfirm: false,
    pendingDeleteTaskId: '',
    showAddPanel: false,
    showCelebration: false,
    celebrationClosing: false,
    celebration: null,
    showAISplit: false,
    aiSplitSteps: [],
    aiSplitHint: '最低行动版本：先推进五分钟，也算被点亮。',
    addForm: {
      title: '',
      categoryIndex: 0,
      difficultyIndex: 1,
      due_date: ''
    },
    addCategories: ['生活', '工作', '学习', '健康', '关系', '其他'],
    addDifficulties: ['很简单', '一般', '有点难', '很难'],
    showAddPicker: false,
    addPickerType: '',
    addPickerValue: [0],
    addPickerHighlight: [0],
    addPickerYears: [],
    addPickerMonths: [],
    addPickerDays: []
  },

  onLoad() {
    this._initSwipeMetrics()
    this._completionFlowLocked = false
    this._activeCompletionTaskId = ''
    this._celebrationCloseTimer = null
    this._checkReturnOnNextRefresh = false
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 1 })
    }
    this._checkReturnOnNextRefresh = true
    this.refreshAll()
  },

  onUnload() {
    if (this._celebrationCloseTimer) {
      clearTimeout(this._celebrationCloseTimer)
      this._celebrationCloseTimer = null
    }
    this._releaseCompletionFlowLock()
  },

  refreshAll() {
    const profile = userStore.getProfile()
    if (!userStore.hasValidProfileSelection(profile)) {
      wx.redirectTo({ url: '/pages/select/select' })
      return
    }

    let isReturning = false
    if (this._checkReturnOnNextRefresh) {
      this._checkReturnOnNextRefresh = false
      const activity = userStore.beginUserActivitySession(Date.now())
      isReturning = activity.is_returning === true
    }

    const role = profile.mbti_type ? (getRoleByMbti(profile.mbti_type) || null) : null
    const today_ymd = taskStore.todayYMD()
    const settings = profile.settings || userStore.getSettings()
    const pending_tasks = taskStore.listHomePending(today_ymd)
    const lit_count = taskStore.countCompletedOnDay(today_ymd)
    const chillMode = settings.chill_mode === true

    const role_line = resolveHomeCompanionLine({
      returningUser: isReturning,
      chillMode,
      encouragementStyle: profile.encouragement_style || '',
      fallbackLine: role ? role.tone_home : '把今天拆成一件件小事就好。'
    })

    this.setData({
      today_ymd,
      pending_tasks,
      lit_count,
      show_completion_data: settings.show_completion_data !== false && !chillMode,
      role_name: role ? role.role_name : (profile.role_name || ''),
      role_line,
      theme_color_group: role ? role.color_group : (profile.color_group || 'sky'),
      openSwipeTaskId: '',
      swipeActiveTaskId: '',
      swipeOffsetPx: 0
    })
  },

  _initSwipeMetrics() {
    const sys = wx.getSystemInfoSync()
    const rpxPx = sys.windowWidth / 750
    this._deleteWidthPx = Math.round(128 * rpxPx)
    this._swipeLockThresholdPx = 12
    this._swipeDirectionRatio = 1.25
    this.setData({ swipeOpenPx: -this._deleteWidthPx })
  },

  _closeSwipe() {
    this._swipe = null
    this.setData({
      openSwipeTaskId: '',
      swipeActiveTaskId: '',
      swipeOffsetPx: 0
    })
  },

  onCloseSwipe() {
    if (this.data.openSwipeTaskId || this.data.swipeActiveTaskId) {
      this._closeSwipe()
    }
  },

  onTaskSwipeStart(e) {
    const task_id = e.currentTarget.dataset.tid
    if (!task_id) return

    if (this.data.openSwipeTaskId && this.data.openSwipeTaskId !== task_id) {
      this.setData({ openSwipeTaskId: '', swipeOffsetPx: 0 })
    }

    const touch = e.touches[0]
    const startOffset = this.data.openSwipeTaskId === task_id ? this.data.swipeOpenPx : 0

    this._swipe = {
      task_id,
      startX: touch.clientX,
      startY: touch.clientY,
      startOffset,
      locked: null
    }

    this.setData({
      swipeActiveTaskId: task_id,
      swipeOffsetPx: startOffset
    })
  },

  onTaskSwipeMove(e) {
    if (!this._swipe) return

    const touch = e.touches[0]
    const dx = touch.clientX - this._swipe.startX
    const dy = touch.clientY - this._swipe.startY
    const absDx = Math.abs(dx)
    const absDy = Math.abs(dy)

    if (this._swipe.locked === null) {
      if (absDx < this._swipeLockThresholdPx && absDy < this._swipeLockThresholdPx) return

      if (absDy > absDx * this._swipeDirectionRatio) {
        const resetOffset = this.data.openSwipeTaskId === this._swipe.task_id
          ? this.data.swipeOpenPx
          : 0
        this._swipe.locked = 'vertical'
        this.setData({ swipeActiveTaskId: '', swipeOffsetPx: resetOffset })
        this._swipe = null
        return
      }

      if (absDx > absDy * this._swipeDirectionRatio) {
        this._swipe.locked = 'horizontal'
      } else {
        return
      }
    }

    if (this._swipe.locked !== 'horizontal') return

    let offset = this._swipe.startOffset + dx
    if (offset > 0) offset = 0
    if (offset < this.data.swipeOpenPx) offset = this.data.swipeOpenPx

    this.setData({ swipeOffsetPx: offset })
  },

  onTaskSwipeEnd() {
    if (!this._swipe) {
      this.setData({ swipeActiveTaskId: '' })
      return
    }

    const { task_id, locked } = this._swipe
    this._swipe = null

    if (locked !== 'horizontal') {
      const resetOffset = this.data.openSwipeTaskId === task_id
        ? this.data.swipeOpenPx
        : 0
      this.setData({ swipeActiveTaskId: '', swipeOffsetPx: resetOffset })
      return
    }

    const offset = this.data.swipeOffsetPx
    const snapOpen = offset < this.data.swipeOpenPx / 2

    if (snapOpen) {
      this.setData({
        openSwipeTaskId: task_id,
        swipeActiveTaskId: '',
        swipeOffsetPx: this.data.swipeOpenPx
      })
      return
    }

    this.setData({
      openSwipeTaskId: '',
      swipeActiveTaskId: '',
      swipeOffsetPx: 0
    })
  },

  onOpenAdd() {
    this.setData({
      showAddPanel: true,
      showAISplit: false,
      aiSplitSteps: [],
      showAddPicker: false,
      addPickerType: '',
      addForm: {
        ...this.data.addForm,
        due_date: this.data.addForm.due_date || taskStore.todayYMD()
      }
    })
  },

  onCloseAdd() {
    this.setData({
      showAddPanel: false,
      showAISplit: false,
      aiSplitSteps: [],
      showAddPicker: false,
      addPickerType: ''
    })
  },

  onAddTitleInput(e) {
    const v = (e.detail && e.detail.value) || ''
    this.setData({ addForm: { ...this.data.addForm, title: v } })
  },

  onOpenAddPicker(e) {
    const type = (e.currentTarget && e.currentTarget.dataset && e.currentTarget.dataset.type) || ''
    if (type !== 'category' && type !== 'difficulty' && type !== 'date') return

    if (type === 'category') {
      const value = [Number(this.data.addForm.categoryIndex) || 0]
      this._addPickerTempValue = value
      this._addPickerLastSynced = value
      this.setData({
        showAddPicker: true,
        addPickerType: 'category',
        addPickerValue: value,
        addPickerHighlight: value
      })
      return
    }

    if (type === 'difficulty') {
      const value = [Number(this.data.addForm.difficultyIndex) || 0]
      this._addPickerTempValue = value
      this._addPickerLastSynced = value
      this.setData({
        showAddPicker: true,
        addPickerType: 'difficulty',
        addPickerValue: value,
        addPickerHighlight: value
      })
      return
    }

    const years = buildPickerYears()
    const months = buildPickerMonths()
    const parts = parseDueDateParts(this.data.addForm.due_date || taskStore.todayYMD())
    const days = buildPickerDays(parts.year, parts.month)
    const value = dateValueFromYmd(this.data.addForm.due_date || taskStore.todayYMD(), years, months, days)
    this._addPickerTempValue = value
    this._addPickerLastSynced = value
    this.setData({
      showAddPicker: true,
      addPickerType: 'date',
      addPickerYears: years,
      addPickerMonths: months,
      addPickerDays: days,
      addPickerValue: value,
      addPickerHighlight: value
    })
  },

  onAddPickerViewChange(e) {
    const raw = (e.detail && e.detail.value) || [0]
    const value = raw.map((v) => Number(v) || 0)
    this._addPickerTempValue = value

    // 日期：仅当年/月变化时重建天数列；其它滚动不 setData，避免受控回弹
    if (this.data.addPickerType !== 'date') return

    const years = this.data.addPickerYears
    const months = this.data.addPickerMonths
    const prev = this._addPickerLastSynced || this.data.addPickerHighlight || []
    let yIdx = Math.min(Math.max(value[0], 0), years.length - 1)
    let mIdx = Math.min(Math.max(value[1], 0), months.length - 1)
    if (Number(prev[0]) === yIdx && Number(prev[1]) === mIdx) return

    const days = buildPickerDays(years[yIdx], months[mIdx])
    let dIdx = Math.min(Math.max(value[2], 0), days.length - 1)
    const next = [yIdx, mIdx, dIdx]
    this._addPickerTempValue = next
    this._addPickerLastSynced = next
    this.setData({
      addPickerDays: days,
      addPickerValue: next,
      addPickerHighlight: next
    })
  },

  onAddPickerPickEnd() {
    if (!this.data.showAddPicker) return
    const value = this._addPickerTempValue
    if (!value || !value.length) return

    const prev = this.data.addPickerHighlight || []
    const same =
      prev.length === value.length &&
      prev.every((v, i) => Number(v) === Number(value[i]))
    if (same) return

    this._addPickerLastSynced = value
    // 滚动结束后再同步高亮与受控 value，避免滚动过程中回写打断手势
    this.setData({
      addPickerValue: value,
      addPickerHighlight: value
    })
  },

  onCancelAddPicker() {
    this._addPickerTempValue = null
    this._addPickerLastSynced = null
    this.setData({
      showAddPicker: false,
      addPickerType: ''
    })
  },

  onConfirmAddPicker() {
    const type = this.data.addPickerType
    const value = this._addPickerTempValue || this.data.addPickerHighlight || this.data.addPickerValue || [0]

    if (type === 'category') {
      const idx = Number(value[0]) || 0
      this._addPickerTempValue = null
      this._addPickerLastSynced = null
      this.setData({
        addForm: { ...this.data.addForm, categoryIndex: idx },
        showAddPicker: false,
        addPickerType: ''
      })
      return
    }

    if (type === 'difficulty') {
      const idx = Number(value[0]) || 0
      this._addPickerTempValue = null
      this._addPickerLastSynced = null
      this.setData({
        addForm: { ...this.data.addForm, difficultyIndex: idx },
        showAddPicker: false,
        addPickerType: ''
      })
      return
    }

    if (type === 'date') {
      const ymd = ymdFromDateValue(
        value,
        this.data.addPickerYears,
        this.data.addPickerMonths,
        this.data.addPickerDays
      )
      this._addPickerTempValue = null
      this._addPickerLastSynced = null
      this.setData({
        addForm: { ...this.data.addForm, due_date: ymd || taskStore.todayYMD() },
        showAddPicker: false,
        addPickerType: ''
      })
    }
  },

  onAddCategoryChange(e) {
    const idx = Number((e.detail && e.detail.value) || 0)
    this.setData({ addForm: { ...this.data.addForm, categoryIndex: idx } })
  },

  onAddDifficultyChange(e) {
    const idx = Number((e.detail && e.detail.value) || 1)
    this.setData({ addForm: { ...this.data.addForm, difficultyIndex: idx } })
  },

  onAddDateChange(e) {
    const v = (e.detail && e.detail.value) || taskStore.todayYMD()
    this.setData({ addForm: { ...this.data.addForm, due_date: v } })
  },

  onAISplit() {
    const steps = buildAISplitSteps(this.data.addForm.title)
    this.setData({
      showAISplit: true,
      aiSplitSteps: steps
    })
  },

  onPickAISplitStep(e) {
    const step = (e.currentTarget && e.currentTarget.dataset && e.currentTarget.dataset.step) || ''
    if (!step) return
    this.setData({
      addForm: { ...this.data.addForm, title: step }
    })
  },

  onIgnoreAISplit() {
    this.setData({
      showAISplit: false,
      aiSplitSteps: []
    })
  },

  onAddSubmit() {
    const f = this.data.addForm
    const payload = {
      title: f.title,
      category: this.data.addCategories[f.categoryIndex] || '其他',
      difficulty: this.data.addDifficulties[f.difficultyIndex] || '一般',
      due_date: f.due_date || taskStore.todayYMD()
    }
    const created = taskStore.addTask(payload)
    if (!created) {
      wx.showToast({ title: '写点标题吧', icon: 'none' })
      return
    }
    this.setData({
      showAddPanel: false,
      showAISplit: false,
      aiSplitSteps: [],
      showAddPicker: false,
      addPickerType: '',
      addForm: {
        title: '',
        categoryIndex: 0,
        difficultyIndex: 1,
        due_date: taskStore.todayYMD()
      }
    })
    this.refreshAll()
  },

  onToggleDone(e) {
    const task_id = e.currentTarget.dataset.tid
    if (!task_id) return
    if (this._completionFlowLocked) return

    this._completionFlowLocked = true
    this._activeCompletionTaskId = task_id

    let celebrationOpened = false

    try {
      const completed = taskStore.completeTask(task_id)
      if (!completed) {
        this._releaseCompletionFlowLock()
        return
      }

      const profile = userStore.getProfile()
      const settings = profile.settings || userStore.getSettings()
      const returningFirstCompletion = userStore.hasReturnCompletionPending()
      const celebration = generateFinishFeedback({
        completedTask: completed,
        context: {
          encouragement_style: profile.encouragement_style || '',
          chill_mode: settings.chill_mode === true,
          returning_first_completion: returningFirstCompletion
        }
      })

      if (returningFirstCompletion) {
        userStore.consumeReturnCompletionPending()
      }

      if (this._celebrationCloseTimer) {
        clearTimeout(this._celebrationCloseTimer)
        this._celebrationCloseTimer = null
      }

      this.setData({
        showCelebration: true,
        celebrationClosing: false,
        celebration
      })
      celebrationOpened = true

      this.refreshAll()
    } catch (err) {
      if (!celebrationOpened) {
        this._releaseCompletionFlowLock()
      }
    }
  },

  onDeleteTask(e) {
    const task_id = e.currentTarget.dataset.tid
    if (!task_id) return
    this.setData({
      showDeleteConfirm: true,
      pendingDeleteTaskId: task_id
    })
  },

  onCancelDeleteConfirm() {
    this.setData({
      showDeleteConfirm: false,
      pendingDeleteTaskId: ''
    })
  },

  onConfirmDeleteTask() {
    if (this._deleteConfirmBusy) return
    const task_id = this.data.pendingDeleteTaskId
    if (!task_id) {
      this.setData({
        showDeleteConfirm: false,
        pendingDeleteTaskId: ''
      })
      return
    }

    this._deleteConfirmBusy = true
    taskStore.deleteTask(task_id)
    this.setData({
      showDeleteConfirm: false,
      pendingDeleteTaskId: ''
    })
    this.refreshAll()
    this._deleteConfirmBusy = false
  },

  onMigrateToday(e) {
    const task_id = e.currentTarget.dataset.tid
    if (!task_id) return
    taskStore.migrateTaskDueDate(task_id, taskStore.todayYMD())
    this.refreshAll()
  },

  onMigrateTomorrow(e) {
    const task_id = e.currentTarget.dataset.tid
    if (!task_id) return
    taskStore.migrateTaskDueDate(task_id, taskStore.tomorrowYMD())
    this.refreshAll()
  },

  onCelebrationClose() {
    if (!this.data.showCelebration) return
    if (this.data.celebrationClosing) return
    if (this._celebrationCloseTimer) return

    this.setData({ celebrationClosing: true })

    this._celebrationCloseTimer = setTimeout(() => {
      this._celebrationCloseTimer = null
      this.setData({
        showCelebration: false,
        celebrationClosing: false
      }, () => {
        this._releaseCompletionFlowLock()
      })
      this.refreshAll()
    }, CELEBRATION_EXIT_MS)
  },

  _releaseCompletionFlowLock() {
    this._completionFlowLocked = false
    this._activeCompletionTaskId = ''
  },

  noop() {}
})
