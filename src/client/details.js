// A fragment carries only an identifier. Resolve it against the signed-in cookbook.
function openRecipeLink(link) {
  if (!S || S.offline || !link?.startsWith('#recipe=')) return
  history.replaceState(null, '', location.pathname)
  const r = find(link.slice(8))
  if (!r || r.hidden || r.private || V(r).private) return toast('Recipe unavailable')
  // Give the dialog a return target even when opened directly after sign-in.
  ;($('article[data-recipe="' + r.id + '"] .openRecipe') || $('.search input'))?.focus()
  detail(r.id)
}

async function copyRecipeLink(id) {
  const r = find(id)
  if (!r || r.hidden || r.private || V(r).private || S.offline) return toast('Recipe unavailable')
  const link = location.origin + sectionPaths[0] + '#recipe=' + id
  try {
    await navigator.clipboard.writeText(link)
    toast('Link copied. Sign-in required.')
  } catch {
    window.prompt('Copy this recipe link for signed-in members', link)
  }
}

function selectDishTab(tab) {
  const list = tab.parentElement
  const intro = list.previousElementSibling
  const start = intro.offsetTop + intro.offsetHeight
  const wasScrolled = D.scrollTop > start
  for (const item of list.children) {
    const active = item === tab
    item.tabIndex = active ? 0 : -1
    item.setAttribute('aria-selected', String(active))
    document.getElementById(item.getAttribute('aria-controls')).hidden = !active
  }
  tab.focus({ preventScroll: true })
  if (wasScrolled) D.scrollTop = start
}

function dishTabKey(event) {
  const tabs = Array.from(event.currentTarget.children)
  const index = tabs.indexOf(event.target)
  const target = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: tabs.length - 1 }[
    event.key
  ]
  if (typeof target !== 'number') return
  event.preventDefault()
  selectDishTab(tabs[(target + tabs.length) % tabs.length])
}

function dishSections(sections, selected) {
  const tabs = sections.filter(([, , body]) => body)
  return (
    '<div class="dishTabs" role="tablist" aria-label="Recipe sections" onkeydown="dishTabKey(event)">' +
    tabs
      .map(
        ([key, label]) =>
          `<button type="button" role="tab" id="tab-${key}" aria-controls="panel-${key}" aria-selected="${key === selected}" tabindex="${key === selected ? 0 : -1}" onclick="selectDishTab(this)">${label}</button>`,
      )
      .join('') +
    '</div>' +
    tabs
      .map(
        ([key, , body]) =>
          `<section role="tabpanel" class="dishPanel" tabindex="0" id="panel-${key}" aria-labelledby="tab-${key}" ${key === selected ? '' : 'hidden'}>${body}</section>`,
      )
      .join('')
  )
}

function detail(id, n, selected = 'ingredients') {
  const r = find(id)
  if (!r || r.hidden) return toast('Unavailable')
  const v = n == null ? V(r) : r.versions[n],
    j = "'" + id + "'",
    base = find(r.base)
  const options = S.offline
    ? ''
    : row(
        B('Add my own twist', 'edit(' + j + ',true)', 'copy', 'mint') +
          B('Save', 'collect(' + j + ')', 'bookmark') +
          (!demoMode && !r.private && !v.private && n == null
            ? B('Copy recipe link', 'copyRecipeLink(' + j + ')', 'copy')
            : '') +
          (r.mine ? B('Edit', 'edit(' + j + ')', 'pencil') : '') +
          (base ? B('Source recipe', "detail('" + base.id + "')") : '') +
          B('History', 'historyView(' + j + ')', 'history') +
          (r.mine && n == null
            ? B('Delete recipe', 'confirmDelete(' + j + ')', 'trash-2', 'danger')
            : ''),
      )
  const ingredients =
    `<h3>Ingredients · ${E(v.serves)} servings</h3>` +
    ingredientRows(v) +
    (S.offline
      ? ''
      : row(
          B('Shopping basket', 'addUnchecked()', 'plus') +
            B('Plan meal', 'schedule(' + j + ')', 'calendar-days'),
        ))
  const sections = [
    ['ingredients', 'Ingredients', ingredients],
    ['steps', 'Instructions', method(v, false)],
    ['utensils', 'Utensils', utensilsChecklist(v)],
  ]
  if (!S.offline)
    sections.push(
      ['notes', 'Private notes', noteCard(id)],
      ['reviews', 'Reviews', kitchenStories(r)],
    )
  pop(
    `<div class="dishIntro">
    <small>${E(recipeMeal(v))} · ${E(recipeMethod(v))}</small>
    <h2>${E(v.title)}</h2>
    <div class="dishOverview">${cover(v)}
      <div>${recipeLabels(r, v)}${meta(v)}
        <small>Created by ${E(r.creator)}${v.by && (r.base || r.versions.indexOf(v) > 0) ? ' · Edited by ' + E(v.by) : ''}</small>
      </div>
    </div>
    ${recipeIntro(v)}
    ${n == null ? recipeTools(r) : ''}
    ${options ? `<details class="dishActions"><summary>Recipe options</summary>${options}</details>` : ''}
  </div>
  ${dishSections(sections, selected)}
  <div class="dishNutrition">${macros(v) ? '<div><strong>Per serving</strong><br>' + macros(v) + '</div>' : ''}
    ${S.offline ? '' : B('Log meal', 'logMeal(' + j + ')', 'plus')}
  </div>`,
    true,
  )
  if (selected !== 'ingredients') D.querySelector('#tab-' + selected)?.focus()
}
