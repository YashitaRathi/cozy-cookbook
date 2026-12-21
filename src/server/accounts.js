const en = new TextEncoder()
async function digest(value) {
  const bytes = await crypto.subtle.digest('SHA-256', en.encode(value))
  return Array.from(new Uint8Array(bytes), (x) => x.toString(16).padStart(2, '0')).join('')
}
async function hash(password, salt) {
  const key = await crypto.subtle.importKey('raw', en.encode(password), 'PBKDF2', false, [
    'deriveBits',
  ])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', iterations: 600000, salt: en.encode(salt) },
    key,
    256,
  )
  return btoa(String.fromCharCode(...new Uint8Array(bits)))
}
function equal(a, b) {
  let diff = a.length ^ b.length
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}
const uuid = () => crypto.randomUUID()
const valid = (d) =>
  typeof d?.password === 'string' &&
  d.password.length >= 10 &&
  d.password.length <= 256 &&
  typeof d.name === 'string' &&
  d.name.trim().length > 0
async function member(d) {
  const salt = uuid()
  return {
    uid: uuid(),
    name: d.name.trim(),
    email: emailKey(d.email),
    salt,
    pass: await hash(d.password, salt),
  }
}
const cleanName = (value) =>
  typeof value === 'string' ? value.normalize('NFKC').trim().replace(/\s+/gu, ' ') : ''
const nameKey = (value) => cleanName(value).toLowerCase()
// Preserve existing display names and account IDs. Reserve unsuffixed names first.
function assignLoginNames(users) {
  const used = new Set(users.filter((x) => x.loginName).map((x) => nameKey(x.loginName)))
  const reserved = new Set(users.map((x) => nameKey(x.name)))
  for (const x of users) {
    if (x.loginName || x.email) continue
    const base = cleanName(x.name) || 'Member'
    let login = base,
      suffix = 2
    if (used.has(nameKey(login))) {
      do {
        login = base + ' ' + suffix++
      } while (used.has(nameKey(login)) || reserved.has(nameKey(login)))
    }
    x.loginName = login
    used.add(nameKey(login))
  }
}
const emailKey = (value) => (typeof value === 'string' ? value.trim().toLowerCase() : '')
function validEmail(email) {
  const [local, domain, ...extra] = email.split('@')
  return (
    email.length <= 254 &&
    !extra.length &&
    local.length > 0 &&
    local.length <= 64 &&
    /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/.test(local) &&
    !local.startsWith('.') &&
    !local.endsWith('.') &&
    !local.includes('..') &&
    domain?.includes('.') &&
    domain.split('.').every((part) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(part))
  )
}

export {
  assignLoginNames,
  cleanName,
  digest,
  equal,
  hash,
  member,
  nameKey,
  uuid,
  valid,
  emailKey,
  validEmail,
}
