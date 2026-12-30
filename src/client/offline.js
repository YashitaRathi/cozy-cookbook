const shelfCache = 'portfolio-selected-v1'
function snapshotKey(id) {
  return '/saved/' + S.uid + '/' + id
}
async function clearOffline() {
  try {
    localStorage.removeItem('portfolioOffline')
    await caches.delete(shelfCache)
  } catch {}
}
function offerOffline(id) {
  if (S.demo) return toast('Offline saving is available with your own account.')
  pop(
    '<h2>Save offline?</h2><p>Keep a copy of ' +
      E(V(find(id)).title) +
      ' with its photos on this device. Anyone using this browser offline can read it. Only save on a trusted device.</p><p>Open My Recipe Shelf → Offline recipes to manage copies. Saving again updates a copy. Signing out clears this device’s copies.</p>' +
      row(
        B('Save on this device', "saveOffline('" + id + "')", 'bookmark', 'primary') +
          B('Cancel', "detail('" + id + "')"),
      ),
  )
}
async function saveOffline(id) {
  try {
    if (!navigator.serviceWorker || !window.caches)
      return toast('Offline saving needs HTTPS and a supported browser.')
    const r = find(id),
      v = V(r),
      uid = S.uid
    const copy = {
      id,
      private: r.private,
      creator: r.creator,
      versions: [{ ...v, instructions: instructions(v).map((step) => ({ ...step })) }],
      reviews: [],
    }
    await navigator.serviceWorker.register('/sw.js')
    await Promise.race([
      navigator.serviceWorker.ready,
      new Promise((_, reject) => setTimeout(reject, 15000)),
    ])
    for (const part of [V(copy), ...V(copy).instructions]) {
      if (!part.photo) continue
      if (!/^\/media\/[a-f0-9]{64}(-jpg)?$/.test(part.photo)) throw Error()
      const response = await fetch(part.photo)
      if (!response.ok) throw Error()
      const blob = await response.blob()
      part.photo = await new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result)
        reader.onerror = reject
        reader.readAsDataURL(blob)
      })
    }
    if (S?.uid !== uid) return
    const cache = await caches.open(shelfCache)
    const key = snapshotKey(id)
    const old = await cache.match(key)
    if (old) copy.pending = (await old.json()).pending
    await cache.put(key, Response.json(copy))
    localStorage.setItem('portfolioOffline', uid)
    detail(id)
    toast('Saved for offline cooking')
  } catch {
    toast('Could not save this copy. Check your connection and device storage.')
  }
}
async function savedCopies() {
  const cache = await caches.open(shelfCache)
  const keys = (await cache.keys()).filter((req) =>
    new URL(req.url).pathname.startsWith('/saved/' + S.uid + '/'),
  )
  return Promise.all(keys.map(async (req) => (await cache.match(req)).json()))
}
async function offlineShelf() {
  try {
    const copies = await savedCopies()
    if (S.offline) R = copies
    else if (!navigator.onLine && copies.length) return openOffline()
    const body =
      '<h2>Offline recipes</h2><p>Saved on this device</p>' +
      (copies
        .map((r) =>
          panel(
            row(
              B(
                V(r).title,
                (S.offline ? 'offlineDetail' : 'detail') + "('" + r.id + "')",
                'book-open',
                'plain',
              ) + B('Remove', "removeOffline('" + r.id + "')", 'trash-2'),
            ),
          ),
        )
        .join('') || '<p>Choose Save offline on a recipe to keep it here.</p>')
    if (S.offline) {
      D.close()
      M.innerHTML = themePicker() + body + B('Reconnect', 'location.reload()', '', 'primary')
    } else pop(body)
  } catch {
    toast('Offline storage is unavailable.')
  }
}
async function removeOffline(id) {
  await (await caches.open(shelfCache)).delete(snapshotKey(id))
  offlineShelf()
}
async function offlineCooked(r) {
  try {
    r.pending = true
    await (await caches.open(shelfCache)).put(snapshotKey(r.id), Response.json(r))
    P.cooked[r.id] = true
    return true
  } catch {
    toast('Unable to save progress')
    return false
  }
}
async function syncOffline() {
  try {
    const uid = localStorage.getItem('portfolioOffline')
    if (!uid) return
    if (uid !== S.uid) return clearOffline()
    const cache = await caches.open(shelfCache)
    for (const copy of await savedCopies()) {
      if (S?.uid !== uid) return
      const r = find(copy.id)
      if (!r || r.hidden) await cache.delete(snapshotKey(copy.id))
      else if (copy.pending) {
        const result = await request('cooked', null, copy.id)
        if (!result.p) continue
        P.cooked = result.p.cooked
        copy.pending = false
        await cache.put(snapshotKey(copy.id), Response.json(copy))
        render()
      }
    }
  } catch {}
}
async function openOffline() {
  let uid
  try {
    uid = localStorage.getItem('portfolioOffline')
  } catch {}
  if (!uid) return welcome({ error: 'Connect to the internet to open your cookbook.' })
  S = { uid, offline: true }
  P = { cooked: {}, pantry: [] }
  $('header').innerHTML = '<div class="brand">Cozy Cookbook · Offline</div>'
  R = []
  await offlineShelf()
  for (const r of R || []) if (r.pending) P.cooked[r.id] = true
}
function offlineDetail(id) {
  const r = find(id),
    v = V(r)
  pop(
    '<h2>' +
      E(v.title) +
      '</h2>' +
      recipeLabels(r, v) +
      recipeIntro(v) +
      cover(v) +
      recipeTools(r) +
      '<h3>Ingredients · ' +
      E(v.serves) +
      ' servings</h3>' +
      ingredientRows(v) +
      method(v) +
      '<p>' +
      macros(v) +
      '</p>',
    true,
  )
}
function printTitle(title) {
  // The browser adds the PDF extension when saving through the print dialog.
  return (
    String(title || '')
      .replace(/[<>:"/\\|?*\u0000-\u001f]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/\.pdf$/i, '')
      .replace(/[. ]+$/, '') || 'Recipe'
  )
}

function printDish(id) {
  const r = find(id),
    v = V(r)
  const parts = recipeParts(v),
    steps = instructions(v),
    tools = utensilsFor(v)
  const paper = document.createElement('section')
  $('#printedRecipe')?.remove()
  paper.id = 'printedRecipe'
  const times = [
    ['Servings', v.serves],
    ['Prep', v.prep],
    ['Cooking', v.cook],
    ['Total', v.time],
  ]
    .filter(([, value]) => hasValue(value))
    .map(
      ([label, value]) =>
        '<div><dt>' +
        label +
        '</dt><dd>' +
        E(value) +
        (label === 'Servings' ? '' : ' min') +
        '</dd></div>',
    )
    .join('')
  const info = [
    recipeMeal(v),
    v.cuisine,
    typeof v.veg === 'boolean' ? (v.veg ? 'Vegetarian' : 'Non-vegetarian') : '',
    v.meal || v.method ? recipeMethod(v) : '',
  ].filter(Boolean)
  const ingredients = parts
    .map((x) =>
      x.section
        ? '<li class="printGroup"><h3>' + E(x.text) + '</h3></li>'
        : '<li>' + E(x.text) + (x.optional ? ' <em>(optional)</em>' : '') + '</li>',
    )
    .join('')
  const instructionsList = steps
    .map((x, i) => '<li><b>' + (i + 1) + '</b>' + E(x.text) + '</li>')
    .join('')
  const brief =
    tools.length <= 6 &&
    (v.tips || '').length < 180 &&
    parts.length <= 12 &&
    steps.length <= 7 &&
    [...parts, ...steps].reduce((n, x) => n + x.text.length, 0) < 650
  paper.innerHTML = `
    <div class="printHead">
    <div class="imprint">${I('berries')}<span>${I('kitten')} Cozy Cookbook</span>${I('berries')}</div>
    <h1>${E(v.title)}</h1>
    <div class="printBy">From ${E(r.creator)}’s kitchen</div>
    <div class="printInfo">${E(info.join('  ·  '))}</div>
    ${v.description ? '<p>' + E(v.description) + '</p>' : ''}
    ${times ? '<dl>' + times + '</dl>' : ''}</div>
    <div class="${brief ? 'printColumns' : ''}">
    <section><h2>${I('leaf')} Ingredients</h2><ul>${ingredients}</ul>
    ${tools.length ? '<h2>' + I('cooking-pot') + ' Utensils</h2><p>' + tools.map(E).join(' · ') + '</p>' : ''}</section>
    <section><h2>${I('book-open')} Method</h2><ol>${instructionsList}</ol>
    ${v.tips ? '<div class="printTips"><h2>' + I('flowers') + ' Cook’s tips</h2><p>' + E(v.tips) + '</p></div>' : ''}</section></div>
    ${macros(v) ? '<div class="printNutrition"><strong>Per serving</strong> ' + macros(v) + '</div>' : ''}
    <div class="printNotes">${I('meadow')}<h2>${I('pencil')} Kitchen notes</h2><div></div><div></div><div></div></div>`
  document.body.append(paper)
  const previousTitle = document.title
  const filename = printTitle(v.title)
  function finishPrint() {
    paper.remove()
    if (document.title === filename) document.title = previousTitle
    window.removeEventListener('afterprint', finishPrint)
  }
  window.addEventListener('afterprint', finishPrint)
  document.title = filename
  try {
    window.print()
  } catch (error) {
    finishPrint()
    throw error
  }
}
