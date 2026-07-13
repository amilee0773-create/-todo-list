const userStore = require('../../src/store/userStore')
const { getRolesMock } = require('../../src/content/roles')

Page({
  data: {
    mbti_type: '',
    encouragement_style: '',
    role_name: '',
    animation_intensity: '中',
    show_completion_data: true,
    chill_mode: false,
    energy_state: '普通',
    message_greeting: false,
    mbtiOptions: [],
    styleOptions: [],
    intensityOptions: [],
    energyOptions: [],
    mbtiIndex: 0,
    styleIndex: 0,
    intensityIndex: 1,
    energyIndex: 0
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 2 })
    }
    this.refreshAll()
  },

  refreshAll() {
    const profile = userStore.getProfile()
    if (!profile.mbti_type) {
      wx.redirectTo({ url: '/pages/select/select' })
      return
    }

    const settings = profile.settings || userStore.getSettings()
    const mbtiOptions = getRolesMock().map(r => r.mbti_type)
    const styleOptions = userStore.getEncouragementStyles()
    const intensityOptions = userStore.getAnimationIntensities()
    const energyOptions = userStore.getEnergyStates()

    const mbtiIndex = Math.max(0, mbtiOptions.indexOf(profile.mbti_type))
    const styleIndex = profile.encouragement_style
      ? Math.max(0, styleOptions.indexOf(profile.encouragement_style))
      : 0
    const intensityIndex = Math.max(0, intensityOptions.indexOf(settings.animation_intensity))
    const energyIndex = Math.max(0, energyOptions.indexOf(settings.energy_state))

    this.setData({
      mbti_type: profile.mbti_type || '',
      encouragement_style: profile.encouragement_style || '未设置',
      role_name: profile.role_name || '',
      animation_intensity: settings.animation_intensity,
      show_completion_data: !!settings.show_completion_data,
      chill_mode: !!settings.chill_mode,
      energy_state: settings.energy_state,
      message_greeting: !!settings.message_greeting,
      mbtiOptions,
      styleOptions,
      intensityOptions,
      energyOptions,
      mbtiIndex,
      styleIndex,
      intensityIndex,
      energyIndex
    })
  },

  onGoSelect() {
    wx.navigateTo({ url: '/pages/select/select' })
  },

  onMbtiChange(e) {
    const idx = Number((e.detail && e.detail.value) || 0)
    const mbti_type = this.data.mbtiOptions[idx]
    if (!mbti_type) return
    userStore.setProfileFromMbti(mbti_type)
    this.refreshAll()
  },

  onStyleChange(e) {
    const idx = Number((e.detail && e.detail.value) || 0)
    const encouragement_style = this.data.styleOptions[idx]
    if (!encouragement_style) return
    userStore.setProfileFromEncouragementStyle(encouragement_style)
    this.refreshAll()
  },

  onIntensityChange(e) {
    const idx = Number((e.detail && e.detail.value) || 1)
    const animation_intensity = this.data.intensityOptions[idx] || '中'
    userStore.updateSettings({ animation_intensity })
    this.refreshAll()
  },

  onToggleCompletionData(e) {
    const show_completion_data = !!(e.detail && e.detail.value)
    userStore.updateSettings({ show_completion_data })
    this.setData({ show_completion_data })
  },

  onToggleChillMode(e) {
    const chill_mode = !!(e.detail && e.detail.value)
    userStore.updateSettings({ chill_mode })
    this.setData({ chill_mode })
  },

  onEnergyChange(e) {
    const idx = Number((e.detail && e.detail.value) || 0)
    const energy_state = this.data.energyOptions[idx] || '普通'
    userStore.updateSettings({ energy_state })
    this.refreshAll()
  },

  onToggleMessageGreeting(e) {
    const message_greeting = !!(e.detail && e.detail.value)
    userStore.updateSettings({ message_greeting })
    this.setData({ message_greeting })
  },

  onClearLocalData() {
    wx.showModal({
      title: '确认清空本地数据？',
      content: '会清除当前人格、设置与任务记录，然后回到开始页。',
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
  }
})
