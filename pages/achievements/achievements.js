const userStore = require('../../src/store/userStore')
const taskStore = require('../../src/store/taskStore')

const EMPTY_LIT_TEXT = '这里还在等第一件被点亮的小事。'

function pad2(n) {
  return n < 10 ? `0${n}` : `${n}`
}

function formatCompletedTime(ts) {
  if (!ts) return ''
  const d = new Date(ts)
  return `${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`
}

function buildCompletedListContent(tasks) {
  if (!tasks || tasks.length === 0) return EMPTY_LIT_TEXT
  const lines = tasks.slice(0, 8).map(t => `· ${t.title}（${formatCompletedTime(t.completed_at)}）`)
  if (tasks.length > 8) {
    lines.push(`… 还有 ${tasks.length - 8} 件小事被点亮`)
  }
  return lines.join('\n')
}

function showLitListModal(title, content) {
  wx.showModal({
    title,
    content,
    showCancel: false,
    confirmText: '知道了'
  })
}

function buildStreakView(streakDays) {
  const days = Math.max(0, Number(streakDays) || 0)
  if (days <= 0) {
    return {
      streakDays: 0,
      streakDisplay: '从今天开始',
      streakMessage: '今天也可以成为新的开始'
    }
  }
  if (days === 1) {
    return {
      streakDays: 1,
      streakDisplay: '1 天',
      streakMessage: '这一天，已经被认真记住'
    }
  }
  return {
    streakDays: days,
    streakDisplay: `${days} 天`,
    streakMessage: `你已经连续 ${days} 天回来点亮小事`
  }
}

const HIDDEN_ACHIEVEMENT_SUMMARY = '等待你的新发现...'

function buildHiddenAchievements(totalDone, streakDays) {
  const total = Math.max(0, Number(totalDone) || 0)
  const streak = Math.max(0, Number(streakDays) || 0)

  const defs = [
    {
      id: 'first_light',
      unlocked: total >= 1,
      unlockedTitle: '初次点亮',
      unlockedDescription: '你认真完成了第一件小事',
      lockedClue: '每一件认真完成的小事，都可能带来新的发现...'
    },
    {
      id: 'getting_started',
      unlocked: total >= 10,
      unlockedTitle: '渐入佳境',
      unlockedDescription: '一些小事，已经悄悄连成了线',
      lockedClue: '一些小事，正在悄悄连成线...'
    },
    {
      id: 'steady_action',
      unlocked: streak >= 3,
      unlockedTitle: '连续行动',
      unlockedDescription: '你的节奏，已经留下了清晰的痕迹',
      lockedClue: '你的节奏，正在慢慢留下痕迹...'
    }
  ]

  return defs.map((item) => {
    if (item.unlocked) {
      return {
        id: item.id,
        unlocked: true,
        title: item.unlockedTitle,
        description: item.unlockedDescription,
        status: '已发现',
        clue: ''
      }
    }
    return {
      id: item.id,
      unlocked: false,
      title: '',
      description: '',
      status: '',
      clue: item.lockedClue
    }
  })
}

function resolveContentTopPx() {
  const windowInfo = typeof wx.getWindowInfo === 'function'
    ? wx.getWindowInfo()
    : wx.getSystemInfoSync()
  const windowWidth = windowInfo.windowWidth || 375
  const statusBar = windowInfo.statusBarHeight || 20
  const gapPx = Math.round((22 * windowWidth) / 750)
  try {
    const rect = wx.getMenuButtonBoundingClientRect()
    if (rect && typeof rect.bottom === 'number' && rect.bottom > 0) {
      const belowCapsulePx = Math.max(0, Math.round(rect.top - statusBar))
      return Math.ceil(rect.bottom + belowCapsulePx + gapPx)
    }
  } catch (e) {
    // fall through
  }
  return Math.ceil(statusBar + 44 + gapPx)
}

Page({
  data: {
    lit_total: 0,
    lit_today: 0,
    show_completion_data: true,
    contentTopPx: 88,
    streakDays: 0,
    streakDisplay: '从今天开始',
    streakMessage: '今天也可以成为新的开始',
    hiddenAchievementsExpanded: false,
    hiddenAchievements: [],
    hiddenAchievementSummary: HIDDEN_ACHIEVEMENT_SUMMARY
  },

  onLoad() {
    this.setData({ contentTopPx: resolveContentTopPx() })
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 0 })
    }
    this.refreshAll()
  },

  refreshAll() {
    const profile = userStore.getProfile()
    if (!userStore.hasValidProfileSelection(profile)) {
      wx.redirectTo({ url: '/pages/select/select' })
      return
    }

    const today_ymd = taskStore.todayYMD()
    const settings = profile.settings || userStore.getSettings()
    const lit_total = taskStore.countCompletedTotal()
    const streakView = buildStreakView(taskStore.getCurrentLitStreakDays())
    const hiddenAchievements = buildHiddenAchievements(lit_total, streakView.streakDays)

    this.setData({
      lit_total,
      lit_today: taskStore.countCompletedOnDay(today_ymd),
      show_completion_data: settings.show_completion_data !== false,
      streakDays: streakView.streakDays,
      streakDisplay: streakView.streakDisplay,
      streakMessage: streakView.streakMessage,
      hiddenAchievements,
      hiddenAchievementSummary: HIDDEN_ACHIEVEMENT_SUMMARY
    })
  },

  onToggleHiddenAchievements() {
    this.setData({
      hiddenAchievementsExpanded: !this.data.hiddenAchievementsExpanded
    })
  },

  onTapTotalLit() {
    wx.navigateTo({ url: '/pages/lit-records/lit-records' })
  },

  onTapTodayLit() {
    const today_ymd = taskStore.todayYMD()
    const tasks = taskStore.listCompletedOnDay(today_ymd)
    showLitListModal('今日已点亮', buildCompletedListContent(tasks))
  }
})
