module.exports = Object.freeze({
  style_id: '稳定照顾型',
  display_name: '稳定照顾型',
  copy_catalog: Object.freeze({
    home_companion: Object.freeze([
      '先照顾好自己的节奏，再慢慢把事情做好。'
    ]),
    finish: Object.freeze({
      normal: Object.freeze([
        '完成了，也记得给自己留一点呼吸。'
      ]),
      first_completion: Object.freeze([
        '今天已经稳稳开始了，接下来不必着急。'
      ]),
      hard_task: Object.freeze([
        '困难任务完成了，现在可以稍微松一口气。'
      ]),
      night: Object.freeze([
        '夜深了，这份完成收下，也照顾好自己。'
      ])
    })
  }),
  motion_profile: Object.freeze({
    card_motion: 'steady_breathe'
  })
})
