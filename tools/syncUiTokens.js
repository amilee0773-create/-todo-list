// WXSS 隔离组件不允许 page 类型选择器。仅生成类选择器版本，色值真源始终是 tokens.wxss。
const fs = require('node:fs')
const path = require('node:path')
const root = path.join(__dirname, '..')
const source = fs.readFileSync(path.join(root, 'styles/tokens.wxss'), 'utf8')
fs.writeFileSync(
  path.join(root, 'styles/component-tokens.wxss'),
  '/* 自动生成：修改 tokens.wxss 后运行 node tools/syncUiTokens.js。 */\n' + source.replace('page, .ui-tokens', '.ui-tokens')
)
