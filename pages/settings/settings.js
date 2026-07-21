const userStore = require('../../src/store/userStore')

Page({
  data: {
    isMbtiMode: false,
    isEncouragementMode: false,
    mbti_type: '',
    encouragement_style: '',
    role_name: '',
    show_completion_data: true,
    chill_mode: false,
    styleOptions: [],
    showStyleModal: false,
    pendingStyleIndex: -1,
    pendingStyleValue: '',
    canConfirmStyle: false,
    showClearDataConfirm: false,
    isClearingLocalData: false
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 2 })
    }
    this.refreshAll()
  },

  refreshAll() {
    const profile = userStore.getProfile()
    if (!userStore.hasValidProfileSelection(profile)) {
      wx.redirectTo({ url: '/pages/select/select' })
      return
    }

    const isMbtiMode = profile.selection_mode === 'mbti'
    const isEncouragementMode = profile.selection_mode === 'encouragement_style'
    const settings = profile.settings || userStore.getSettings()
    const styleOptions = userStore.getEncouragementStyles()

    this.setData({
      isMbtiMode,
      isEncouragementMode,
      mbti_type: profile.mbti_type || '',
      encouragement_style: profile.encouragement_style || '',
      role_name: profile.role_name || '',
      show_completion_data: !!settings.show_completion_data,
      chill_mode: !!settings.chill_mode,
      styleOptions
    })
  },

  onGoSelect() {
    wx.navigateTo({ url: '/pages/select/select' })
  },

  onGoKnowMbti() {
    if (!this.data.isEncouragementMode) return
    wx.navigateTo({
      url: '/pages/select/select?focus=mbti&source=profile'
    })
  },

  onOpenStyleModal() {
    if (!this.data.isEncouragementMode) return
    const styleOptions = this.data.styleOptions || []
    const current = this.data.encouragement_style || ''
    const idx = styleOptions.indexOf(current)
    this._styleConfirmLock = false
    this.setData({
      showStyleModal: true,
      pendingStyleIndex: idx,
      pendingStyleValue: idx >= 0 ? current : '',
      canConfirmStyle: idx >= 0
    })
  },

  onPickPendingStyle(e) {
    const idx = Number(e.currentTarget.dataset.index)
    const styleOptions = this.data.styleOptions || []
    if (!Number.isInteger(idx) || idx < 0 || idx >= styleOptions.length) return
    const pendingStyleValue = styleOptions[idx]
    this.setData({
      pendingStyleIndex: idx,
      pendingStyleValue,
      canConfirmStyle: Boolean(pendingStyleValue)
    })
  },

  onCancelStyleModal() {
    this._styleConfirmLock = false
    this.setData({
      showStyleModal: false,
      pendingStyleIndex: -1,
      pendingStyleValue: '',
      canConfirmStyle: false
    })
  },

  onConfirmStyleModal() {
    if (this._styleConfirmLock) return
    if (!this.data.canConfirmStyle) return
    const encouragement_style = this.data.pendingStyleValue
    if (!encouragement_style) return

    this._styleConfirmLock = true
    userStore.setProfileFromEncouragementStyle(encouragement_style)
    this.setData({
      showStyleModal: false,
      pendingStyleIndex: -1,
      pendingStyleValue: '',
      canConfirmStyle: false
    })
    this.refreshAll()
    this._styleConfirmLock = false
  },

  noop() {},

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

  onClearLocalData() {
    this.setData({
      showClearDataConfirm: true,
      isClearingLocalData: false
    })
  },

  onCancelClearLocalData() {
    this.setData({
      showClearDataConfirm: false,
      isClearingLocalData: false
    })
  },

  onConfirmClearLocalData() {
    if (this.data.isClearingLocalData) return
    this.setData({ isClearingLocalData: true })
    wx.removeStorageSync('local_user')
    wx.removeStorageSync('local_tasks_local_user')
    wx.reLaunch({ url: '/pages/onboarding/onboarding' })
  },

  preventClearModalTouch() {}
})
