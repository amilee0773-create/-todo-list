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

/**
 * 对齐 settings（原生导航）的胶囊下主卡起点：
 * 原生导航内容区约从「胶囊底 + (胶囊 top − 状态栏)」开始，再加 settings 的 22rpx。
 * achievements 为 custom 导航，用胶囊几何复现同一视觉间距，不改 settings。
 */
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
    chill_mode: false,
    contentTopPx: 88
  },

  onLoad() {
    this.setData({ contentTopPx: resolveContentTopPx() })
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 1 })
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

    this.setData({
      lit_total: taskStore.countCompletedTotal(),
      lit_today: taskStore.countCompletedOnDay(today_ymd),
      show_completion_data: settings.show_completion_data !== false,
      chill_mode: !!settings.chill_mode
    })
  },

  onTapTotalLit() {
    const tasks = taskStore.listCompletedTotal()
    showLitListModal('累计点亮记录', buildCompletedListContent(tasks))
  },

  onTapTodayLit() {
    const today_ymd = taskStore.todayYMD()
    const tasks = taskStore.listCompletedOnDay(today_ymd)
    showLitListModal('今日已点亮', buildCompletedListContent(tasks))
  },

  onTapChillMode() {
    wx.switchTab({ url: '/pages/settings/settings' })
  }
})
