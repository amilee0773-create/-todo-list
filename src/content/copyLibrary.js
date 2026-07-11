const COPY_LIBRARY = [
  // 普通完成
  {
    copy_id: 'c_normal_01',
    mbti_type: 'ANY',
    scene_type: 'normal',
    task_type: 'any',
    time_period: 'any',
    difficulty_level: 'any',
    mood_state: 'any',
    copy_text: '完成了就好，今天的你很稳。',
    intensity_level: 1,
    enabled: true
  },
  {
    copy_id: 'c_normal_02',
    mbti_type: 'ANY',
    scene_type: 'normal',
    task_type: 'any',
    time_period: 'any',
    difficulty_level: 'any',
    mood_state: 'any',
    copy_text: '把一件小事放下，你的心就轻一点。',
    intensity_level: 1,
    enabled: true
  },
  {
    copy_id: 'c_normal_03',
    mbti_type: 'ANY',
    scene_type: 'normal',
    task_type: 'any',
    time_period: 'any',
    difficulty_level: 'any',
    mood_state: 'any',
    copy_text: '很好，就这样慢慢推进。',
    intensity_level: 1,
    enabled: true
  },

  // 今日第一个任务完成
  {
    copy_id: 'c_first_01',
    mbti_type: 'ANY',
    scene_type: 'first',
    task_type: 'any',
    time_period: 'day',
    difficulty_level: 'any',
    mood_state: 'any',
    copy_text: '今天第一件小事点亮了：接下来会更顺。',
    intensity_level: 2,
    enabled: true
  },
  {
    copy_id: 'c_first_02',
    mbti_type: 'ANY',
    scene_type: 'first',
    task_type: 'any',
    time_period: 'day',
    difficulty_level: 'any',
    mood_state: 'any',
    copy_text: '起步完成！你已经把“开始”做到了。',
    intensity_level: 2,
    enabled: true
  },
  {
    copy_id: 'c_first_03',
    mbti_type: 'ANY',
    scene_type: 'first',
    task_type: 'any',
    time_period: 'day',
    difficulty_level: 'any',
    mood_state: 'any',
    copy_text: '第一件完成，今天的节奏被你拿回来了。',
    intensity_level: 2,
    enabled: true
  },

  // 困难任务完成
  {
    copy_id: 'c_hard_01',
    mbti_type: 'ANY',
    scene_type: 'hard',
    task_type: 'any',
    time_period: 'any',
    difficulty_level: 'hard',
    mood_state: 'any',
    copy_text: '这件很难的事你都做完了：你真的有力量。',
    intensity_level: 3,
    enabled: true
  },
  {
    copy_id: 'c_hard_02',
    mbti_type: 'ANY',
    scene_type: 'hard',
    task_type: 'any',
    time_period: 'any',
    difficulty_level: 'hard',
    mood_state: 'any',
    copy_text: '困难也被你收下了，今天值得好好庆祝。',
    intensity_level: 3,
    enabled: true
  },
  {
    copy_id: 'c_hard_03',
    mbti_type: 'ANY',
    scene_type: 'hard',
    task_type: 'any',
    time_period: 'any',
    difficulty_level: 'hard',
    mood_state: 'any',
    copy_text: '你刚刚完成的是“很难”，不是“应该”。',
    intensity_level: 3,
    enabled: true
  },

  // 深夜完成
  {
    copy_id: 'c_night_01',
    mbti_type: 'ANY',
    scene_type: 'night',
    task_type: 'any',
    time_period: 'night',
    difficulty_level: 'any',
    mood_state: 'any',
    copy_text: '深夜也能完成一件事：你在安静地变强。',
    intensity_level: 3,
    enabled: true
  },
  {
    copy_id: 'c_night_02',
    mbti_type: 'ANY',
    scene_type: 'night',
    task_type: 'any',
    time_period: 'night',
    difficulty_level: 'any',
    mood_state: 'any',
    copy_text: '夜深了还在收尾，辛苦你了，真的很棒。',
    intensity_level: 3,
    enabled: true
  },
  {
    copy_id: 'c_night_03',
    mbti_type: 'ANY',
    scene_type: 'night',
    task_type: 'any',
    time_period: 'night',
    difficulty_level: 'any',
    mood_state: 'any',
    copy_text: '在大家都睡着的时候，你为自己点亮了一盏灯。',
    intensity_level: 3,
    enabled: true
  }
]

function getCopyLibraryMock() {
  return COPY_LIBRARY.slice()
}

module.exports = {
  getCopyLibraryMock
}

