import app from '../dist/server/index.js'
import assert from 'node:assert/strict'
import { createDemo } from '../dist/server/demo.js'

let touched = 0
const BUCKET = {
  get() {
    touched++
    throw Error('Demo must not read production storage')
  },
  put() {
    touched++
    throw Error('Demo must not write production storage')
  },
}
const sendCode = () => {
  throw Error('Demo must not send email')
}
async function call(action, data, cookie = '', id, origin = 'http://localhost') {
  const response = await app.fetch(
    new Request('http://localhost/api', {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie, origin },
      body: JSON.stringify({ action, data, id }),
    }),
    { BUCKET, sendCode },
  )
  return {
    status: response.status,
    ...(response.status === 200 ? await response.json() : {}),
    cookie: response.headers.get('set-cookie')?.split(';')[0],
  }
}
assert.equal((await call('demo', null, '', null, 'https://elsewhere.example')).status, 403)
const first = await call('demo')
const second = await call('demo')
assert(first.signedIn && second.signedIn && first.cookie !== second.cookie)
assert(first.cookie.startsWith('cozy_portfolio=demo-'))
const a = first.cookie
const b = second.cookie
assert((await call('identify', null, a)).signedIn)
const initial = await call('open', null, a)
const other = await call('open', null, b)
assert(initial.demo && other.demo && initial.uid !== other.uid)
assert.equal(initial.email, '')
assert.equal(initial.recipes.length, 11)
assert(initial.p.pantry.length && Object.keys(initial.p.plan).length)
const imported = initial.recipes.slice(0, 4).map((recipe) => recipe.versions.at(-1))
assert.deepEqual(
  imported.map((recipe) => recipe.title),
  ['Kanda batata poha', 'Malai kofta', 'Eggless Christmas fruit cake', 'Chole tikki chaat'],
)
assert.deepEqual(
  imported.map((recipe) => recipe.serves),
  [2, 4, 8, 4],
)
assert(
  imported.every(
    (recipe) =>
      recipe.veg &&
      recipe.sourceUrl.startsWith('https://www.indianhealthyrecipes.com/') &&
      recipe.parts.length &&
      recipe.instructions.length,
  ),
)
assert(initial.p.collections['Indian favorites'].length === 4)
assert(imported[1].parts.some((p) => p.section))
assert(imported[0].parts.some((p) => p.optional))

assert(initial.chefs.length)
assert(initial.recipes.some((r) => r.mine))
const saved = await call('save', { title: 'My demo-only soup', cuisine: 'Indian' }, a)
assert(saved.recipes.some((r) => r.versions.at(-1).title === 'My demo-only soup'))
assert(
  !(await call('open', null, b)).recipes.some(
    (r) => r.versions.at(-1).title === 'My demo-only soup',
  ),
)
await call('addStock', [{ name: 'Cocoa', group: 'Other' }], a)
assert((await call('open', null, a)).p.pantry.some((x) => x.name === 'Cocoa'))
assert(!(await call('open', null, b)).p.pantry.some((x) => x.name === 'Cocoa'))
assert((await call('forgot', { email: 'real@example.org' }, a)).error)
assert((await call('register', {}, a)).error)
assert((await call('upload', 'data', a)).error)
assert((await call('logout', null, a)).login)
assert(!(await call('identify', null, a)).signedIn)
assert((await call('open', null, b)).demo)
const media = await app.fetch(
  new Request('http://localhost/media/' + 'a'.repeat(64), { headers: { cookie: b } }),
  { BUCKET, sendCode },
)
assert.equal(media.status, 404)
assert((await call('logout', null, b)).login)
const expired = await createDemo(Date.now() - 3600001)
assert(!(await call('identify', null, 'cozy_portfolio=' + expired)).signedIn)
assert.equal(touched, 0)
console.log('Demo isolation passed')
