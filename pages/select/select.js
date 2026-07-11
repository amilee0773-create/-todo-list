const userStore = require('../../src/store/userStore')
const { getRolesMock } = require('../../src/content/roles')
const {
  DRAG_STEP_RPX,
  buildCards,
  positionFromDrag,
  snapPosition,
  wrapIndex
} = require('../../src/ui/roleCarousel')

const COVER_TONES = ['ice', 'warm', 'amber', 'lilac', 'azure', 'moon']

function shortRoleName(roleName) {
  const match = /[（(]([^）)]+)[）)]/.exec(roleName || '')
  return match ? match[1] : (roleName || '角色名称')
}

function roleViewModel(role, index) {
  const keywords = Array.isArray(role.visual_keywords)
    ? role.visual_keywords.slice(0, 2).join(' · ')
    : ''

  return {
    ...role,
    displayName: shortRoleName(role.role_name),
    displaySubtitle: keywords || '一句短文案',
    coverTone: COVER_TONES[index % COVER_TONES.length]
  }
}

Page({
  data: {
    cards: [],
    selectedRole: null,
    isDragging: false,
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
        : 8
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
    wx.switchTab({ url: '/pages/home/home' })
  }
})
