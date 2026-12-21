function detail(id, n) {
  let r = find(id)
  if (!r) return toast('Unavailable')
  let v = n == null ? V(r) : r.versions[n],
    j = "'" + id + "'",
    base = find(r.base)
  pop(
    '<small>' +
      E(v.meal) +
      ' · ' +
      (v.cold ? 'No cooking' : 'Cooking') +
      '</small><h2>' +
      E(v.title) +
      '</h2>' +
      recipeLabels(r, v) +
      recipeIntro(v) +
      '<p>Created by ' +
      E(r.creator) +
      (v.by && (r.base || r.versions.indexOf(v) > 0) ? ' · Edited by ' + E(v.by) : '') +
      '</p>' +
      cover(v) +
      meta(v) +
      (n == null ? recipeTools(r) : '') +
      '<details class="dishActions"><summary>Recipe options</summary>' +
      row(
        B('Add my own twist', 'edit(' + j + ',true)', 'copy', 'mint') +
          B('Save', 'collect(' + j + ')', 'bookmark') +
          (r.mine ? B('Edit', 'edit(' + j + ')', 'pencil') : '') +
          (base ? B('Source recipe', "detail('" + base.id + "')") : '') +
          B('History', 'historyView(' + j + ')', 'history') +
          (r.mine && n == null
            ? B('Delete recipe', 'confirmDelete(' + j + ')', 'trash-2', 'danger')
            : ''),
      ) +
      '</details><h3>Ingredients · ' +
      E(v.serves) +
      ' servings</h3>' +
      ingredientRows(v) +
      row(
        B('Shopping basket', 'addUnchecked()', 'plus') +
          B('Plan meal', 'schedule(' + j + ')', 'calendar-days'),
      ) +
      method(v) +
      (macros(v) ? '<h3>Per serving</h3><p>' + macros(v) + '</p>' : '') +
      B('Log meal', 'logMeal(' + j + ')', 'plus') +
      noteCard(id) +
      kitchenStories(r),
    true,
  )
}
