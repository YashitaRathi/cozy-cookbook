import { challenge } from '../../src/server/mail.js'
function popularChefs(users, recipes) {
  const chefs = new Map(
    users
      .filter((u) => !u.disabled)
      .map((u) => [
        u.uid,
        {
          name: u.name,
          bio: u.bio || '',
          avatar: u.avatar || '',
          count: 0,
          stars: 0,
          reviews: 0,
          top: [],
        },
      ]),
  )
  for (const recipe of recipes) {
    const chef = chefs.get(recipe.owner)
    if (!chef || recipe.hidden || recipe.private) continue
    chef.count++
    const ratings = recipe.reviews
      .filter((x) => !x.private)
      .map((x) => Number(x.rating))
      .filter((n) => n >= 1 && n <= 5)
    if (!ratings.length) continue
    const stars = ratings.reduce((sum, n) => sum + n, 0)
    chef.stars += stars
    chef.reviews += ratings.length
    chef.top.push({ id: recipe.id, average: stars / ratings.length, reviews: ratings.length })
  }
  const rank = (a, b) => b.average - a.average || b.reviews - a.reviews
  return [...chefs.values()]
    .filter((c) => c.count > 5 && c.stars > 4 * c.reviews)
    .map(({ stars, top, ...c }) => ({
      ...c,
      average: stars / c.reviews,
      top: top.sort(rank).slice(0, 3),
    }))
    .sort(rank)
}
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
const attempts = new Map()
export default {
  async fetch(req, { BUCKET: b, sendCode }) {
    const url = new URL(req.url),
      path = url.pathname
    if (path === '/sw.js')
      return new Response(serviceWorker, {
        headers: { 'Content-Type': 'text/javascript', 'Cache-Control': 'no-cache' },
      })
    if (path === '/favicon.svg')
      return new Response(favicon, {
        headers: { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'public, max-age=86400' },
      })
    if (path === '/' || path === '/login' || Object.values(sectionPaths).includes(path))
      return new Response(html, {
        headers: { 'Content-Type': 'text/html;charset=UTF-8', 'Cache-Control': 'no-store' },
      })
    const obj = await b.get('book'),
      db = obj ? await obj.json() : { users: [], recipes: [] }
    const users = db.users,
      rs = db.recipes,
      now = Date.now()
    assignLoginNames(users)
    db.sessions = (db.sessions || []).filter((s) => s.until > now)
    const token = req.headers
      .get('cookie')
      ?.match(/(?:^|;\s*)cozy_portfolio=([a-f0-9-]{36})(?:;|$)/)?.[1]
    const key = token ? await digest(token) : null
    const session = db.sessions.find((s) => s.key === key)
    let u = users.find((x) => x.uid === session?.uid && x.email && x.verified && !x.disabled)
    const visible = (x) => (!x.private || x.owner === u?.uid) && !x.hidden
    const versionsFor = (x) => x.versions.filter((v) => !v.private || x.owner === u?.uid)
    const reviewsFor = (x) => x.reviews.filter((review) => !review.private || x.owner === u?.uid)
    const canSeePhoto = (photo) =>
      users.some((x) => x.avatar === photo) ||
      rs.some(
        (x) =>
          visible(x) &&
          (versionsFor(x).some(
            (v) =>
              v.photo === photo ||
              (Array.isArray(v.instructions) &&
                v.instructions.some((step) => step?.photo === photo)),
          ) ||
            reviewsFor(x).some((review) => review.photo === photo)),
      )
    if (path.startsWith('/media/')) {
      if (!u) return new Response('', { status: 401 })
      if (!canSeePhoto(path)) return new Response('', { status: 404 })
      const bytes = /^\/media\/[a-f0-9]{64}(-jpg)?$/.test(path) ? (await b.get(path))?.body : null
      return bytes
        ? new Response(bytes, {
            headers: {
              'Content-Type': path.endsWith('-jpg') ? 'image/jpeg' : 'image/webp',
              'Cache-Control': 'private,no-store',
            },
          })
        : new Response('', { status: 404 })
    }
    if (
      path != '/api' ||
      req.method !== 'POST' ||
      req.headers.get('content-type') !== 'application/json' ||
      (req.headers.has('origin') && req.headers.get('origin') !== url.origin)
    )
      return new Response('', { status: 403 })
    let cookie = ''
    const json = (x) =>
      Response.json(x, {
        headers: { 'Cache-Control': 'no-store', ...(cookie ? { 'Set-Cookie': cookie } : {}) },
      })
    const bad = (error) => json({ error })
    const { action: a, id, data: d } = await req.json()
    let r = rs.find((x) => x.id === id && visible(x))
    const write = () =>
      b.put('book', JSON.stringify(db), {
        onlyIf: obj ? { etagMatches: obj.etag } : { etagDoesNotMatch: '*' },
      })
    const attrs =
      '; Path=/; HttpOnly; SameSite=Strict' + (url.protocol === 'https:' ? '; Secure' : '')
    if (a === 'identify')
      return json({ legacy: users.some((x) => !x.email && !x.disabled), signedIn: !!u })
    if (a === 'logout') {
      db.sessions = db.sessions.filter((s) => s.key !== key)
      if (session && !(await write())) return bad('Please try signing out again.')
      cookie = 'cozy_portfolio=; Max-Age=0' + attrs
      return json({ login: true })
    }
    if (['setup', 'invite', 'reset', 'toggle', 'hide'].includes(a))
      return bad('This action is unavailable.')
    if (a === 'forgot' || a === 'recover') {
      const email = emailKey(d?.email)
      if (!validEmail(email)) return bad('Enter a valid email address.')
      const account = users.find((x) => x.email === email && x.verified && !x.disabled)
      if (a === 'forgot')
        return json(await challenge(sendCode, email, 'reset', undefined, !!account))
      if (!valid({ password: d.password, name: 'reset' }))
        return bad('Use 10 to 256 characters for your new password.')
      if (!d.code) return bad('Enter your reset code.')
      const result = await challenge(sendCode, email, 'reset', d.code, !!account)
      if (result) return bad('Invalid or expired code. Check your email or request a new code.')
      account.salt = uuid()
      account.pass = await hash(d.password, account.salt)
      db.sessions = db.sessions.filter((x) => x.uid !== account.uid)
      if (!(await write())) return bad('Please request a fresh code and try again.')
      return json({ changed: true })
    }
    if (['register', 'login', 'linkEmail'].includes(a)) {
      const email = emailKey(d?.email)
      if (!validEmail(email)) return bad('Enter a valid email address.')
      const linking = a === 'linkEmail'
      const login = linking ? 'legacy:' + nameKey(d.name).slice(0, 256) : email
      for (const [k, v] of attempts) if (v.until <= now) attempts.delete(k)
      const limit = attempts.get(login) || { count: 0, until: now + 60000 }
      attempts.set(login, limit)
      if (++limit.count > 6) return bad('Too many attempts. Try again in a minute.')
      const existing = users.find((x) => emailKey(x.email) === email)
      if (a === 'register') {
        if (!valid(d) || d.name.trim().length > 80)
          return bad('Enter a display name and a password with 10 to 256 characters.')
        if (existing) return bad('This email is already in use. Try signing in.')
        const result = await challenge(sendCode, email, 'register', d.code)
        if (result) return json(result)
        u = await member(d)
        u.verified = true
        users.push(u)
      } else {
        u = linking
          ? users.find((x) => !x.email && x.loginName && nameKey(x.loginName) === nameKey(d.name))
          : existing
        const candidate = await hash(String(d?.password || '').slice(0, 257), u?.salt || uuid())
        if (!u || u.disabled || !equal(candidate, u.pass))
          return bad(
            linking
              ? 'Check your previous sign-in name and password.'
              : 'Check your email and password.',
          )
        if (linking) {
          if (existing) return bad('This email is already in use.')
        }
        if (linking || !u.verified) {
          const result = await challenge(sendCode, email, a + ':' + u.uid, d.code)
          if (result) return json(result)
          u.verified = true
          u.email = email
          db.sessions = db.sessions.filter((x) => x.uid !== u.uid)
        }
      }
      attempts.delete(login)
      const fresh = uuid(),
        seconds = d.remember === true ? 2592000 : 43200
      db.sessions = db.sessions.filter((s) => s.key !== key)
      db.sessions.push({ uid: u.uid, key: await digest(fresh), until: now + seconds * 1000 })
      if (!(await write())) return bad('Another update arrived. Refresh and retry.')
      cookie =
        'cozy_portfolio=' + fresh + attrs + (d.remember === true ? '; Max-Age=' + seconds : '')
      return json({ signedIn: true })
    }
    if (!u) return json({ login: true, legacy: users.some((x) => !x.email && !x.disabled) })
    const uid = u.uid
    // Resolve legacy reviews once, before any profile or membership changes.
    let upgradeReviews = false
    for (const recipe of rs)
      for (const review of recipe.reviews) {
        if (review.reviewId) continue
        const matches = users.filter(
          (x) =>
            nameKey(x.name) === nameKey(review.name) ||
            nameKey(x.loginName) === nameKey(review.name),
        )
        const author = matches.length === 1 ? matches[0] : null
        review.authorId =
          author &&
          author.name === review.name &&
          nameKey(author.loginName) === nameKey(review.name)
            ? author.uid
            : null
        review.reviewId = uuid()
        upgradeReviews = true
      }
    u.personal ??= { list: [], notes: {}, collections: { Favorites: [] }, plan: {}, log: [] }
    u.news ??= []
    const upgradePosts = u.news.some((post) => !post.postId)
    if (upgradePosts) for (const post of u.news) post.postId ??= uuid()
    const own = r && r.owner === uid,
      notify = (kind, reviewId) => {
        if (r.private || r.hidden) return
        const post = {
          postId: uuid(),
          reviewId,
          read: false,
          kind,
          actor: u.name,
          title: r.versions.at(-1).title,
          id: r.id,
          at: Date.now(),
        }
        for (const recipient of users)
          if (recipient !== u) recipient.news = [post, ...(recipient.news || [])].slice(0, 60)
      }
    // A copied URL alone cannot republish a private image.
    const attachable = (photo) =>
      !photo || (typeof photo === 'string' && (u.uploads?.includes(photo) || canSeePhoto(photo)))
    if (
      (a === 'profile' && !attachable(d?.avatar)) ||
      (['save', 'review'].includes(a) && !attachable(d?.photo)) ||
      (a === 'save' &&
        Array.isArray(d?.instructions) &&
        d.instructions.some((x) => !attachable(x?.photo)))
    )
      return bad('Choose a photo you can access.')
    if (a === 'profile') {
      if (!cleanName(d?.name)) return bad('Enter a display name.')
      if (typeof d.bio !== 'string' || d.bio.length > 240)
        return bad('Use up to 240 characters for your biography.')
      if (
        d.avatar !== '' &&
        (typeof d.avatar !== 'string' || !/^\/media\/[a-f0-9]{64}(-jpg)?$/.test(d.avatar))
      )
        return bad('Choose a profile picture.')
      u.name = d.name.trim()
      u.bio = d.bio.trim()
      u.avatar = d.avatar
    }
    if (a === 'name') {
      if (!cleanName(d)) return bad('Enter a display name.')
      u.name = d.trim()
    }
    if (a === 'markRead' || a === 'clearPosts') {
      if (!Array.isArray(d)) return bad('Select notifications first.')
      const ids = new Set(d)
      if (a === 'clearPosts') u.news = u.news.filter((post) => !ids.has(post.postId))
      else for (const post of u.news) if (ids.has(post.postId)) post.read = true
    }
    // A stale basket or meal plan must never put removed ingredients back.
    if (a === 'personal')
      u.personal = {
        ...d,
        cooked: u.personal.cooked || {},
        list: u.personal.list ?? [],
        notes: d.notes ?? u.personal.notes ?? {},
        pantry: u.personal.pantry ?? [],
      }
    if (a === 'basket') {
      const old = u.personal.list ?? []
      if (
        !Array.isArray(d?.list) ||
        d.list.some((x) => typeof x?.item !== 'string' || !x.item.trim())
      )
        return bad('Enter a product.')
      if (JSON.stringify(old) !== JSON.stringify(d.before))
        return bad('Your basket changed. Refresh and try again.')
      const pantry = (u.personal.pantry ??= [])
      // Toggling and editing keep row positions. Clearing purchases keeps pantry stock.
      if (old.length === d.list.length)
        d.list.forEach((row, i) => {
          const prev = old[i],
            name = groceryParts(row).item
          if (!!prev.done === !!row.done && groceryParts(prev).item === name) return
          const linked = prev.stockId ? pantry.findIndex((x) => x.stockId === prev.stockId) : -1
          if (linked >= 0) pantry.splice(linked, 1)
          delete row.stockId
          if (row.done && !pantry.some((x) => productKey(x.name) === productKey(name))) {
            row.stockId = uuid()
            pantry.push({ name, group: 'Other', stockId: row.stockId })
          }
        })
      u.personal.list = d.list
    }
    if (a === 'removeStock') {
      if (typeof d?.name !== 'string' || typeof d.group !== 'string')
        return bad('Choose an ingredient to remove.')
      u.personal.pantry = (u.personal.pantry ?? []).filter(
        (x) => x.name !== d.name || x.group !== d.group,
      )
    }
    if (a === 'addStock') {
      if (
        !Array.isArray(d) ||
        d.some((x) => typeof x?.name !== 'string' || !x.name.trim() || typeof x.group !== 'string')
      )
        return bad('Enter ingredient names.')
      const pantry = (u.personal.pantry ??= [])
      const names = new Set(pantry.map((x) => x.name.toLowerCase()))
      for (const { name, group } of d) {
        const key = name.trim().toLowerCase()
        if (names.has(key)) continue
        names.add(key)
        pantry.push({ name: name.trim(), group })
      }
    }
    if (a === 'cooked') {
      if (!r || r.hidden) return bad('Recipe unavailable.')
      ;(u.personal.cooked ??= {})[id] = now
    }
    if (a === 'note') {
      const notes = (u.personal.notes ??= {})
      if (typeof id !== 'string' || (!r && !Object.hasOwn(notes, id)))
        return bad('Recipe unavailable.')
      if (d === null) delete notes[id]
      else if (typeof d === 'string' && d.trim()) notes[id] = d
      else return bad('Write a note before saving.')
    }
    if (a === 'upload') {
      let bytes = Uint8Array.from(atob(d), (c) => c.charCodeAt(0))
      if (bytes.length > 450000) return bad('Choose a smaller image.')
      const jpeg = bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
      const webp =
        String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF' &&
        String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP'
      if (!jpeg && !webp) return bad('Unsupported photo format. Try a JPEG or PNG image.')
      let key =
        '/media/' +
        (await crypto.subtle
          .digest('SHA-256', bytes)
          .then((v) =>
            Array.from(new Uint8Array(v), (x) => x.toString(16).padStart(2, '0')).join(''),
          ))
      if (jpeg) key += '-jpg'
      await b.put(key, bytes)
      u.uploads = [key, ...(u.uploads || []).filter((x) => x !== key)].slice(0, 100)
      if (!(await write())) return bad('Retry the photo upload.')
      return json({ key })
    }
    if (a === 'save') {
      let cuisine = cuisineName(d.cuisine)
      if (cuisine === null) {
        // Keep older labels only on the same recipe, including version restores.
        if (
          typeof d.cuisine !== 'string' ||
          !id ||
          !own ||
          !versionsFor(r).some((v) => v.cuisine === d.cuisine)
        )
          return bad('Choose a cuisine from the list or leave it blank.')
        cuisine = d.cuisine
      }
      const privacy = d.private === undefined ? !!r?.private : d.private === true
      if (id && r && r.owner !== uid && privacy !== !!r.private)
        return bad('Only the owner can change privacy.')
      let v = {
        ...d,
        private: privacy,
        cuisine,
        by: u.name,
        date: Date.now(),
      }
      delete v.base
      if (id) {
        if (!own) return bad('Editing restricted')
        r.private = privacy
        if (privacy)
          for (const user of users)
            if (user.news) user.news = user.news.filter((post) => post.id !== id)
        r.versions.push(v)
        notify('updated')
      } else {
        let base = rs.find((x) => x.id === d.base && !x.hidden && visible(x))
        if (d.base && !base) return bad('Source unavailable.')
        r = {
          id: uuid(),
          creator: base?.creator || u.name,
          owner: uid,
          base: base?.private ? undefined : base?.id,
          private: privacy,
          versions: [v],
          reviews: [],
        }
        rs.unshift(r)
        notify(base ? 'customized' : 'added')
      }
    }
    if (a === 'review') {
      if (!r || r.hidden) return bad('Recipe unavailable.')
      if (!/^[1-5]$/.test(String(d?.rating)) || typeof d.text !== 'string' || !d.text.trim())
        return bad('Choose 1 to 5 stars and write a review.')
      const reviewId = uuid()
      r.reviews.unshift({
        reviewId,
        authorId: uid,
        private: !!r.private,
        name: u.name,
        version: r.versions.length,
        rating: Number(d.rating),
        text: d.text.trim(),
        photo: d.photo || '',
      })
      notify('reviewed', reviewId)
    }
    if (a === 'deleteReview') {
      const index = r?.reviews.findIndex((x) => x.reviewId === d && x.authorId === uid) ?? -1
      if (index < 0) return bad('Only the author can delete this review.')
      r.reviews.splice(index, 1)
      for (const user of users)
        if (user.news) user.news = user.news.filter((post) => post.reviewId !== d)
    }
    if (a === 'deleteRecipe') {
      if (!r || r.owner !== uid) return bad('Only the recipe owner can delete it.')
      rs.splice(rs.indexOf(r), 1)
      for (const user of users) {
        user.news = user.news?.filter((item) => item.id !== id)
        const personal = user.personal
        if (!personal) continue
        if (personal.cooked) delete personal.cooked[id]
        if (personal.notes) delete personal.notes[id]
        for (const [name, ids] of Object.entries(personal.collections || {})) {
          if (Array.isArray(ids)) personal.collections[name] = ids.filter((value) => value !== id)
        }
        for (const [date, meals] of Object.entries(personal.plan || {})) {
          if (Array.isArray(meals)) personal.plan[date] = meals.filter((meal) => meal.id !== id)
        }
      }
    }
    if ((a !== 'open' || upgradePosts || upgradeReviews) && !(await write()))
      return bad('Another update arrived. Refresh and retry.')
    return json({
      uid,
      avatar: u.avatar || '',
      bio: u.bio || '',
      chefs: popularChefs(users, rs),
      name: u.name,
      email: u.email,
      news: u.news,
      p: u.personal,
      recipes: rs
        .filter((x) => x.owner !== 'seed' && visible(x))
        .map(({ owner, ...x }) => ({
          ...x,
          versions: versionsFor({ ...x, owner }),
          mine: owner === uid,
          reviews: reviewsFor({ ...x, owner }).map(({ authorId, ...review }) => ({
            ...review,
            mine: authorId === uid,
          })),
        })),
    })
  },
}
