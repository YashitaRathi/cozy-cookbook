function addUnchecked() {
  const items = Array.from(
    D.querySelectorAll('.ingredientCheck:not(:checked):not([data-optional])'),
    (box) => box.value,
  )
  if (!items.length) return toast('No unchecked required ingredients to add.')
  return addItems(items)
}
function newGroceries(items) {
  const seen = new Set(P.list.filter((x) => !x.done).map((x) => productKey(groceryParts(x).item)))
  return items
    .map((item) => groceryParts({ item }))
    .filter((x) => {
      const key = productKey(x.item)
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
}
async function addItems(items) {
  const fresh = newGroceries(items)
  if (!fresh.length) return toast('Already on your list. Quantities unchanged.')
  await api('basket', { before: P.list, list: [...P.list, ...fresh] })
  toast(
    fresh.length === items.length
      ? 'Ingredients added'
      : 'Added new items. Existing quantities kept.',
  )
}
function basketGroup(done, items) {
  const title = done ? 'In my basket' : 'To buy'
  const rows = items
    .map(
      ({ x, i }) => `
   <div class="grocery">
     <label><input type="checkbox" ${done ? 'checked' : ''} onchange="checkGrocery(${i},this.checked)">
       <span>${E(x.item)}</span><b>${E(x.quantity)}</b>
     </label>
     <button class="plain" aria-label="Edit ${E(x.item)}" onclick="editGrocery(${i})">${I('pencil')}</button>
   </div>`,
    )
    .join('')
  const clear = done ? B('Clear checked', 'clearBasketChecks()', 'trash-2', 'plain') : ''
  return `<section class="panel groceries ${done ? 'packed' : ''}">
   <div class="groceryHead"><h2>${I(done ? 'shopping-basket' : 'leaf')}${title} <small>${items.length}</small></h2>${clear}</div>
   ${rows || '<p>All picked up! Your shopping list is complete.</p>'}
 </section>`
}
function shopping() {
  const pending = [],
    packed = []
  P.list.forEach((x, i) => (x.done ? packed : pending).push({ x: groceryParts(x), i }))
  const total = P.list.length
  const progress = total
    ? `<div class="basketProgress" role="status">${packed.length} of ${total} checked
   <div><span style="width:${(100 * packed.length) / total}%"></span></div></div>`
    : ''
  const empty = `<section class="panel basketEmpty">${I('meadow')}<h2>Your basket is empty</h2>
   <p>Add something above or pick ingredients from a recipe.</p>${B('Browse recipes', 'go(0)', 'cookbook', 'mint')}</section>`
  M.innerHTML = `<div class="basketPage">
   <div class="basketTitle"><h1>Basket${I('flowers')}</h1>${pantryLink()}</div>
   <form class="panel basketAdd" onsubmit="event.preventDefault();addGrocery(this)">
     <label>Product<input name="item" placeholder="e.g. Milk" required autocomplete="off"></label>
     <label>Quantity<input name="quantity" placeholder="1" autocomplete="off"></label>
     <button class="primary">${I('plus')}Add item</button>
   </form>
   ${progress}
   ${total ? basketGroup(false, pending) : empty}
   ${packed.length ? basketGroup(true, packed) : ''}
 </div>`
}
async function saveBasket(list, focusAdd = false) {
  const form = $('.basketAdd'),
    draft = new FormData(form)
  const controls = [
    ...M.querySelectorAll('.basketPage button,.basketPage input'),
    ...D.querySelectorAll('button,input'),
  ]
  controls.forEach((el) => (el.disabled = true))
  try {
    await api('basket', { before: P.list, list })
    if (D.querySelector('.groceryEdit')) D.close()
    const field = $('.basketAdd input')
    if (!field) return
    if (focusAdd) field.focus()
    else for (const [key, value] of draft) field.form.elements.namedItem(key).value = value
  } catch {
    controls.forEach((el) => (el.disabled = false))
    M.querySelectorAll('.grocery input').forEach(
      (el) => (el.checked = el.closest('.packed') !== null),
    )
  }
}
function groceryInput(form, index = -1) {
  const item = form.elements.namedItem('item').value.trim()
  const quantity = form.elements.quantity.value.trim()
  if (!item) return void toast('Enter a product first.')
  const row = quantity ? { item, quantity } : groceryParts({ item })
  if (
    !P.list[index]?.done &&
    P.list.some(
      (x, i) => i !== index && !x.done && productKey(groceryParts(x).item) === productKey(row.item),
    )
  ) {
    return void toast('Already on your list. Use the pencil to change its quantity.')
  }
  return row
}
function addGrocery(form) {
  const row = groceryInput(form)
  if (row) return saveBasket([...P.list, row], true)
}
function checkGrocery(index, done) {
  return saveBasket(P.list.map((x, i) => (i === index ? { ...x, done } : x)))
}
function clearBasketChecks() {
  return saveBasket(P.list.filter((x) => !x.done))
}
function editGrocery(index) {
  const row = groceryParts(P.list[index])
  pop(`<h2>Edit item</h2><form class="groceryEdit" onsubmit="event.preventDefault();updateGrocery(this,${index})">
   ${F('item', 'Product', row.item)}${F('quantity', 'Quantity', row.quantity)}
   ${formActions('Save changes', B('Remove item', 'saveBasket(P.list.filter((_,i)=>i!==' + index + '))', 'trash-2'))}
 </form>`)
}
function updateGrocery(form, index) {
  const row = groceryInput(form, index)
  if (row) return saveBasket(P.list.map((x, i) => (i === index ? { ...x, ...row, count: 1 } : x)))
}
