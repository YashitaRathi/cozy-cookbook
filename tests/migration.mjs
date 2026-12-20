import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { fileURLToPath } from 'node:url'

const dir = mkdtempSync(join(tmpdir(), 'cozy-migration-'))
const file = join(dir, '.portfolio-data', 'book.json')
const original = {
  users: [
    { uid: 'one', name: 'Owner', pass: 'hash', email: 'one@example.org' },
    { uid: 'two', name: 'Friend', disabled: true },
  ],
  recipes: [{ title: 'Soup' }],
  sessions: [{ uid: 'one' }],
}
mkdirSync(join(dir, '.portfolio-data'))
writeFileSync(
  file,
  JSON.stringify({
    ...original,
    users: original.users.map((u) => ({ ...u, admin: u.uid === 'one' })),
  }),
)
try {
  for (let run = 0; run < 2; run++) {
    const child = spawn(
      process.execPath,
      [fileURLToPath(new URL('../server.js', import.meta.url))],
      { cwd: dir, env: { NODE_ENV: 'test', PORT: '0' } },
    )
    try {
      const [message] = await once(child.stdout, 'data', { signal: AbortSignal.timeout(5000) })
      assert.match(String(message), /Cozy Cookbook on port/)
      assert.deepEqual(JSON.parse(readFileSync(file)), original)
    } finally {
      child.kill()
      if (child.exitCode === null && child.signalCode === null) await once(child, 'exit')
    }
  }
} finally {
  rmSync(dir, { recursive: true, force: true })
}
console.log('Account migration passed')
