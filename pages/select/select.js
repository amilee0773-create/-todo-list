const userStore = require('../../src/store/userStore')
const { getRolesMock } = require('../../src/content/roles')
const {
  DRAG_STEP_RPX,
  buildCards,
  positionFromDrag,
  snapPosition,
  wrapIndex
} = require('../../src/ui/roleCarousel')

const STORAGE_KEY = 'local_user'

const ENCOURAGEMENT_STYLE_COLOR_GROUP = {
  '冷静推进型': 'ice',
  '温柔陪伴型': 'mist',
  '稳定照顾型': 'azure',
  '热闹夸夸型': 'sky'
}

const HOME_TAB_URL = '/pages/home/home'

function saveEncouragementStyleOnly(encouragement_style) {
  if (!encouragement_style) return

  const user = userStore.getUser()
  wx.setStorageSync(STORAGE_KEY, {
    ...user,
    encouragement_style,
    mbti_type: '',
    role_id: '',
    role_name: '',
    color_group: ENCOURAGEMENT_STYLE_COLOR_GROUP[encouragement_style] || 'sky',
    updated_at: Date.now()
  })
}

function roleViewModel(role) {
  const keywords = Array.isArray(role.visual_keywords)
    ? role.visual_keywords.slice(0, 2).join(' · ')
    : ''

  return {
    ...role,
    displayName: role.mbti_type || '',
    displaySubtitle: keywords
  }
}

Page({
  data: {
    cards: [],
    selectedRole: null,
    isDragging: false,
    selectMode: 'mbti',
    styleSheetVisible: false,
    styleSheetOpen: false,
    encouragementStyles: [],
    pendingEncouragementStyle: '',
    selectedEncouragementStyle: '',
    headerTop: 54,
    bottomInset: 8,
    meterTicks: Array.from({ length: 9 }, (_, index) => index)
  },

  onLoad() {
    const roles = getRolesMock().map(roleViewModel)
    const profile = userStore.getProfile()
    const savedIndex = roles.findIndex(role => role.mbti_type === profile.mbti_type)
    const initialIndex = savedIndex >= 0 ? savedIndex : 1
    const windowInfo = typeof wx.getWindowInfo === 'function'
      ? wx.getWindowInfo()
      : wx.getSystemInfoSync()
    const safeArea = windowInfo.safeArea || null

    this._roles = roles
    this._activePosition = initialIndex
    this._pixelsPerStep = DRAG_STEP_RPX * (windowInfo.windowWidth / 750)
    this._touchStartY = 0
    this._touchStartPosition = initialIndex

    this.setData({
      headerTop: (windowInfo.statusBarHeight || 20) + 12,
      bottomInset: safeArea
        ? Math.max(windowInfo.windowHeight - safeArea.bottom, 8)
        : 8,
      encouragementStyles: userStore.getEncouragementStyles(),
      selectedEncouragementStyle: profile.encouragement_style || '',
      selectMode: profile.encouragement_style && !profile.mbti_type ? 'encouragement' : 'mbti'
    })
    this._renderPosition(initialIndex, true)
  },

  _renderPosition(position, animate) {
    if (!this._roles || !this._roles.length) return

    const selectedIndex = snapPosition(position, this._roles.length)
    this.setData({
      cards: buildCards(this._roles, position),
      selectedRole: this._roles[selectedIndex],
      isDragging: !animate
    })
  },

  onCarouselTouchStart(event) {
    const touch = event.touches && event.touches[0]
    if (!touch) return

    this._touchStartY = touch.clientY
    this._touchStartPosition = this._activePosition
    this.setData({ isDragging: true })
  },

  onCarouselTouchMove(event) {
    const touch = event.touches && event.touches[0]
    if (!touch) return

    const deltaY = touch.clientY - this._touchStartY
    this._activePosition = positionFromDrag(
      this._touchStartPosition,
      deltaY,
      this._pixelsPerStep
    )
    this._renderPosition(this._activePosition, false)
  },

  onCarouselTouchEnd() {
    if (!this._roles || !this._roles.length) return

    this._activePosition = snapPosition(this._activePosition, this._roles.length)
    this._renderPosition(this._activePosition, true)
  },

  onCarouselTouchCancel() {
    this.onCarouselTouchEnd()
  },

  onCardTap(event) {
    const index = Number(event.currentTarget.dataset.index)
    if (!Number.isInteger(index) || !this._roles[index]) return

    this._activePosition = wrapIndex(index, this._roles.length)
    this._renderPosition(this._activePosition, true)
  },

  onConfirmRole() {
    const role = this.data.selectedRole
    if (!role || !role.mbti_type) return

    userStore.setProfileFromMbti(role.mbti_type)
    this._navigateToHome()
  },

  _navigateToHome() {
    wx.switchTab({ url: HOME_TAB_URL })
  },

  onEncouragementEntryTap() {
    this.setData({
      styleSheetVisible: true,
      styleSheetOpen: false,
      pendingEncouragementStyle: ''
    })
    wx.nextTick(() => {
      this.setData({ styleSheetOpen: true })
    })
  },

  onStyleSheetClose() {
    if (!this.data.styleSheetVisible) return

    this.setData({ styleSheetOpen: false, pendingEncouragementStyle: '' })
    setTimeout(() => {
      if (!this.data.styleSheetOpen) {
        this.setData({ styleSheetVisible: false })
      }
    }, 280)
  },

  onStyleOptionTap(event) {
    const encouragement_style = event.currentTarget.dataset.style
    if (!encouragement_style) return

    this.setData({ pendingEncouragementStyle: encouragement_style })
  },

  onStyleSheetConfirm() {
    const encouragement_style = this.data.pendingEncouragementStyle
    if (!encouragement_style) return

    saveEncouragementStyleOnly(encouragement_style)
    this.setData({
      selectMode: 'encouragement',
      selectedEncouragementStyle: encouragement_style,
      pendingEncouragementStyle: ''
    })
    this._navigateToHome()
  },

  onBackToMbtiTap() {
    this.setData({ selectMode: 'mbti' })
  },

  noop() {}
})
