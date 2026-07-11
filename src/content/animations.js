const ANIMATIONS = [
  {
    animation_id: 'a_normal_fade',
    animation_name: '柔和淡入',
    scene_type: 'normal',
    intensity_level: 1,
    theme_color_group: 'sky',
    asset_url: 'mock://anim/normal/fade',
    remarks: '轻量占位'
  },
  {
    animation_id: 'a_first_pop',
    animation_name: '小气泡弹出',
    scene_type: 'first',
    intensity_level: 2,
    theme_color_group: 'azure',
    asset_url: 'mock://anim/first/pop',
    remarks: '轻量占位'
  },
  {
    animation_id: 'a_hard_glow',
    animation_name: '发光缩放',
    scene_type: 'hard',
    intensity_level: 3,
    theme_color_group: 'ice',
    asset_url: 'mock://anim/hard/glow',
    remarks: '轻量占位'
  },
  {
    animation_id: 'a_night_breathe',
    animation_name: '夜色呼吸',
    scene_type: 'night',
    intensity_level: 3,
    theme_color_group: 'mist',
    asset_url: 'mock://anim/night/breathe',
    remarks: '轻量占位'
  }
]

function getAnimationsMock() {
  return ANIMATIONS.slice()
}

module.exports = {
  getAnimationsMock
}

