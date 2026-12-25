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
