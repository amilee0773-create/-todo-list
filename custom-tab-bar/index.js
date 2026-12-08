Component({
  data: {
    selected: 1,
    color: 'var(--color-text-secondary)',
    selectedColor: 'var(--color-text-primary)',
    list: [
      {
        pagePath: '/pages/achievements/achievements',
        text: '成就',
        iconPath: '/assets/tab/achievements.png',
        selectedIconPath: '/assets/tab/achievements_active.png'
      },
      {
        pagePath: '/pages/home/home',
        text: '首页',
        iconPath: '/assets/tab/home.png',
        selectedIconPath: '/assets/tab/home_active.png'
      },
      {
        pagePath: '/pages/settings/settings',
        text: '我',
        iconPath: '/assets/tab/settings.png',
        selectedIconPath: '/assets/tab/settings_active.png'
      }
    ]
  },

  methods: {
    switchTab(event) {
      const { path, index } = event.currentTarget.dataset
      if (index === this.data.selected) return

      wx.switchTab({ url: path })
      this.setData({ selected: index })
    }
  }
})
