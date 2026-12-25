import { mailer } from './src/server/mail.js'
import app from './dist/server/index.js'
import http from 'node:http'
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
const sendCode = mailer(process.env)

const production = process.env.NODE_ENV === 'production'
const dir = production ? '/data' : '.portfolio-data'
const origin = production ? new URL(process.env.APP_URL) : null
if (
  production &&
  (origin.protocol !== 'https:' || origin.pathname !== '/' || origin.username || origin.password)
)
  throw Error('Set APP_URL to the public HTTPS origin')
mkdirSync(dir, { recursive: true, mode: 0o700 })
function filename(key) {
  if (key === 'book') return dir + '/book.json'
  if (!/^\/media\/[a-f0-9]{64}(-jpg)?$/.test(key)) throw Error('Invalid photo')
  return dir + '/' + key.slice(7, 71) + (key.endsWith('-jpg') ? '.jpg' : '.webp')
}
function get(key) {
  try {
    const body = readFileSync(filename(key))
    return {
      body,
      json: () => JSON.parse(body.toString()),
      etag: createHash('sha256').update(body).digest('hex'),
    }
  } catch (err) {
    if (err.code === 'ENOENT') return null
    throw err
  }
}
const BUCKET = {
  get,
  put(key, value, options) {
    const path = filename(key)
    if (options && get(key)?.etag !== options.onlyIf.etagMatches) return false
    writeFileSync(path + '.tmp', value, { mode: 0o600 })
    renameSync(path + '.tmp', path)
    return true
  },
}

// Upgrade the account records before accepting requests. Leave cookbook content untouched.
const stored = get('book')
if (stored) {
  const book = stored.json()
  if (book.users.some((user) => Object.hasOwn(user, 'admin'))) {
    for (const user of book.users) delete user.admin
    if (!BUCKET.put('book', JSON.stringify(book), { onlyIf: { etagMatches: stored.etag } })) {
      throw Error('Cookbook changed during account migration. Restart to retry.')
    }
  }
}

const port = Number(process.env.PORT || (production ? 4173 : 4174))
http
  .createServer(async (req, res) => {
    try {
      if (req.url === '/healthz') {
        res.writeHead(200).end('ok')
        return
      }
      if (!req.url.startsWith('/') || req.url.startsWith('//')) {
        res.writeHead(400).end()
        return
      }
      if (
        production
          ? req.headers.host !== origin.host
          : !['127.0.0.1:' + port, 'localhost:' + port].includes(req.headers.host)
      ) {
        res.writeHead(403).end()
        return
      }
      // Public static document. No account lookup, session creation or cookbook storage.
      if (req.method === 'GET' && req.url.split('?')[0] === '/demo') {
        const demo = readFileSync(new URL('./dist/demo.html', import.meta.url))
        res
          .writeHead(200, {
            'Content-Type': 'text/html;charset=UTF-8',
            'Cache-Control': 'no-store',
            'Content-Security-Policy':
              "connect-src 'none'; img-src data: blob:; form-action 'none'; base-uri 'none'; frame-ancestors 'none'",
            'X-Content-Type-Options': 'nosniff',
            'Referrer-Policy': 'no-referrer',
          })
          .end(demo)
        return
      }
      if (req.method === 'GET' && ['/pdf.mjs', '/pdf.worker.mjs', '/zip.mjs'].includes(req.url)) {
        const module = readFileSync(new URL('./dist' + req.url, import.meta.url))
        res
          .writeHead(200, { 'Content-Type': 'text/javascript', 'Cache-Control': 'no-cache' })
          .end(module)
        return
      }
      let size = 0,
        parts = []
      for await (const chunk of req) {
        size += chunk.length
        if (size > 2_000_000) {
          res.writeHead(413).end()
          return
        }
        parts.push(chunk)
      }
      const request = new Request((origin?.origin || 'http://' + req.headers.host) + req.url, {
        method: req.method,
        headers: req.headers,
        body: size ? Buffer.concat(parts) : undefined,
      })
      const reply = await app.fetch(request, { BUCKET, sendCode })
      res.setHeader('X-Content-Type-Options', 'nosniff')
      res.setHeader('X-Frame-Options', 'DENY')
      res.setHeader('Referrer-Policy', 'same-origin')
      res.writeHead(reply.status, Object.fromEntries(reply.headers))
      res.end(Buffer.from(await reply.arrayBuffer()))
    } catch {
      res.writeHead(500).end('Request failed')
    }
  })
  .listen(port, production ? '0.0.0.0' : '127.0.0.1', () =>
    console.log('Cozy Cookbook on port ' + port),
  )
