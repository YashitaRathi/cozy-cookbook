import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

const html = readFileSync('dist/demo.html', 'utf8')
assert.match(html, /<html lang="en" data-demo>/)
assert.doesNotMatch(
  html,
  /\/api\b|function startLogin\(|cozy_portfolio|maya@example\.test|function syncOffline\(/,
)
const client = readFileSync('dist/client.js', 'utf8')
assert.match(client, /href="\/demo"/)
assert.doesNotMatch(client, /const demoRecipes=/)

const script = html.slice(html.lastIndexOf('<script>') + 8, html.lastIndexOf('</script>'))
// No fetch, cookies, account storage or browser databases available.
function openDemo() {
  const el = { innerHTML: '', insertAdjacentHTML() {}, close() {} }
  return runInNewContext(
    script +
      `
 ;({S,P,R,request,progress,persistCook,draftStore,day,
   cook(){ cooking={r:R[0],state:{index:1}};persistCook() }
 })`,
    {
      document: { documentElement: { dataset: { demo: '' } }, querySelector: () => el },
      location: { pathname: '/demo', search: '' },
      window: { addEventListener() {} },
      structuredClone,
      URLSearchParams,
    },
  )
}
const a = openDemo()
assert.equal(a.R.length, 9)
assert.equal(Object.keys(a.P.plan).length, 7)
assert(a.P.plan[a.day()])
assert(a.P.pantry.length && a.P.list.length && Object.keys(a.P.collections).length >= 3)
assert(!a.S.email)
assert(a.R.every((r) => r.versions[0].photo.startsWith('data:image/jpeg;base64,')))
assert((await a.request('login', {})).error)
assert((await a.request('open')).error)
const id = a.R[0].id
await a.request('note', 'Test note', id)
a.cook()
await a.draftStore('readwrite', (store) => store.put({ key: 'test' }))
const list = structuredClone(a.P.list)
list[0].done = true
await a.request('basket', { list })
assert(a.P.pantry.some((x) => x.name === list[0].item))
assert.equal(a.P.notes[id], 'Test note')
assert.equal(a.progress(a.R[0]).index, 1)
const b = openDemo()
assert.notEqual(b.P.notes[id], 'Test note')
assert(!b.P.list[0].done)
assert(!b.progress(b.R[0]).index)
assert.equal((await b.draftStore('readonly', (store) => store.index('account').getAll())).length, 0)
console.log('Demo fixtures and per-visit isolation passed')
