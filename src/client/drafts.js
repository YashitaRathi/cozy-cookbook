// Keep unfinished text and File objects in the browser, keyed by account and draft.
let draftDatabase
function draftStore(mode, operation) {
  draftDatabase ??= new Promise((resolve, reject) => {
    const request = indexedDB.open('cozy-recipe-drafts', 1)
    request.onupgradeneeded = () => {
      request.result
        .createObjectStore('recipes', { keyPath: ['uid', 'key'] })
        .createIndex('account', 'uid')
    }
    request.onerror = () => reject(request.error)
    request.onsuccess = () => resolve(request.result)
  })
  return draftDatabase.then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction('recipes', mode)
        const request = operation(tx.objectStore('recipes'))
        tx.oncomplete = () => resolve(request.result)
        tx.onabort = () => reject(tx.error)
      }),
  )
}

function draftFields(form) {
  const data = Object.fromEntries(new FormData(form))
  data.private = data.visibility === 'Only me'
  data.veg = data.veg ? data.veg === 'Veg' : undefined
  data.time = Number(data.prep) + Number(data.cook)
  const rows = (selector) => Array.from(form.querySelectorAll(selector))
  data.parts = rows('#ingredientList .recipeLine').map((line) => ({
    text: line.querySelector('input').value,
    section: line.dataset.kind === 'section',
    optional: !!line.querySelector('.optionalChoice input')?.checked,
  }))
  data.utensils = rows('#utensilList input').map((field) => field.value)
  data.instructions = rows('#stepList .step').map((line) => ({
    text: line.querySelector('textarea').value,
    photo: line.querySelector('.stepPhoto').dataset.photo,
    file: line.querySelector('input').files[0],
  }))
  data.source = D.querySelector('[data-original]')?.textContent
  return data
}

function restoreDraftPhotos(form, data) {
  function restore(input, file, preview) {
    if (!file?.size) return
    const transfer = new DataTransfer()
    transfer.items.add(file)
    input.files = transfer.files
    preview(input)
  }
  restore(form.elements.file, data.file, previewPhoto)
  form
    .querySelectorAll('.stepPhoto input')
    .forEach((input, i) => restore(input, data.instructions[i]?.file, updatePhoto))
}

function bindDraft(id, fork, saved, imported) {
  const form = D.querySelector('.recipeEditor').closest('form')
  const status = D.querySelector('.draftInfo small')
  if (S.demo) {
    status.textContent = 'Local drafts are available with your own account.'
    return
  }
  const uid = S.uid
  const key =
    saved?.key || crypto.randomUUID?.() || crypto.getRandomValues(new Uint32Array(4)).join('-')
  const baseVersion = id ? V(find(id)).date : null
  let photosRestored = true
  if (saved) {
    try {
      restoreDraftPhotos(form, saved.data)
    } catch {
      status.textContent = 'Unable to restore photos here. Please reselect them before saving.'
      photosRestored = false
    }
    if (photosRestored) status.textContent = 'Draft restored on this device.'
    form.dataset.changed = 'true'
    updateTimes(form)
  }
  let revision = 0
  form.draftKey = [uid, key]
  form.saveLocal = async () => {
    if (S?.uid !== uid || !form.draftKey) return false
    if (!photosRestored) {
      const missing =
        (saved.data.file?.size && !form.elements.file.files.length) ||
        saved.data.instructions.some(
          (item, i) => item.file && !form.querySelectorAll('.stepPhoto input')[i]?.files.length,
        )
      if (missing) return false
      photosRestored = true
    }
    const current = ++revision
    try {
      const record = {
        uid,
        key,
        id,
        fork,
        baseVersion,
        updated: Date.now(),
        data: draftFields(form),
      }
      await draftStore('readwrite', (store) => store.put(record))
      if (current === revision) status.textContent = 'Draft saved on this device.'
      return true
    } catch {
      if (current === revision)
        status.textContent = 'Draft not saved. Check browser storage and free space.'
      return false
    }
  }
  form.addEventListener('input', form.saveLocal)
  form.addEventListener('change', form.saveLocal)
  if (imported) form.saveLocal()
}

async function keepDraft(form) {
  if (S.demo) return toast('Local drafts are available with your own account.')
  if (!form.saveLocal || !(await form.saveLocal()))
    return toast('Could not save this draft on this device.')
  if (form.isConnected && D.open) {
    D.close()
    toast('Saved in My Recipe Shelf → Drafts')
  }
}

async function finishDraft(form) {
  if (!form.draftKey) return
  const key = form.draftKey
  form.draftKey = null
  try {
    await draftStore('readwrite', (store) => store.delete(key))
  } catch {
    toast('Recipe saved. Remove the local copy from Drafts.')
  }
}

async function openDrafts() {
  if (S.demo) return toast('Local drafts are available with your own account.')
  const uid = S.uid
  const editor = D.open && D.querySelector('.recipeEditor')?.closest('form')
  if (editor?.dataset?.changed && !(await editor.saveLocal?.()))
    return toast('Save this draft before leaving.')
  try {
    const drafts = await draftStore('readonly', (store) => store.index('account').getAll(uid))
    if (S?.uid !== uid) return
    drafts.sort((a, b) => b.updated - a.updated)
    pop(
      '<h2>Drafts</h2><p>Only on this browser. Clearing site data removes these drafts.</p>' +
        B('Write a recipe', 'edit()', 'plus', 'primary') +
        (drafts
          .map(
            ({ data, updated, id, fork }) => `<section class="panel draftRow">
        <h3>${E(data.title.trim() || 'Untitled recipe')}</h3>
        <small>${id && !fork ? 'Edit' : 'New recipe'} · ${E(new Date(updated).toLocaleString())}</small>
        <div class="pairedActions"><button type="button" class="mint">Resume</button>
        <button type="button" class="danger">Delete draft</button></div></section>`,
          )
          .join('') ||
          '<p>No drafts yet. Start a recipe and your changes will save here automatically.</p>'),
    )
    D.querySelectorAll('.draftRow').forEach((row, i) => {
      const saved = drafts[i]
      const [resume, remove] = row.querySelectorAll('button')
      resume.onclick = () => {
        if (S?.uid !== uid) return
        const original = saved.id && find(saved.id)
        if (saved.id && (!original || (!saved.fork && V(original).date !== saved.baseVersion))) {
          if (
            !confirm(
              'The original recipe changed or is unavailable. Open this draft as a new private recipe?',
            )
          )
            return
          saved.id = ''
          saved.fork = false
          saved.data.private = true
        }
        edit(saved.id, saved.fork, null, saved)
      }
      remove.onclick = async () => {
        if (!confirm('Delete this draft from this device?')) return
        try {
          await draftStore('readwrite', (store) => store.delete([uid, saved.key]))
          if (row.isConnected) openDrafts()
        } catch {
          toast('Could not delete this draft.')
        }
      }
    })
  } catch {
    toast('Draft storage is unavailable in this browser.')
  }
}
