const CLOUD_ENV_ID = 'todo-dev-d3gw11hsmcb94853f'
const ONBOARDING_VIDEO_FILE_ID =
  'cloud://todo-dev-d3gw11hsmcb94853f.746f-todo-dev-d3gw11hsmcb94853f-1455841773/cat-paw-loop.mp4'

let cloudInitialized = false

function ensureCloudInitialized() {
  if (cloudInitialized) return true

  if (!wx.cloud || typeof wx.cloud.init !== 'function') {
    console.error('[onboarding-video] wx.cloud.init unavailable')
    return false
  }

  try {
    wx.cloud.init({
      env: CLOUD_ENV_ID,
      traceUser: true
    })
    cloudInitialized = true
    return true
  } catch (err) {
    console.error('[onboarding-video] cloud init failed', err)
    return false
  }
}

Page({
  data: {
    onboardingVideoSrc: '',
    onboardingVideoLoading: false,
    onboardingVideoError: false
  },

  onLoad() {
    this.loadOnboardingVideo()
  },

  loadOnboardingVideo() {
    if (this.data.onboardingVideoSrc) return
    if (this.data.onboardingVideoLoading) return

    if (!ensureCloudInitialized()) {
      this.setData({
        onboardingVideoSrc: '',
        onboardingVideoLoading: false,
        onboardingVideoError: true
      })
      return
    }

    this.setData({
      onboardingVideoLoading: true,
      onboardingVideoError: false
    })

    wx.cloud.downloadFile({
      fileID: ONBOARDING_VIDEO_FILE_ID,
      success: (res) => {
        const tempFilePath =
          res && typeof res.tempFilePath === 'string' ? res.tempFilePath.trim() : ''

        if (!tempFilePath) {
          console.error(
            '[onboarding-video] cloud download failed',
            'missing tempFilePath',
            res
          )
          this.setData({
            onboardingVideoSrc: '',
            onboardingVideoLoading: false,
            onboardingVideoError: true
          })
          return
        }

        this.setData({
          onboardingVideoSrc: tempFilePath,
          onboardingVideoLoading: false,
          onboardingVideoError: false
        })
      },
      fail: (err) => {
        console.error('[onboarding-video] cloud download failed', err)
        this.setData({
          onboardingVideoSrc: '',
          onboardingVideoLoading: false,
          onboardingVideoError: true
        })
      }
    })
  },

  onOnboardingVideoLoadedMetadata() {
    try {
      const ctx = wx.createVideoContext('onboardingHeroVideo', this)
      if (ctx && typeof ctx.play === 'function') {
        ctx.play()
      }
    } catch (err) {
      console.error('[onboarding-video] createVideoContext.play failed', err)
    }
  },

  onOnboardingVideoError(e) {
    const detail = e && e.detail ? e.detail : e
    console.error('[onboarding-video] playback failed', detail)
    this.setData({
      onboardingVideoSrc: '',
      onboardingVideoLoading: false,
      onboardingVideoError: true
    })
  },

  onStart() {
    wx.navigateTo({
      url: '/pages/select/select'
    })
  }
})
