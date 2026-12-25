const fs = require('fs'),
  vm = require('vm'),
  read = (f) => fs.readFileSync(f, 'utf8')
const location = { pathname: '/login' }
const history = {
  replaceState(state, _, path) {
    this.state = state
    location.pathname = path
  },
  pushState(state, title, path) {
    this.replaceState(state, title, path)
  },
}
let el = {
  querySelector: () => el,
  focus() {},
  setAttribute() {},
  innerHTML: '',
  showModal() {},
  close() {},
}
vm.runInNewContext(
  'const icons=' +
    read('assets/icons.json') +
    ';\n' +
    read('tests/fixtures.js') +
    '\n' +
    read('dist/client.js') +
    '\n' +
    read('tests/ui-checks.js'),
  {
    location,
    history,
    document: { documentElement: { dataset: { preference: 'system' } }, querySelector: () => el },
    scrollTo() {},
    window: {},
  },
)
console.log('UI functions passed')
