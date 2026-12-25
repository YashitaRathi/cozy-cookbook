let S,
  P,
  R,
  page = 0,
  q = '',
  filter = {},
  week = 0,
  collection = '',
  timer
const $ = (s) => document.querySelector(s),
  M = $('main'),
  D = $('dialog'),
  E = (s) =>
    String(s ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('"', '&quot;'),
  I = (x) => icons[x] || '',
  B = (label, fn, icon = '', cls = '', accessibleName = label || icon) =>
    '<button type=button class="' +
    cls +
    '" onclick="' +
    E(fn) +
    '" aria-label="' +
    E(accessibleName) +
    '">' +
    I(icon) +
    E(label) +
    '</button>',
  row = (x) => '<div class="row wrap">' + x + '</div>',
  panel = (x) => '<div class=panel>' + x + '</div>',
  V = (r) => r.versions.at(-1),
  find = (id) => R.find((x) => x.id === id),
  lines = (x) =>
    x
      .split('\n')
      .map((y) => y.trim())
      .filter(Boolean),
  F = (k, l, v = '', type = 'text') =>
    '<label>' +
    l +
    '<input name="' +
    k +
    '" type="' +
    type +
    '" value="' +
    E(v) +
    '" ' +
    (type === 'number' ? 'min=0 step=any' : '') +
    ' required></label>',
  T = (k, l, v = '', req = true) =>
    '<label>' +
    l +
    '<textarea name="' +
    k +
    '" ' +
    (req ? 'required' : '') +
    '>' +
    E(v) +
    '</textarea></label>',
  form = (body, label, fn, secondary = '') =>
    '<form onsubmit="event.preventDefault();(' +
    E(fn) +
    ')(Object.fromEntries(new FormData(this)),this)">' +
    body +
    formActions(label, secondary) +
    '</form>'
function sel(name, values, current, { required = false, any = false } = {}) {
  const options = values.map(
    (value) => `<option${value === current ? ' selected' : ''}>${E(value)}</option>`,
  )
  if (required && !values.includes(current)) {
    options.unshift('<option disabled selected value="">Choose…</option>')
  } else if (any) {
    options.unshift('<option value="">Any</option>')
  }
  return `<select name="${E(name)}"${required ? ' required' : ''}>${options.join('')}</select>`
}

function formActions(label, secondary) {
  const submit = '<button class=primary>' + label + '</button>'
  return secondary ? '<div class="pairedActions">' + submit + secondary + '</div>' : submit
}
function pop(x, recipe = false) {
  D.closedBy = recipe ? 'any' : 'closerequest'
  if (!D.open) {
    const opener = document.activeElement?.closest('article[data-recipe]')
    const id = opener?.dataset.recipe
    D.onclose = () => {
      // Saving a note or review rebuilds the grid while the dialog is open.
      if (
        !D.open &&
        id &&
        !opener.isConnected &&
        (D.contains(document.activeElement) || document.activeElement === document.body)
      )
        ($('article[data-recipe="' + id + '"] .openRecipe') || $('.search input'))?.focus()
    }
  }
  D.innerHTML = B('', 'D.close()', 'x', 'close', recipe ? 'Close recipe' : 'Close dialog') + x
  const heading = D.querySelector('h2')
  if (heading) {
    heading.id ||= 'dialogHeading'
    D.setAttribute('aria-labelledby', heading.id)
  } else D.removeAttribute('aria-labelledby')
  if (!D.open) D.showModal()
  D.querySelector('.close').focus({ preventScroll: true })
  D.scrollTop = 0
}
// Fallback for browsers without native dialog light dismissal.
if (!('closedBy' in D)) {
  let outsideStart = false
  const outside = (e) => {
    if (e.target !== D || D.closedBy !== 'any') return false
    const rect = D.getBoundingClientRect()
    return (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    )
  }
  D.onpointerdown = (e) => {
    outsideStart = outside(e)
  }
  D.onclick = (e) => {
    if (outsideStart && outside(e)) D.close()
    outsideStart = false
  }
}
function toast(x) {
  $('#toast')?.remove()
  let t = document.createElement('div')
  t.id = 'toast'
  t.setAttribute('role', 'status')
  t.textContent = x
  ;(cooking?.box || (D.open ? D : document.body)).append(t)
  setTimeout(() => t.remove(), 2600)
}
async function request(action, data, id) {
  let s = await fetch('/api', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, data, id }),
  })
    .then((x) => x.json())
    .catch(() => ({ error: 'Connection failed. Try again.' }))
  return s
}
async function api(action, data, id) {
  let s = await request(action, data, id)
  if (s.error) {
    toast(s.error)
    throw Error(s.error)
  }
  if (s.key) return s.key
  if (s.login) {
    await clearOffline()
    welcome(s, 'Please sign in again.')
    return
  }
  S = s
  P = s.p
  R = s.recipes
  const favorite = document.activeElement?.closest('.grid .mark')
  const card = favorite?.closest('article')
  const next = card?.nextElementSibling || card?.previousElementSibling
  render()
  if (card) {
    const mark = (el) => el && $('article[data-recipe="' + el.dataset.recipe + '"] .mark')
    ;(mark(card) || mark(next) || $('.search input'))?.focus()
  }
}
async function save(msg) {
  await api('personal', { ...P, notes: undefined })
  if (msg) toast(msg)
}

function themePicker() {
  const mode = document.documentElement.dataset.preference
  const choices = [
    ['system', 'System'],
    ['light', 'Light'],
    ['dark', 'Dark'],
    ['meadow', 'Meadow'],
    ['candy', 'Candy'],
  ].map(
    ([value, label]) =>
      `<button type="button" data-theme-choice="${value}" aria-pressed="${mode === value}" onclick="chooseTheme(this.dataset.themeChoice)">${label}</button>`,
  )
  return (
    '<div class="themePicker" role="group" aria-label="Appearance">' + choices.join('') + '</div>'
  )
}
