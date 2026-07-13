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

function showInfoModal(title, content) {
  wx.showModal({
    title,
    content,
    showCancel: false,
    confirmText: '知道了'
  })
}

Page({
  data: {
    lit_total: 0,
    lit_today: 0,
    show_completion_data: true,
    chill_mode: false
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 1 })
    }
    this.refreshAll()
  },

  refreshAll() {
    const profile = userStore.getProfile()
    if (!profile.mbti_type) {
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
    showInfoModal('累计点亮记录', buildCompletedListContent(tasks))
  },

  onTapTodayLit() {
    const today_ymd = taskStore.todayYMD()
    const tasks = taskStore.listCompletedOnDay(today_ymd)
    showInfoModal('今日已点亮', buildCompletedListContent(tasks))
  },

  onTapHiddenAchievement() {
    showInfoModal(
      '隐藏成就',
      '有些安静的里程碑会在这里出现。它们只属于你，不做展示、不做比较。'
    )
  },

  onTapStreak() {
    showInfoModal(
      '连续记录',
      '之后这里会记录你持续出现的日子。不是催你打卡，而是帮你看见节奏正在形成。'
    )
  },

  onTapRestDay() {
    showInfoModal(
      '休息日保护',
      '休息也是长期策略的一部分。之后你可以设置休息日，休息日不会被当成失败。'
    )
  },

  onTapChillMode() {
    showInfoModal(
      '佛系模式',
      '开启后会弱化连续打卡、完成率和未完成数量，只保留「今天点亮了几件小事」。'
    )
  },

  onTapWelcomeBack() {
    showInfoModal(
      '欢迎回来',
      '如果你几天没来，这里不会责备你。它只会欢迎你回来，从一件小事重新开始。'
    )
  },

  onTapNightClose() {
    showInfoModal(
      '深夜收尾',
      '深夜完成任务时，系统会降低刺激感，不催促你继续，只提醒你可以温柔收尾。'
    )
  }
})
