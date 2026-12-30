const mealCategories = [
  'Starter',
  'Main Course',
  'Dessert',
  'Bread',
  'Snacks',
  'Drinks',
  'Quick Bites',
  'Salad',
]
const foodTypes = ['Veg', 'Non-veg']
const cookingMethods = ['Cooking', 'Baking', 'Steaming', 'Frying', 'Roasting', 'No cooking']
function recipeMeal(v) {
  return v.meal === 'Desserts' ? 'Dessert' : v.meal
}
function recipeMethod(v) {
  return v.method || (v.cold ? 'No cooking' : 'Cooking')
}
function categoryChoice(name, values, value) {
  return sel(name, values, value, { required: true })
}

function recipeSource(v) {
  if (typeof v.sourceUrl !== 'string') return ''
  try {
    const url = new URL(v.sourceUrl)
    if (
      url.protocol !== 'https:' ||
      url.hostname !== 'www.indianhealthyrecipes.com' ||
      url.username ||
      url.password
    )
      return ''
    return (
      '<p class="recipeText"><small>Recipe inspiration: <a href="' +
      E(url.href) +
      '" target="_blank" rel="noopener noreferrer">Swasthi’s Recipes · open original recipe</a></small></p>'
    )
  } catch {
    return ''
  }
}

function recipeIntro(v) {
  return (
    (v.description ? '<p class="recipeText">' + E(v.description) + '</p>' : '') +
    (v.cook != null
      ? '<small>Prep ' + E(v.prep) + ' min · Cooking ' + E(v.cook) + ' min</small>'
      : '') +
    recipeSource(v)
  )
}
function utensilsFor(v) {
  return Array.isArray(v.utensils)
    ? v.utensils.filter((item) => typeof item === 'string' && item.trim())
    : []
}
function method(v) {
  const items = utensilsFor(v)
  const checklist = items.length
    ? '<h3>Utensils needed</h3>' +
      items
        .map((item) => '<label class="recipeText"><input type="checkbox"> ' + E(item) + '</label>')
        .join('')
    : ''
  return (
    checklist +
    '<h3>Steps</h3><ol class="instructions">' +
    instructions(v)
      .map(
        (x) =>
          '<li><div class="recipeText">' +
          E(x.text) +
          '</div>' +
          (x.photo ? cover(x) : '') +
          '</li>',
      )
      .join('') +
    '</ol>' +
    (v.tips ? '<h3>Tips</h3><p class="recipeText tips">' + E(v.tips) + '</p>' : '')
  )
}
function hasValue(value) {
  return value != null && value !== ''
}
function macros(v) {
  return nut
    .map((k, i) =>
      hasValue(v[k]) ? E(v[k]) + [' kcal', ' g protein', ' g carbs', ' g fat'][i] : '',
    )
    .filter(Boolean)
    .join(' · ')
}
function confirmDelete(id) {
  const recipe = find(id)
  if (!recipe?.mine) return
  const prompt = document.createElement('dialog')
  prompt.className = 'deletePrompt'
  prompt.setAttribute('aria-labelledby', 'deleteTitle')
  prompt.innerHTML = `<h2 id="deleteTitle">Delete recipe?</h2>
   <p>Deleting <strong>${E(V(recipe).title)}</strong> permanently removes its versions, reviews and attached notes. It also removes the recipe from everyone’s collections and meal plans.</p>
   <p>Customized copies will stay in the cookbook.</p>
   <div class="row wrap"><button autofocus>Cancel</button><button class="danger">${I('trash-2')}Delete permanently</button></div>
   <p role="alert"></p>`
  document.body.append(prompt)
  prompt.onclose = () => prompt.remove()
  prompt.querySelector('button').onclick = () => prompt.close()
  const remove = prompt.querySelector('.danger')
  remove.onclick = async () => {
    remove.disabled = true
    prompt.querySelector('button').disabled = true
    try {
      await api('deleteRecipe', null, id)
      if (S && window.caches)
        caches
          .open(shelfCache)
          .then((cache) => cache.delete(snapshotKey(id)))
          .catch(() => {})
      prompt.close()
      if (S) {
        D.close()
        toast('Recipe deleted')
      }
    } catch (err) {
      prompt.querySelector('[role=alert]').textContent = err.message
      remove.disabled = false
      prompt.querySelector('button').disabled = false
    }
  }
  prompt.oncancel = (e) => {
    if (remove.disabled) e.preventDefault()
  }
  prompt.showModal()
}
