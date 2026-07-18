const userStore = require('./src/store/userStore')

const HOME_TAB_URL = '/pages/home/home'
const USER_STORAGE_KEY = 'local_user'
const CURRENT_STORAGE_VERSION = 1

/**
 * 仅在 getStorageInfoSync 成功且 keys 明确包含 local_user 时返回 true。
 * 用于避免冷启动调用 ensureUser 时对「key 不存在」触发初始化写回。
 */
function hasConfirmedLocalUserKey() {
  try {
    const info = wx.getStorageInfoSync()
    if (!info || !Array.isArray(info.keys)) return false
    return info.keys.indexOf(USER_STORAGE_KEY) !== -1
  } catch (e) {
    return false
  }
}

/**
 * 冷启动跳过 onboarding 仅允许 version 0（字段缺失）或当前版本 1。
 * 未来版本与非法版本一律保守留在 onboarding。
 */
function isSupportedColdStartVersion(user) {
  if (!user || typeof user !== 'object') return false
  if (!Object.prototype.hasOwnProperty.call(user, 'storage_version')) {
    return true
  }
  const v = user.storage_version
  if (typeof v !== 'number' || !Number.isFinite(v) || !Number.isInteger(v) || v < 0) {
    return false
  }
  return v <= CURRENT_STORAGE_VERSION
}

function shouldSkipOnboarding() {
  if (!hasConfirmedLocalUserKey()) return false

  const user = userStore.getUser()
  if (!isSupportedColdStartVersion(user)) return false
  if (!userStore.hasValidProfileSelection(user)) return false
  return true
}

function switchToHomeSafely() {
  try {
    wx.switchTab({ url: HOME_TAB_URL })
  } catch (e) {
    // 导航失败则留在 onboarding，不重试
  }
}

App({
  onLaunch() {
    this.globalData = this.globalData || {}
    if (this.globalData.coldStartRouted) return
    this.globalData.coldStartRouted = true

    try {
      if (!shouldSkipOnboarding()) return

      const go = function () {
        switchToHomeSafely()
      }
      if (typeof wx.nextTick === 'function') {
        wx.nextTick(go)
      } else {
        setTimeout(go, 0)
      }
    } catch (e) {
      // 判断异常：安全留在 onboarding
    }
  },

  onShow() {
    // 恢复前台不强制分流，避免打断当前 Tab / 页面
  },

  globalData: {
    coldStartRouted: false
  }
})
