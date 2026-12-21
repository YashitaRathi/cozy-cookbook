import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
const read = (path) => readFileSync(path, 'utf8')
const icons = { ...JSON.parse(read('assets/icons.json')), cottage: read('assets/cottage.svg') }
// Strengthen fine outlines for the small size of a browser tab.
const favicon = icons.kitten.replace('stroke-width="6.5"', 'stroke-width="10"')
const shared = [read('src/shared/routes.js'), read('src/shared/groceries.js')].join('\n;\n')
const features = JSON.parse(read('src/client/features.json'))
const client = [shared, ...features.map((name) => read('src/client/' + name + '.js'))].join('\n;\n')
let css = read('src/client/styles.css')
for (const font of ['nunito', 'playfair-display']) {
  css = css.replace(
    font.toUpperCase() + 'FONT',
    readFileSync('assets/fonts/' + font + '.woff2').toString('base64'),
  )
}
const html = read('src/client/index.html')
  .replace('<!-- LOGO -->', () => icons.kitten)
  .replace('/* STYLES */', () => css)
  .replace(
    '/* CLIENT */',
    () => 'const icons=' + JSON.stringify(icons) + ';\n' + client + '\n;startLogin()',
  )
mkdirSync('dist/server', { recursive: true })
writeFileSync('dist/client.js', client)
writeFileSync(
  'dist/server/index.js',
  [
    'const html=' + JSON.stringify(html) + ';',
    'const favicon=' + JSON.stringify(favicon) + ';',
    shared,
    read('src/server/worker.js'),
  ].join('\n'),
)
