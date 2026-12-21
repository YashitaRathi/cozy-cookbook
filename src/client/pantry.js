const pantryGroups = ['Spices', 'Vegetables', 'Fruits', 'Grains & pulses', 'Dairy & eggs', 'Other']
function stock() {
  return P.pantry || []
}
function stockedNames(items = stock().map((x) => x.name)) {
  return new Set(items.map(ingredientKey).filter(Boolean))
}
function pantryLink() {
  return B('My pantry', 'go(6)', 'leaf', 'mint')
}
function pantryPage() {
  const groups = pantryGroups
    .map((group) => {
      const chips = stock()
        .map((x, i) =>
          x.group === group
            ? `<span class="stockItem">${E(x.name)}
     <button type="button" class="plain" aria-label="Remove ${E(x.name)}" onclick="saveStock('removeStock',stock()[${i}])">${I('x')}</button></span>`
            : '',
        )
        .join('')
      return chips
        ? `<section class="panel stockGroup"><h2>${group}</h2><div>${chips}</div></section>`
        : ''
    })
    .join('')
  M.innerHTML = `<div class="basketPage pantryPage">
   <div class="basketTitle"><h1>My pantry${I('flowers')}</h1>${B('Basket', 'go(2)', 'shopping-basket', 'mint')}</div>
   <form class="panel stockForm" onsubmit="event.preventDefault();addStock(this)">
     <p>Ingredients you keep here are checked off in recipes and skipped when shopping for the week.</p>
     <label>Category${sel('group', pantryGroups)}</label>
     <label>Ingredients, separated by commas<input name="names" required placeholder="Enter ingredient names" autocomplete="off"></label>
     <button class="primary">${I('plus')}Add to pantry</button>
   </form>
   ${groups || `<section class="panel basketEmpty">${I('meadow')}<h2>Your pantry is empty</h2><p>Start with a few things you already have at home.</p></section>`}
 </div>`
}
function addStock(form) {
  const names = stockedNames(),
    items = []
  for (const raw of form.elements.names.value.split(',')) {
    const name = raw.trim(),
      key = ingredientKey(name)
    if (!key || names.has(key)) continue
    items.push({ name, group: form.elements.group.value })
    names.add(key)
  }
  if (!items.length) return toast('Enter a new ingredient to add.')
  return saveStock('addStock', items)
}
async function saveStock(action, data) {
  const form = $('.stockForm'),
    group = form.elements.group.value,
    draft = form.elements.names.value
  const controls = M.querySelectorAll('.pantryPage button,.stockForm input,.stockForm select')
  controls.forEach((el) => (el.disabled = true))
  try {
    await api(action, data)
    const next = $('.stockForm')
    if (!next) return
    next.elements.group.value = group
    if (action === 'addStock') next.elements.names.focus()
    else {
      next.elements.names.value = draft
      toast(data.name + ' removed from your pantry.')
    }
  } catch {
    controls.forEach((el) => (el.disabled = false))
  }
}
function ingredientRows(v) {
  const names = stockedNames()
  return recipeParts(v)
    .map((x) => {
      if (x.section) return '<h4>' + E(x.text) + '</h4>'
      const available = names.has(ingredientKey(x.text))
      return `<label><input type="checkbox" class="ingredientCheck" ${x.optional ? 'data-optional' : ''} value="${E(x.text)}" ${available ? 'checked' : ''}> ${E(x.text)}${optionalLabel(x)}${available ? '<small class="stockTag">In pantry</small>' : ''}</label>`
    })
    .join('')
}
function pantry() {
  pop(
    '<h2>What can I cook?</h2>' +
      form(
        F(
          'items',
          'Ingredients you have, separated by commas',
          stock()
            .map((x) => x.name)
            .join(', '),
        ) +
          '<label>Method' +
          sel('method', ['Any', ...cookingMethods]) +
          '</label>',
        'Find recipes',
        'match',
        pantryLink(),
      ) +
      '<div id=matches></div>',
  )
}
function match(d) {
  let items = stockedNames(d.items.split(','))
  $('#matches').innerHTML =
    R.filter(
      (r) => !r.hidden && (!d.method || d.method === 'Any' || recipeMethod(V(r)) === d.method),
    )
      .map((r) => {
        let a = requiredIngredients(V(r)),
          m = a.filter((x) => !items.has(ingredientKey(x)))
        return [
          m.length / Math.max(1, a.length),
          panel(
            link(r) +
              (m.length
                ? m.length + (m.length === 1 ? ' ingredient missing' : ' ingredients missing')
                : 'No required ingredients missing'),
          ),
        ]
      })
      .filter((x) => x[0] < 1)
      .sort((a, b) => a[0] - b[0])
      .map((x) => x[1])
      .join('') || 'No matches.'
}
function link(r) {
  return B(V(r).title, "detail('" + r.id + "')", 'book-open', 'plain')
}
