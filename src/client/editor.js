// Older browsers need explicit sizing for wrapped and saved steps.
function fitSteps() {
  D.querySelectorAll('.step textarea').forEach(fitStep)
}
function fitStep(field) {
  field.style.height = 'auto'
  field.style.height = field.scrollHeight + field.offsetHeight - field.clientHeight + 'px'
}
const manualStepSize = window.CSS && !CSS.supports('field-sizing', 'content')
if (manualStepSize) {
  D.addEventListener('input', (e) => {
    if (e.target.matches('.step textarea')) fitStep(e.target)
  })
  window.addEventListener('resize', fitSteps)
}
function recipeLine(kind, value = '', index = 1, picture = '', optional = false) {
  const step = kind === 'step',
    section = kind === 'section'
  const prompt =
    kind === 'utensil'
      ? 'e.g. Mixing bowl'
      : step
        ? 'Describe this step'
        : section
          ? 'Section title, e.g. For the sauce'
          : 'e.g. 200 g plain flour'
  const field = step
    ? `<textarea rows="1" placeholder="${prompt}">${E(value)}</textarea>`
    : `<input value="${E(value)}" placeholder="${prompt}">`
  return `<div class="recipeLine ${kind}" data-kind="${kind}">
   ${step ? '<span class="stepIndex">' + index + '</span>' : ''}
   <div class="lineBody">${field.replace('placeholder=', 'aria-label="' + kind + ' ' + index + '" placeholder=')}
   ${kind === 'ingredient' ? `<label class="optionalChoice"><input type="checkbox" ${optional ? 'checked' : ''}> Optional</label>` : ''}
   ${
     step
       ? `<div class="stepPhoto" data-photo="${E(picture)}">
      <input hidden type="file" accept="image/*" onchange="updatePhoto(this)">
      <small>${picture ? 'Photo saved' : ''}</small>
   </div>`
       : ''
   }</div>
   <button class="plain lineMenu" type="button" aria-label="Options for ${kind} ${index}" aria-expanded="false" onclick="lineOptions(this)">•••</button>
 </div>`
}
function updatePhoto(input) {
  const box = input.closest('.stepPhoto')
  box.querySelector('small').textContent =
    input.files[0]?.name || (box.dataset.photo ? 'Photo saved' : '')
}
function stepPhotoAction(btn, remove = false) {
  const line = btn.closest('.step'),
    box = line.querySelector('.stepPhoto'),
    input = box.querySelector('input')
  const menu = line.querySelector('.lineMenu')
  lineOptions(menu)
  menu.focus()
  if (remove) {
    box.dataset.photo = ''
    input.value = ''
    updatePhoto(input)
    input.dispatchEvent(new Event('input', { bubbles: true }))
  } else input.click()
}
function lineOptions(btn) {
  const line = btn.parentElement,
    open = btn.getAttribute('aria-expanded') === 'true'
  D.querySelector('.lineActions')?.remove()
  D.querySelector('.lineMenu[aria-expanded=true]')?.setAttribute('aria-expanded', 'false')
  if (open) return
  btn.setAttribute('aria-expanded', 'true')
  const box = line.querySelector('.stepPhoto')
  const attached = box && (box.dataset.photo || box.querySelector('input').files.length)
  line.insertAdjacentHTML(
    'beforeend',
    '<div class="lineActions">' +
      (box ? B(attached ? 'Replace photo' : 'Add photo', 'stepPhotoAction(this)') : '') +
      (attached ? B('Remove photo', 'stepPhotoAction(this,true)') : '') +
      (line.previousElementSibling ? B('Move up', 'changeLine(this,-1)') : '') +
      (line.nextElementSibling ? B('Move down', 'changeLine(this,1)') : '') +
      B('Remove', 'changeLine(this,0)') +
      '</div>',
  )
}
function numberLines(list) {
  const counts = { utensil: 0, ingredient: 0, section: 0, step: 0 }
  for (const line of list.children) {
    const kind = line.dataset.kind,
      i = ++counts[kind]
    if (kind === 'step') line.querySelector('.stepIndex').textContent = i
    line.querySelector('input,textarea').setAttribute('aria-label', kind + ' ' + i)
    line.querySelector('.lineMenu').setAttribute('aria-label', 'Options for ' + kind + ' ' + i)
  }
}
function changeLine(button, delta) {
  const line = button.closest('.recipeLine'),
    list = line.parentElement
  lineOptions(line.querySelector('.lineMenu'))
  if (delta < 0) line.previousElementSibling.before(line)
  else if (delta > 0) line.nextElementSibling.after(line)
  else line.remove()
  if (list.id !== 'utensilList' && !list.querySelector('.ingredient,.step'))
    list.insertAdjacentHTML('beforeend', recipeLine(list.id === 'stepList' ? 'step' : 'ingredient'))
  numberLines(list)
  list.dispatchEvent(new Event('input', { bubbles: true }))
}
function addLine(kind) {
  D.querySelector('.lineMenu[aria-expanded=true]')?.click()
  const list = $(
    kind === 'utensil' ? '#utensilList' : kind === 'step' ? '#stepList' : '#ingredientList',
  )
  list.insertAdjacentHTML('beforeend', recipeLine(kind))
  numberLines(list)
  list.dispatchEvent(new Event('input', { bubbles: true }))
  list.lastElementChild.querySelector('input,textarea').focus()
}
function updateTimes(f) {
  const { cook, prep } = f.elements
  f.querySelector('output').textContent = Number(prep.value) + Number(cook.value) + ' min total'
}
function recipeParts(v) {
  return Array.isArray(v.parts) ? v.parts : lines(v.ing || '').map((text) => ({ text }))
}
function requiredIngredients(v) {
  return recipeParts(v)
    .filter((part) => !part.section && !part.optional)
    .map((part) => part.text)
}
function optionalLabel(part) {
  return part.optional ? '<small class="stockTag optionalTag">Optional</small>' : ''
}
function instructions(v) {
  return Array.isArray(v.instructions)
    ? v.instructions
    : lines(v.steps || '').map((text) => ({ text }))
}
function edit(id = '', fork = false, draft = null, saved = null) {
  const v = saved?.data || (id ? V(find(id)) : draft || {}),
    parts = recipeParts(v),
    steps = instructions(v)
  if (!parts.length) parts.push({ text: '' })
  if (!steps.length) steps.push({ text: '' })
  const choice = (title, field) => '<label>' + title + field + '</label>'
  const numeric = (key, label, val) =>
    F(key, label, val, 'number').replace('step=any', 'step=1 inputmode=numeric')
  const content = `<div class="recipeEditor" oninput="this.closest('form').dataset.changed='true'">
  ${F('title', 'Recipe name', v.title)}
  <label>Short description (optional)<textarea name="description" rows="2" maxlength="350" placeholder="A little about this dish…">${E(v.description)}</textarea></label>
  <div class="cols dishSettings">
  ${cuisineField(cuisineName(v.cuisine) ?? (fork ? '' : v.cuisine))}
  ${!id || fork || find(id).mine ? choice('Visibility', sel('visibility', ['Shared with members', 'Only me'], v.private ? 'Only me' : 'Shared with members')) : ''}
  </div>
  ${upload}
  <div class="choices">
  ${choice('Meal', categoryChoice('meal', mealCategories, recipeMeal(v)))}
  ${choice('Food type', categoryChoice('veg', foodTypes, v.veg === false ? 'Non-veg' : v.veg || (!draft && !saved) ? 'Veg' : ''))}
  ${choice('Method', categoryChoice('method', cookingMethods, id && !saved ? recipeMethod(v) : v.method))}
  </div>
  <div class="times" oninput="updateTimes(this.closest('form'))">
   ${numeric('prep', 'Prep time (min)', v.prep ?? (v.cold ? v.time : 0))}
   ${numeric('cook', 'Cooking time (min)', v.cook ?? (v.cold ? 0 : v.time))}
   ${numeric('serves', 'Servings', v.serves ?? 2).replace('min=0', 'min=1')}
   <output>${E(v.time || 0)} min total</output>
  </div>
  <h3>Ingredients</h3><small>Optional ingredients stay off shopping lists and won’t count as missing.</small>
  <div id="ingredientList">${parts.map((x, i) => recipeLine(x.section ? 'section' : 'ingredient', x.text, i + 1, '', x.optional)).join('')}</div>
  <div class="addLines">${B('Section', "addLine('section')", 'plus', 'plain')}${B('Add ingredient', "addLine('ingredient')", 'plus', 'mint')}</div>
  <h3>Utensils needed <small>(optional)</small></h3>
  <div id="utensilList">${
    utensilsFor(v)
      .map((text, i) => recipeLine('utensil', text, i + 1))
      .join('') || recipeLine('utensil')
  }</div>
  <div class="addLines">${B('Add utensil', "addLine('utensil')", 'plus', 'mint')}</div>
  <h3>Steps</h3>
  <div id="stepList">${steps.map((x, i) => recipeLine('step', x.text, i + 1, x.photo)).join('')}</div>
  <div class="addLines">${B('Add step', "addLine('step')", 'plus', 'mint')}</div>
  <h3>Tips</h3>
  <textarea name="tips" aria-label="Tips" placeholder="Share a shortcut, a substitution or a serving idea…" rows="3">${E(v.tips)}</textarea>
  <h3>Nutrition per serving (optional)</h3><div class="cols">${nut.map((k, i) => F(k, ['Calories (kcal)', 'Protein (g)', 'Carbs (g)', 'Fat (g)'][i], v[k], 'number').replace('required', '')).join('')}</div>
 </div>`
  pop(
    '<h2>' +
      (fork ? 'Add my own twist' : id ? 'Edit recipe' : 'Write a recipe') +
      '</h2>' +
      '<div class="draftInfo"><small role="status">' +
      (demoMode ? 'Drafts last for this demo only.' : 'Drafts save on this device only.') +
      '</small>' +
      B('Drafts', 'openDrafts()', 'pencil', 'plain') +
      '</div>' +
      (!id ? importPanel(draft || (v.source ? v : null)) : '') +
      form(
        content,
        'Save recipe',
        "(d,f)=>submitRecipe(d,f,'" + id + "'," + fork + ')',
        B('Save draft', 'keepDraft(this.form)'),
      ),
  )
  if (S.uid) bindDraft(id, fork, saved, draft)
  if (manualStepSize) fitSteps()
}
async function submitRecipe(d, f, id, fork) {
  const entries = (selector) =>
    Array.from(f.querySelectorAll(selector), (line) => ({
      line,
      text: line.querySelector('input,textarea').value.trim(),
    })).filter((x) => x.text)
  d.utensils = entries('#utensilList .utensil').map(({ text }) => text)
  d.parts = entries('#ingredientList .recipeLine').map(({ line, text }) => ({
    text,
    section: line.dataset.kind === 'section',
    optional: !!line.querySelector('.optionalChoice input')?.checked,
  }))
  d.ing = d.parts
    .filter((x) => !x.section)
    .map((x) => x.text)
    .join('\n')
  const rows = entries('#stepList .step')
  function missing(selector, msg) {
    f.querySelector(selector).focus()
    toast(msg)
  }
  if (!d.title.trim()) return missing('[name=title]', 'Enter a recipe name')
  if (!d.ing) return missing('.ingredient input', 'Add an ingredient')
  if (!rows.length) return missing('.step textarea', 'Add a step')
  for (const line of f.querySelectorAll('.step')) {
    if (
      !line.querySelector('textarea').value.trim() &&
      (line.querySelector('input').files.length || line.querySelector('.stepPhoto').dataset.photo)
    ) {
      line.querySelector('textarea').focus()
      return toast('Describe the step with this photo')
    }
  }
  if (d.visibility) d.private = d.visibility === 'Only me'
  if (
    id &&
    !fork &&
    d.private &&
    !find(id).private &&
    !confirm('Make this recipe private? Earlier copies, downloads and prints may still exist.')
  )
    return
  if (
    id &&
    find(id).private &&
    !d.private &&
    !confirm('Share this recipe and its photos with all members?')
  )
    return
  delete d.visibility
  d.cuisine = cuisineName(d.cuisine) ?? d.cuisine
  d.veg = d.veg === 'Veg'
  d.cook = Number(d.cook)
  d.prep = Number(d.prep)
  d.time = d.cook + d.prep
  if (fork) d.base = id
  const button = f.querySelector('button.primary')
  button.disabled = true
  button.textContent = 'Saving…'
  try {
    d.instructions = []
    for (const { line, text } of rows) {
      const box = line.querySelector('.stepPhoto'),
        file = box.querySelector('input').files[0]
      d.instructions.push({ text, photo: file ? await photo(file) : box.dataset.photo })
    }
    d.steps = d.instructions.map((x) => x.text.replace(/\s*\n\s*/g, ' ')).join('\n')
    d.photo = await photo(d.file, id ? V(find(id)).photo : '')
    delete d.file
    await api('save', d, fork ? '' : id)
    if (!S) return
    await finishDraft(f)
    go(0)
    detail(fork || !id ? R[0].id : id)
  } catch (err) {
    toast(err.message || 'Could not save recipe')
  } finally {
    button.disabled = false
    button.textContent = 'Save recipe'
  }
}
