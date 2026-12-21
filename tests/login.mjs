import app from '../dist/server/index.js'
import assert from 'node:assert/strict'
const messages = []
async function sendCode(email, purpose, code) {
  messages.push({ email, purpose, code })
}
async function verify(action, data) {
  const first = await call(action, data)
  assert(first.pending && !first.cookie)
  const { email, code } = messages.at(-1)
  assert.equal(email, data.email)
  assert(!JSON.stringify(first).includes(code))
  return call(action, { ...data, code })
}
let book
const photos = new Map()
const BUCKET = {
  get: async (k) => (k === 'book' ? book && { json: () => JSON.parse(book) } : photos.get(k)),
  put: async (k, v) => (k === 'book' ? (book = v) : photos.set(k, { body: v })),
}
async function call(action, data, cookie = '', id) {
  const response = await app.fetch(
    new Request('http://localhost/api', {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie },
      body: JSON.stringify({ action, data, id }),
    }),
    { BUCKET, sendCode },
  )
  return { ...(await response.json()), cookie: response.headers.get('set-cookie')?.split(';')[0] }
}
const owner = { name: 'Owner', email: 'owner@example.org', password: 'example12345' }
const member = { name: 'Friend', email: 'friend@example.org', password: 'another12345' }
assert(!(await call('identify')).signedIn)
assert(!(await call('open')).recipes)
assert((await call('setup', owner)).error)
assert((await call('register', { ...owner, email: 'invalid' })).error)
const a = (await verify('register', owner)).cookie
assert(a)
const account = await call('open', null, a)
assert.equal(account.email, owner.email)
assert(!('admin' in account || 'users' in account))
assert.deepEqual(account.recipes, [])
const original = (await call('save', { title: 'Home recipe' }, a)).recipes[0]
await call('personal', { notes: { 11: 'secret' } }, a)
assert((await call('invite', member, a)).error)
assert((await verify('register', member)).cookie)
assert(!book.includes(member.password) && !book.includes(owner.password))
assert((await call('login', { ...member, password: 'wrong' })).error)
assert((await call('login', { password: member.password })).error)
assert((await call('register', { ...member, email: ' FRIEND@example.org ' })).error)
const b = (await call('login', { email: '  fRiEnD@example.org ', password: member.password }))
  .cookie
assert(b)
assert(!JSON.stringify(await call('open', null, b)).includes(owner.email))
const pantry = [{ name: 'Garlic', group: 'Vegetables' }]
const personal = (await call('open', null, a)).p
await call('addStock', pantry, a)
assert.deepEqual((await call('open', null, a)).p.pantry, pantry)
assert.deepEqual((await call('open', null, b)).p.pantry ?? [], [])
await call('removeStock', pantry[0], b)
assert.deepEqual((await call('open', null, a)).p.pantry, pantry)
await call('removeStock', pantry[0], a)
await call('personal', { ...personal, pantry }, a)
assert.deepEqual((await call('open', null, a)).p.pantry, [])
async function basket(list) {
  const before = (await call('open', null, a)).p.list
  return (await call('basket', { before, list }, a)).p
}
const milk = { item: 'Milk', quantity: '2 L' }
await basket([milk])
const purchased = await basket([{ ...milk, done: true }])
assert.equal(purchased.pantry[0].name, 'Milk')
assert.deepEqual((await basket([{ ...purchased.list[0], done: false }])).pantry, [])
await call('addStock', [{ name: 'Milk', group: 'Dairy & eggs' }], a)
assert.equal((await basket([{ ...milk, done: true }])).pantry.length, 1)
assert.equal((await basket([milk])).pantry[0].group, 'Dairy & eggs')
await basket([milk, { item: 'Carrots', quantity: '4' }])
await basket([milk, { item: 'Carrots', quantity: '4', done: true }])
assert.deepEqual(
  (await basket([])).pantry.map((x) => x.name),
  ['Milk', 'Carrots'],
)
const view = await call('open', null, b)
assert(!view.admin && !view.p.notes[11] && view.recipes.length)
assert((await call('save', {}, b, original.id)).error)
const r = (await call('save', { ...view.recipes[0].versions[0], base: original.id }, b)).recipes[0]
assert.equal(r.creator, 'Owner')
await call('save', { title: 'Edited' }, b, r.id)
await call('review', { text: 'yum', rating: '4' }, a, r.id)
const updated = await call('open', null, b)
assert.equal(updated.recipes[0].versions.length, 2)
assert.equal(updated.news.length, 1)
assert.equal(updated.news[0].kind, 'reviewed')
assert.equal(updated.news[0].title, 'Edited')
assert(Number.isFinite(updated.news[0].at))
const postId = updated.news[0].postId
assert(postId)
assert.equal(updated.news[0].read, false)
await call('markRead', [postId], a)
assert.equal((await call('open', null, b)).news[0].read, false)
await call('markRead', [postId], b)
assert.equal((await call('open', null, b)).news[0].read, true)
assert.equal((await call('clearPosts', [postId], b)).news.length, 0)
assert((await call('deleteRecipe', null, b, original.id)).error)
assert((await call('deleteRecipe', null, a, r.id)).error)
await call(
  'personal',
  {
    notes: { [original.id]: 'old', [r.id]: 'keep' },
    collections: { Favorites: [original.id, r.id] },
    plan: { today: [{ id: original.id }, { id: r.id }] },
  },
  b,
)
const afterDelete = await call('deleteRecipe', null, a, original.id)
assert.deepEqual(
  afterDelete.recipes.map((x) => x.id),
  [r.id],
)
const remaining = await call('open', null, b)
assert.deepEqual(remaining.p.notes, { [r.id]: 'keep' })
assert.equal((await call('note', 'new note', b, r.id)).p.notes[r.id], 'new note')
assert(!(await call('open', null, a)).p.notes[r.id])
assert.equal((await call('open', null, b)).p.notes[r.id], 'new note')
assert.deepEqual((await call('note', null, b, r.id)).p.notes, {})
assert.deepEqual(remaining.p.collections.Favorites, [r.id])
assert.deepEqual(remaining.p.plan.today, [{ id: r.id }])
assert.equal(remaining.recipes[0].creator, 'Owner')
assert.equal(remaining.recipes[0].reviews.length, 1)
const posted = remaining.recipes[0].reviews[0]
assert(!posted.mine && posted.rating === 4)
assert((await call('deleteReview', posted.reviewId, b, r.id)).error)
assert((await call('review', { text: 'oops', rating: 6 }, b, r.id)).error)
assert.equal((await call('deleteReview', posted.reviewId, a, r.id)).recipes[0].reviews.length, 0)
const legacyBook = JSON.parse(book)
legacyBook.users[1].loginName = member.name
legacyBook.recipes[0].reviews = [
  { name: member.name, text: 'old', rating: '3' },
  { name: 'Unknown', text: 'other', rating: '5' },
]
book = JSON.stringify(legacyBook)
const [mine, unknown] = (await call('open', null, b)).recipes[0].reviews
assert(mine.mine && !unknown.mine)
await call('name', 'Unknown', b)
assert((await call('deleteReview', unknown.reviewId, b, r.id)).error)
assert.equal((await call('deleteReview', mine.reviewId, b, r.id)).recipes[0].reviews.length, 1)
assert.equal((await call('deleteRecipe', null, b, r.id)).recipes.length, 0)
assert((await call('reset', { password: 'replacement123' }, a)).error)
assert((await call('toggle', null, a)).error)
await call('logout', null, a)
assert(!(await call('open', null, a)).recipes)
const old = JSON.parse(book)
delete old.users[0].email
old.users[0].admin = true
old.users[0].loginName = 'Original name'
book = JSON.stringify(old)
assert((await call('identify')).legacy)
const link = { ...owner, name: 'original name' }
assert((await call('linkEmail', { ...link, password: 'bad' })).error)
assert((await call('linkEmail', { ...link, email: member.email })).error)
const linked = await verify('linkEmail', link)
assert(linked.cookie)
assert(!(await call('identify')).legacy)
assert.equal((await call('open', null, linked.cookie)).p.notes[11], 'secret')
assert((await call('linkEmail', link)).error)
assert((await call('login', owner)).cookie)
book = undefined
const cook = (await verify('register', owner)).cookie
const guest = (await verify('register', member)).cookie
const dishes = []
for (let i = 0; i < 5; i++)
  dishes.push((await call('save', { title: 'Dish ' + i }, cook)).recipes[0].id)
const rate = (id, rating) => call('review', { text: 'Tasty', rating }, guest, id)
assert.deepEqual((await rate(dishes[0], 5)).chefs, [])
await rate(dishes[1], 3)
const sixth = await call('save', { title: 'Sixth' }, cook)
assert.deepEqual(sixth.chefs, [])
await rate(dishes[1], 5)
await rate(dishes[2], 5)
await rate(dishes[3], 4)
assert((await call('profile', { name: 'Chef', bio: 'a'.repeat(241), avatar: '' }, cook)).error)
await call('profile', { name: 'Chef', bio: 'I love herbs.', avatar: '' }, cook)
const [chef] = (await call('open', null, guest)).chefs
assert.equal(chef.name, 'Chef')
assert.equal(chef.bio, 'I love herbs.')
assert.equal(chef.average, 4.4)
assert.equal(chef.count, 6)
assert.equal(chef.top.length, 3)
assert.equal(chef.top[2].id, dishes[1])
assert(!('loginName' in chef))
assert((await call('hide', null, cook, sixth.recipes[0].id)).error)
assert.deepEqual((await call('deleteRecipe', null, cook, sixth.recipes[0].id)).chefs, [])
// A private sixth dish cannot qualify a chef or expose its steps, photos or reviews.
const photo = (await call('upload', '/9j/AA==', cook)).key
assert(photo.startsWith('/media/'))
const photoStatus = async (cookie) =>
  (await app.fetch(new Request('http://localhost' + photo, { headers: { cookie } }), { BUCKET }))
    .status
const secret = {
  title: 'Secret sauce',
  private: true,
  cuisine: 'indian',
  instructions: [{ text: 'Mix', photo }],
}
const saved = await call('save', secret, cook)
assert.deepEqual(saved.chefs, [])
const privateId = saved.recipes[0].id
assert.equal(saved.recipes[0].versions[0].cuisine, 'Indian')
assert.equal(await photoStatus(cook), 200)
assert.equal(await photoStatus(guest), 404)
assert((await call('save', { title: 'Copy', photo }, guest)).error)
assert((await call('save', { base: privateId }, guest)).error)
assert((await call('save', { cuisine: 'Invented' }, cook)).error)
assert((await rate(privateId, 5)).error)
assert((await call('cooked', null, guest, privateId)).error)
assert((await call('cooked', null, cook, privateId)).p.cooked[privateId])
await call('review', { rating: 5, text: 'Private review' }, cook, privateId)
assert(!JSON.stringify(await call('open', null, guest)).includes(privateId))
await call('save', { title: 'Shared sauce', private: false }, cook, privateId)
const shared = await call('open', null, guest)
assert.equal(shared.recipes[0].versions.length, 1)
assert.equal(shared.recipes[0].versions[0].title, 'Shared sauce')
assert.deepEqual(shared.recipes[0].reviews, [])
assert(shared.news.some((post) => post.id === privateId))
assert.equal(await photoStatus(guest), 404)
await call('save', secret, cook, privateId)
assert(!JSON.stringify(await call('open', null, guest)).includes(privateId))
assert((await call('deleteRecipe', null, guest, privateId)).error)
await call('deleteRecipe', null, cook, privateId)
console.log('Private recipe, photo and version isolation passed')
console.log('Login tests passed')

const before = messages.length
assert((await call('forgot', { email: 'unknown@example.org' })).pending)
assert.equal(messages.length, before)
assert((await call('forgot', owner)).pending)
assert((await call('forgot', owner)).pending)
assert.equal(messages.length, before + 1)
const reset = { email: owner.email, password: 'changed-test-password', code: messages.at(-1).code }
assert((await call('recover', { ...reset, code: '000000' })).error)
assert((await call('recover', reset)).changed)
assert((await call('recover', reset)).error)
assert(!(await call('open', null, cook)).recipes)
assert((await call('login', owner)).error)
assert((await call('login', reset)).cookie)
const oldBook = JSON.parse(book)
delete oldBook.users[1].verified
book = JSON.stringify(oldBook)
assert(!(await call('open', null, guest)).recipes)
assert((await verify('login', member)).cookie)
const clock = Date.now
await call('forgot', member)
Date.now = () => clock() + 601000
assert((await call('recover', { ...member, code: messages.at(-1).code })).error)
Date.now = clock
console.log('Email verification and recovery passed')
