import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'dist')
const html = readFileSync(resolve(root, 'index.html'), 'utf8')
const asset = name => readFileSync(resolve(root, 'assets', name), 'utf8')
let scripts = 0, styles = 0
const rendered = html
  .replace(/<script type="module" crossorigin src="\.\/assets\/([^/"<>]+)"><\/script>/g, (_, name) => {
    scripts++
    return '<script type="module">\n' + asset(name).replace(/<\/script/gi, '<\\/script') + '\n</script>'
  })
  .replace(/<link rel="stylesheet" crossorigin href="\.\/assets\/([^/"<>]+)">/g, (_, name) => {
    styles++
    return '<style>\n' + asset(name).replace(/<\/style/gi, '<\\/style') + '\n</style>'
  })
if (scripts !== 1 || styles !== 1) throw new Error('构建输出发生变化，未生成离线版。')
writeFileSync(resolve(process.argv[2] ?? '双击打开实验.html'), rendered)
