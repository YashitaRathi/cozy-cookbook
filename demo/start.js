import { createHash, randomBytes } from 'node:crypto'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { member, uuid } from '../src/server/accounts.js'
import dishes from './recipes.js'

if (process.env.NODE_ENV === 'production') throw Error('Run the demo locally only.')

// server.js resolves development storage from cwd. Never reuse a cookbook directory.
const root = mkdtempSync(join(tmpdir(), 'cozy-demo-'))
process.on('exit', () => rmSync(root, { recursive: true, force: true }))
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => process.exit())
process.chdir(root)
process.env.NODE_ENV = 'development'
process.env.PORT = '4175'
delete process.env.SMTP_USER
delete process.env.SMTP_PASS
mkdirSync('.portfolio-data')

const password = randomBytes(12).toString('hex')
const cook = await member({ name: 'Maya', email: 'maya@example.test', password })
cook.verified = true
const recipes = dishes.map(({ image, ingredients, steps, prep, cook: minutes, ...dish }) => {
  const bytes = readFileSync(new URL('./photos/' + image + '.jpg', import.meta.url))
  const key = createHash('sha256').update(bytes).digest('hex')
  writeFileSync('.portfolio-data/' + key + '.jpg', bytes)
  const version = {
    ...dish,
    prep,
    cook: minutes,
    time: prep + minutes,
    by: cook.name,
    date: Date.now(),
    photo: '/media/' + key + '-jpg',
    ing: ingredients.join('\n'),
    steps: steps.join('\n'),
  }
  return { id: uuid(), creator: cook.name, owner: cook.uid, reviews: [], versions: [version] }
})
writeFileSync('.portfolio-data/book.json', JSON.stringify({ users: [cook], recipes }))
await import('../server.js')
console.log('Temporary demo at http://127.0.0.1:4175', cook.email, password)
