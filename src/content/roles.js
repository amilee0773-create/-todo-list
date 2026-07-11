// 第一阶段只开放 6 个 MBTI：INTJ / ENFJ / INFJ / INFP / ESFJ / ESFP
// 注：color_group 仅用于后续动效匹配/主题色占位（此处用现有动画库 theme_color_group：sky/azure/ice/mist）
const ROLES = [
  {
    role_id: 'role_intj_ziren',
    mbti_type: 'INTJ',
    color_group: 'ice',
    role_name: '紫人（冷光策划师）',
    visual_keywords: ['理性', '策略', '专注'],
    tone_home: '把今天当作一次小型迭代：一件事就够。',
    tone_complete: '完成已记录：你在兑现计划。',
    tone_night: '深夜也能推进，说明你真的在意。',
    tone_return: '回到节奏里：从最小可交付开始。',
    forbidden_tone: ['情绪绑架', '泛泛鸡汤', '空洞夸赞'],
    sample_copy: '你不是拖延，你是在等待更好的启动。',
    borderColor: 'rgba(160, 150, 230, 0.38)',
    bgColor: 'rgba(228, 224, 255, 0.52)'
  },
  {
    role_id: 'role_enfj_green',
    mbti_type: 'ENFJ',
    color_group: 'sky',
    role_name: '绿人（温柔引路）',
    visual_keywords: ['共情', '鼓励', '连接'],
    tone_home: '选一件最轻的小事，把它放进今天的节奏里。',
    tone_complete: '你做到了：这份温柔的行动很值得被看见。',
    tone_night: '深夜也别硬撑，你已经做得很好了。',
    tone_return: '欢迎回来，我们从今天最舒服的那一步开始。',
    forbidden_tone: ['命令', '比较', '羞辱', '打击式否定'],
    sample_copy: '不是靠逼自己，是靠真的喜欢这件事。',
    borderColor: 'rgba(130, 200, 185, 0.35)',
    bgColor: 'rgba(220, 248, 238, 0.50)'
  },
  {
    role_id: 'role_infj_mist',
    mbti_type: 'INFJ',
    color_group: 'mist',
    role_name: '绿人（静心导航）',
    visual_keywords: ['洞察', '安静', '秩序'],
    tone_home: '把今天的目标变小一点：小到你愿意立刻开始。',
    tone_complete: '完成这一步，就是你对自己的一次照顾。',
    tone_night: '深夜完成也算数，你没有辜负自己的节奏。',
    tone_return: '不需要追赶过去：我们只把下一步放好。',
    forbidden_tone: ['催促', '嘲讽', '强硬', '否定感受'],
    sample_copy: '你在把复杂的心安放进可执行的地方。',
    borderColor: 'rgba(140, 195, 190, 0.32)',
    bgColor: 'rgba(215, 245, 240, 0.48)'
  },
  {
    role_id: 'role_infp_moon',
    mbti_type: 'INFP',
    color_group: 'mist',
    role_name: '绿人（月光诗人）',
    visual_keywords: ['敏感', '想象', '善良'],
    tone_home: '把你真正想做的那件小事，放到今天就好。',
    tone_complete: '你做到了，像一束小光落地。',
    tone_night: '深夜完成也算数，你在悄悄变好。',
    tone_return: '没关系，我们从一件最轻的开始。',
    forbidden_tone: ['命令', '嘲讽', '强硬', '否定感受'],
    sample_copy: '完成不是硬扛，是温柔地继续。',
    borderColor: 'rgba(150, 200, 195, 0.30)',
    bgColor: 'rgba(225, 250, 245, 0.50)'
  },
  {
    role_id: 'role_esfj_blue',
    mbti_type: 'ESFJ',
    color_group: 'azure',
    role_name: '蓝人（温柔托举）',
    visual_keywords: ['体贴', '稳定', '照顾'],
    tone_home: '今天就做一件能让自己安心的小事。',
    tone_complete: '完成啦：你的认真被好好接住了。',
    tone_night: '夜里也在把生活照顾得更好，辛苦你。',
    tone_return: '回来就好，我们一起把节奏重新接起来。',
    forbidden_tone: ['指责', '比较', '羞辱', '夺取能量的语气'],
    sample_copy: '做完就休息，你的付出很被珍惜。',
    borderColor: 'rgba(140, 185, 235, 0.34)',
    bgColor: 'rgba(225, 240, 255, 0.55)'
  },
  {
    role_id: 'role_esfp_yellow',
    mbti_type: 'ESFP',
    color_group: 'sky',
    role_name: '黄人（轻快庆祝家）',
    visual_keywords: ['热情', '轻松', '氛围'],
    tone_home: '把今天变成一个小舞台：只要开始就赢。',
    tone_complete: '你完成了！这一下很酷，也很可爱。',
    tone_night: '深夜也要记得，快乐允许慢一点。',
    tone_return: '欢迎回来，我们从一件能立刻开心的事开始。',
    forbidden_tone: ['催促', '逼迫', '排名', '嘲讽'],
    sample_copy: '今天的小完成，也值得被热闹地拥抱。',
    borderColor: 'rgba(240, 200, 150, 0.35)',
    bgColor: 'rgba(255, 245, 228, 0.58)'
  }
]

function getRolesMock() {
  return ROLES.slice()
}

function getRoleByMbti(mbti_type) {
  return ROLES.find(r => r.mbti_type === mbti_type) || null
}

module.exports = {
  getRolesMock,
  getRoleByMbti
}

