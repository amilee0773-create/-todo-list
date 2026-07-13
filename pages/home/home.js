const userStore = require('../../src/store/userStore')
const taskStore = require('../../src/store/taskStore')
const { getRoleByMbti } = require('../../src/content/roles')
const generateFinishFeedback = require('../../src/feedback/generateFinishFeedback')

function buildAISplitSteps(title) {
  const safe = (title || '').trim() || '这件事'
  return [
    `先写下「${safe}」的第一步`,
    `找到「${safe}」的最小可执行动作`,
    `完成一个「${safe}」的 10 分钟版本`
  ]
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
    showAddPanel: false,
    showCelebration: false,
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
    addDifficulties: ['很简单', '一般', '有点难', '很难']
  },

  onShow() {
    this.refreshAll()
  },

  refreshAll() {
    const profile = userStore.getProfile()
    const role = getRoleByMbti(profile.mbti_type) || null
    const today_ymd = taskStore.todayYMD()

    const hasMbtiSelection = Boolean(profile.mbti_type)
    const hasEncouragementSelection = Boolean(profile.encouragement_style)

    if (!hasMbtiSelection && !hasEncouragementSelection) {
      wx.redirectTo({ url: '/pages/select/select' })
      return
    }

    const settings = profile.settings || userStore.getSettings()
    const pending_tasks = taskStore.listHomePending(today_ymd)
    const lit_count = taskStore.countCompletedOnDay(today_ymd)

    const role_line = role ? role.tone_home : '把今天拆成一件件小事就好。'

    this.setData({
      today_ymd,
      pending_tasks,
      lit_count,
      show_completion_data: settings.show_completion_data !== false,
      role_name: role ? role.role_name : profile.role_name || '',
      role_line,
      theme_color_group: role ? role.color_group : profile.color_group || 'sky'
    })
  },

  onOpenAdd() {
    this.setData({
      showAddPanel: true,
      showAISplit: false,
      aiSplitSteps: [],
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
      aiSplitSteps: []
    })
  },

  onAddTitleInput(e) {
    const v = (e.detail && e.detail.value) || ''
    this.setData({ addForm: { ...this.data.addForm, title: v } })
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
    const completed = taskStore.completeTask(task_id)
    if (!completed) return

    const celebration = generateFinishFeedback({ completedTask: completed })

    this.setData({
      showCelebration: true,
      celebration
    })
    this.refreshAll()
  },

  onDeleteTask(e) {
    const task_id = e.currentTarget.dataset.tid
    if (!task_id) return
    const that = this
    wx.showModal({
      title: '移除这件小事？',
      content: '只是从今天的清单里移除，不代表你失败了。',
      cancelText: '取消',
      confirmText: '移除',
      success(res) {
        if (!res.confirm) return
        taskStore.deleteTask(task_id)
        that.refreshAll()
      }
    })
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
    this.setData({ showCelebration: false })
    this.refreshAll()
  },

  onCelebrationViewProgress() {
    this.setData({ showCelebration: false })
    wx.switchTab({ url: '/pages/achievements/achievements' })
  },

  onResetTestData() {
    wx.showModal({
      title: '确认重新开始？',
      content: '这会清空当前本地测试数据，包括已选择的人格和任务记录。',
      cancelText: '取消',
      confirmText: '确认清空',
      success(res) {
        if (res.confirm) {
          wx.removeStorageSync('local_user')
          wx.removeStorageSync('local_tasks_local_user')
          wx.reLaunch({ url: '/pages/onboarding/onboarding' })
        }
      }
    })
  },

  noop() {}
})
