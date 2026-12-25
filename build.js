import dishes from './demo/recipes.js'
import { createHash } from 'node:crypto'
import { copyFileSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs'
const read = (path) => readFileSync(path, 'utf8')
const icons = {
  ...JSON.parse(read('assets/icons.json')),
  cottage: read('assets/cottage.svg'),
  berries: read('assets/berries.svg'),
  meadow: read('assets/meadow.svg'),
}
// Strengthen fine outlines for the small size of a browser tab.
const favicon = icons.kitten.replace('stroke-width="6.5"', 'stroke-width="10"')
const shared = [
  read('src/shared/routes.js'),
  read('src/shared/groceries.js'),
  read('src/shared/cuisines.js'),
].join('\n;\n')
const features = JSON.parse(read('src/client/features.json'))
const client = [shared, ...features.map((name) => read('src/client/' + name + '.js'))].join('\n;\n')
let css = read('src/client/styles.css').replace(
  /@import ['"]\.\/(styles\/[\w-]+\.css)['"];/g,
  (_, file) => read('src/client/' + file),
)
for (const font of ['nunito', 'playfair-display']) {
  css = css.replace(
    font.toUpperCase() + 'FONT',
    readFileSync('assets/fonts/' + font + '.woff2').toString('base64'),
  )
}
const template = read('src/client/index.html')
  .replace('<!-- LOGO -->', () => icons.kitten)
  .replace('/* STYLES */', () => css)
const shell = (scripts) =>
  template.replace('/* CLIENT */', () => 'const icons=' + JSON.stringify(icons) + ';\n' + scripts)
const html = shell(client + '\n;startLogin()')
// Build a separate, self-contained guest page. No account transport or offline cache code.
const samples = dishes.map(({ image, ...dish }) => ({
  ...dish,
  photo:
    'data:image/jpeg;base64,' + readFileSync('demo/photos/' + image + '.jpg').toString('base64'),
}))
const guest = [
  shared,
  ...features
    .filter((name) => !['login', 'offline'].includes(name))
    .map((name) => read('src/client/' + name + '.js')),
  'const demoRecipes=' + JSON.stringify(samples).replaceAll('<', '\\u003c'),
  read('src/server/chefs.js').replace('export function popularChefs', 'function popularChefs'),
  read('src/client/demo.js'),
  'startDemo()',
].join('\n;\n')
// Refresh the offline shell whenever the bundled UI changes.
const revision = createHash('sha256').update(html).digest('hex').slice(0, 16)
const worker = '// UI ' + revision + '\n' + read('src/client/sw.js')
mkdirSync('dist/server', { recursive: true })
for (const file of ['accounts.js', 'chefs.js']) {
  copyFileSync('src/server/' + file, 'dist/server/' + file)
}
// These browser modules load only when someone selects a Word document or PDF.
for (const [target, source] of Object.entries({
  'pdf.mjs': 'pdfjs-dist/legacy/build/pdf.min.mjs',
  'pdf.worker.mjs': 'pdfjs-dist/legacy/build/pdf.worker.min.mjs',
  'zip.mjs': 'fflate/esm/browser.js',
})) {
  const license = read('node_modules/' + source.split('/')[0] + '/LICENSE')
  writeFileSync('dist/' + target, '/*' + license + '*/\n' + read('node_modules/' + source))
}
writeFileSync('dist/client.js', client)
writeFileSync(
  'dist/demo.html',
  shell(guest)
    .replace('<html lang="en">', '<html lang="en" data-demo>')
    .replace(
      '/favicon.svg',
      'data:image/svg+xml;base64,' + Buffer.from(favicon).toString('base64'),
    ),
)
writeFileSync(
  'dist/server/index.js',
  [
    'const serviceWorker=' + JSON.stringify(worker) + ';',
    'const html=' + JSON.stringify(html) + ';',
    'const favicon=' + JSON.stringify(favicon) + ';',
    shared,
    read('src/server/worker.js'),
  ].join('\n'),
)
