function noteCard(id, onShelf = false, mode = 'view') {
  const text = P.notes[id] || '',
    saved = !!text.trim(),
    recipe = find(id)
  const title = onShelf
    ? recipe && !recipe.hidden
      ? link(recipe)
      : '<b>Recipe unavailable</b>'
    : ''
  const label = 'Notes to myself · private'
  const cancel = B('Cancel', 'changeNote(this,"view")', '', 'plain')
  let body
  if (mode === 'edit' || !saved) {
    body = form(
      T('note', label, text),
      'Save note',
      '(d,f)=>storeNote(f,d.note)',
      saved ? cancel : '',
    )
  } else {
    const actions =
      mode === 'delete'
        ? '<b>Delete this private note?</b>' +
          row(cancel + B('Delete note', 'storeNote(this,null)', 'trash-2', 'danger'))
        : row(
            B('Edit', 'changeNote(this,"edit")', 'pencil', 'plain') +
              B('Delete', 'changeNote(this,"delete")', 'trash-2', 'plain'),
          )
    body =
      (onShelf ? '' : '<b>' + label + '</b>') +
      '<p class="recipeText">' +
      E(text) +
      '</p>' +
      actions
  }
  return (
    '<section class="privateNote' +
    (saved ? ' sticky' : '') +
    '" data-id="' +
    E(id) +
    '">' +
    title +
    body +
    '</section>'
  )
}
function myNotes() {
  const ids = Object.keys(P.notes).filter((id) => P.notes[id]?.trim())
  pop(
    '<h2>My Notes</h2><p>Only you can see these cooking notes.</p><div class="noteList">' +
      (ids.length
        ? ids.map((id) => noteCard(id, true)).join('')
        : '<p>Open a recipe and save a note under Private notes to see it here.</p>') +
      '</div>',
  )
}
function changeNote(control, mode) {
  const card = control.closest('.privateNote')
  const template = document.createElement('template')
  template.innerHTML = noteCard(card.dataset.id, !!card.closest('.noteList'), mode)
  const next = template.content.firstElementChild
  card.replaceWith(next)
  next.querySelector('textarea,.row button')?.focus({ preventScroll: true })
}
async function storeNote(control, value) {
  const card = control.closest('.privateNote'),
    id = card.dataset.id
  if (value !== null && !value.trim()) return toast('Write a note before saving.')
  const buttons = card.querySelectorAll('button,textarea')
  buttons.forEach((b) => (b.disabled = true))
  try {
    await api('note', value, id)
    if (!P || !card.isConnected || !D.open) return
    if (value === null && card.closest('.noteList')) {
      card.remove()
      if (!D.querySelector('.privateNote')) myNotes()
    } else changeNote(card, 'view')
    toast(value === null ? 'Private note deleted' : 'Private note saved')
  } catch {
    buttons.forEach((b) => (b.disabled = false))
  }
}
