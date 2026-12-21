// Keep the automatic shelf separate from user-named collections.
const MY_RECIPES = Symbol('My Recipes')
function shelfIds(folder) {
  if (folder && folder !== MY_RECIPES) return new Set(P.collections[folder])
  const ids = new Set(R.filter((r) => r.mine && !r.hidden).map((r) => r.id))
  if (!folder) for (const list of Object.values(P.collections)) for (const id of list) ids.add(id)
  return ids
}
function folderName(name) {
  return name.trim().toLowerCase() === 'my recipes' ? name + ' (custom)' : name
}
function shelfFolders() {
  const folders = [
    [MY_RECIPES, 'My Recipes', shelfIds(MY_RECIPES).size],
    ...Object.entries(P.collections).map(([name, ids]) => [name, folderName(name), ids.length]),
  ]
  const options = folders
    .map(([key, label, count], i) => {
      const action =
        collection === key
          ? "collection=''"
          : i === 0
            ? 'collection=MY_RECIPES'
            : 'collection=Object.keys(P.collections)[' + (i - 1) + ']'
      return B(
        label + ' (' + count + ')',
        action + ';render()',
        'folder',
        collection === key ? 'mint' : '',
      ).replace('<button', '<button aria-pressed="' + (collection === key) + '"')
    })
    .join('')
  const action = (label, fn, icon) =>
    B(label, fn, icon).replace('<button', '<button title="' + label + '"')
  return panel(
    '<div class="shelfBar"><div class="shelfOptions">' +
      options +
      '</div>' +
      action('New collection', 'newCollection()', 'plus') +
      (customFolder() ? action('Edit collection', 'editCollection()', 'pencil') : '') +
      '</div>',
  )
}

function favorite(id, k = 'Favorites') {
  let a = P.collections[k],
    i = a.indexOf(id)
  if (i < 0) a.push(id)
  else a.splice(i, 1)
  save(i < 0 ? 'Saved to ' + k : 'Removed from ' + k)
}

function collect(id) {
  pop(
    '<h2>My Recipe Shelf</h2>' +
      Object.entries(P.collections)
        .map(
          ([k, a], i) =>
            '<label><input type=checkbox ' +
            (a.includes(id) ? 'checked' : '') +
            ' onchange="favorite(\'' +
            id +
            "',Object.keys(P.collections)[" +
            i +
            '])"> ' +
            E(folderName(k)) +
            '</label>',
        )
        .join('') +
      B('New collection', "newCollection('" + id + "')", 'plus'),
  )
}
function customFolder() {
  return (
    typeof collection === 'string' &&
    collection &&
    collection !== 'Favorites' &&
    Object.hasOwn(P.collections, collection)
  )
}
function validFolder(name, old) {
  if (old && name === old) return true
  const key = name.toLowerCase()
  return (
    name &&
    key !== 'my recipes' &&
    !(name in Object.prototype) &&
    !Object.keys(P.collections).some((k) => k !== old && k.trim().toLowerCase() === key)
  )
}
function newCollection(id = '') {
  pop(
    '<h2>New collection</h2>' +
      form(F('name', 'Collection name'), 'Create', '(d,f)=>storeFolder(f,false)'),
  )
  D.querySelector('form').dataset.recipe = id
}
function editCollection() {
  if (!customFolder()) return
  const selected = shelfIds(collection)
  const list = R.filter((r) => !r.hidden)
    .map(
      (r) =>
        '<label><input type="checkbox" name="recipe" value="' +
        E(r.id) +
        '" ' +
        (selected.has(r.id) ? 'checked' : '') +
        '> ' +
        E(V(r).title) +
        ' <small>· ' +
        E(V(r).by || r.creator) +
        '</small></label>',
    )
    .join('')
  pop(
    '<h2>Edit collection</h2><form onsubmit="event.preventDefault();storeFolder(this,true)">' +
      F('name', 'Collection name', collection) +
      '<h3>Recipes</h3><div class="folderList">' +
      (list || 'No recipes yet.') +
      '</div>' +
      '<div class="folderActions"><button type="submit" class="primary">Save changes</button>' +
      B('Delete collection', 'confirmFolder(this)', 'trash-2', 'danger') +
      '</div></form>',
  )
}
function confirmFolder(btn) {
  btn.hidden = true
  btn.parentElement.insertAdjacentHTML(
    'afterend',
    '<section class="folderConfirm"><h3>Delete “' +
      E(collection) +
      '”?</h3><p>All recipes will stay in Our Cookbook and your other collections.</p>' +
      row(
        B('Cancel', 'cancelFolderDelete(this)') +
          B('Yes, delete collection', 'removeFolder()', '', 'danger'),
      ) +
      '</section>',
  )
  D.querySelector('.folderConfirm button').focus()
}
function cancelFolderDelete(btn) {
  const box = btn.closest('section'),
    trigger = box.previousElementSibling.querySelector('.danger')
  box.remove()
  trigger.hidden = false
  trigger.focus()
}
function removeFolder() {
  if (!customFolder()) return
  const next = { ...P.collections }
  delete next[collection]
  return persistFolders(next, '', 'Collection deleted')
}
function storeFolder(form, editing) {
  if (editing && !customFolder()) return
  const name = form.elements.namedItem('name').value.trim()
  if (!validFolder(name, editing ? collection : null))
    return toast('Choose a different collection name')
  const next = { ...P.collections }
  if (editing) {
    const checked = new Set(new FormData(form).getAll('recipe'))
    const visible = new Set(R.filter((r) => !r.hidden).map((r) => r.id))
    for (const id of next[collection]) if (!visible.has(id)) checked.add(id)
    delete next[collection]
    next[name] = [...checked]
  } else next[name] = idList(form.dataset.recipe)
  return persistFolders(
    next,
    editing ? name : collection,
    editing ? 'Collection updated' : 'Collection created',
  )
}
async function persistFolders(collections, selected, message) {
  const controls = D.querySelectorAll('button')
  controls.forEach((b) => (b.disabled = true))
  try {
    await api('personal', { ...P, collections, notes: undefined })
    if (!P) return
    collection = selected
    D.close()
    render()
    toast(message)
  } catch {
    controls.forEach((b) => (b.disabled = false))
  }
}
function idList(id) {
  return id ? [id] : []
}
