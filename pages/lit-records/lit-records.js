const taskStore = require('../../src/store/taskStore')

function pad2(n) {
  return n < 10 ? `0${n}` : `${n}`
}

function formatDateYMD(d) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
}

function yesterdayYMD() {
  const d = new Date()
  d.setDate(d.getDate() - 1)
  return formatDateYMD(d)
}

function localYMDFromTs(ts) {
  if (ts == null || ts === '') return ''
  const d = new Date(ts)
  if (Number.isNaN(d.getTime())) return ''
  return formatDateYMD(d)
}

function formatGroupLabel(ymd, today, yesterday) {
  if (!ymd) return '未知日期'
  if (ymd === today) return '今天'
  if (ymd === yesterday) return '昨天'
  const parts = ymd.split('-')
  if (parts.length !== 3) return ymd
  const y = Number(parts[0])
  const m = Number(parts[1])
  const day = Number(parts[2])
  if (!y || !m || !day) return ymd
  const currentYear = new Date().getFullYear()
  if (y === currentYear) return `${m} 月 ${day} 日`
  return `${y} 年 ${m} 月 ${day} 日`
}

function formatHm(ts) {
  const d = new Date(ts)
  if (Number.isNaN(d.getTime())) return ''
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`
}

function buildGroups(tasks) {
  const today = taskStore.todayYMD()
  const yesterday = yesterdayYMD()
  const order = []
  const buckets = Object.create(null)

  ;(tasks || []).forEach((t) => {
    const ymd = localYMDFromTs(t.completed_at)
    const key = ymd || '__unknown__'
    if (!buckets[key]) {
      buckets[key] = []
      order.push(key)
    }
    buckets[key].push({
      id: t.id || `${key}_${buckets[key].length}`,
      title: (t.title || '').trim() || '未命名小事',
      timeText: formatHm(t.completed_at)
    })
  })

  return order.map((key) => ({
    key,
    label: key === '__unknown__' ? '未知日期' : formatGroupLabel(key, today, yesterday),
    items: buckets[key]
  }))
}

Page({
  data: {
    total: 0,
    groups: [],
    isEmpty: true
  },

  onShow() {
    this.refreshAll()
  },

  refreshAll() {
    const tasks = taskStore.listCompletedTotal()
    const groups = buildGroups(tasks)
    this.setData({
      total: tasks.length,
      groups,
      isEmpty: tasks.length === 0
    })
  }
})
