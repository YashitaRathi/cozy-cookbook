const fs = require('fs'),
  vm = require('vm'),
  read = (f) => fs.readFileSync(f, 'utf8')
let el = { innerHTML: '', showModal() {}, close() {} }
vm.runInNewContext(
  'const icons=' +
    read('assets/icons.json') +
    ';\n' +
    read('tests/fixtures.js') +
    '\n' +
    read('dist/client.js') +
    '\n' +
    read('tests/ui-checks.js'),
  { document: { querySelector: () => el }, scrollTo() {}, window: {} },
)
console.log('UI functions passed')
