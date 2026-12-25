R = recipes
P = { collections: { Favorites: [] }, notes: {}, list: [], plan: {}, log: [] }
S = { news: [], users: [], name: 'Me' }
if (!ribbon(R[0]).includes('aria-pressed="false"')) throw Error('Unsaved state')
P.collections.Favorites.push(R[0].id)
if (!ribbon(R[0]).includes('aria-pressed="true"')) throw Error('Saved state')
go(0)
if (!M.innerHTML.includes('class="openRecipe"') || M.innerHTML.includes('<article tabindex'))
  throw Error('Recipe cards need a native open button')
if (!M.innerHTML.includes("favorite('" + '11' + "')")) throw Error('Favorite action')
go(2)
if (!M.innerHTML.includes('Your basket is empty') || M.innerHTML.includes('Clear checked'))
  throw Error('Empty basket')
P.list = [
  { item: 'Eggs', done: true },
  { item: 'Milk & honey', count: 2 },
]
shopping()
if (
  !M.innerHTML.includes('1 of 2 checked') ||
  !M.innerHTML.includes('<b>2</b>') ||
  !M.innerHTML.includes('checkGrocery(1,this.checked)') ||
  M.innerHTML.indexOf('Milk &amp; honey') > M.innerHTML.indexOf('Eggs')
)
  throw Error('Basket grouping')
P.list = [{ item: 'Milk', quantity: '500 ml' }]
const additions = newGroceries(['2 cups milk', '3 cloves garlic', 'Garlic'])
if (
  additions.length !== 1 ||
  additions[0].item !== 'garlic' ||
  additions[0].quantity !== '3 cloves' ||
  P.list[0].quantity !== '500 ml'
)
  throw Error('Duplicate shopping products')
if (groceryParts({ item: 'Milk', count: 2 }).quantity !== '2') throw Error('Legacy multiplier')
P.list = []
go(0)
P.pantry = [
  { name: 'Tomato', group: 'Vegetables' },
  { name: 'Butter', group: 'Dairy & eggs' },
]
const pantryRows = ingredientRows({
  parts: [
    { section: true, text: 'Butter' },
    { text: '2 tomatoes, chopped' },
    { text: '1 tbsp butter' },
    { text: 'Peanut butter' },
  ],
})
if (
  (pantryRows.match(/ checked/g) || []).length !== 2 ||
  pantryRows.includes('Peanut butter" checked')
)
  throw Error('Pantry ingredient matching')
P.pantry = []
R[1].mine = true
P.collections['My Recipes'] = [R[0].id]
if (
  !shelfIds(MY_RECIPES).has(R[1].id) ||
  shelfIds(MY_RECIPES).size !== 1 ||
  shelfIds('').size !== 2
)
  throw Error('Automatic shelf')
if (shelfIds('My Recipes').has(R[1].id) || !shelfFolders().includes('My Recipes (custom)'))
  throw Error('Custom collection collision')
R[1].hidden = true
if (shelfIds(MY_RECIPES).size) throw Error('Hidden recipes on shelf')
R[1].hidden = false
go(0)
for (const [i, { field, label }] of quickFilters.entries()) {
  if (!field) continue
  quick(i)
  if (filter[field] !== label) throw Error('Filter selection: ' + label)
  quick(i)
  if (activeFilters()) throw Error('Filter deselection: ' + label)
}
quick(3)
if (filter.meal !== 'Starter' || !filterSummary().includes('Starter')) throw Error('Meal filter')
filter.time = '10'
resetFilters()
if (activeFilters() || filterSummary()) throw Error('Clear all filters')
if (
  validFolder('favorites') ||
  validFolder('My Recipes') ||
  validFolder('__proto__') ||
  !validFolder('Dinners')
)
  throw Error('Collection names')
go(3, 'Favorites')
if (customFolder()) throw Error('Protected favorites')
P.collections.Dinners = ['11']
go(3, 'Dinners')
if (!shelfFolders().includes('Edit collection') || !validFolder('Dinners', 'Dinners'))
  throw Error('Custom collection editing')
editCollection()
if (!D.innerHTML.includes('Delete collection') || !D.innerHTML.includes('value="11" checked'))
  throw Error('Collection editor')
const entry = { id: R[0].id, meal: 'Lunch' }
P.plan = {
  '2026-12-27': [entry],
  '2026-12-28': [entry, entry],
  '2027-01-03': [entry],
  '2027-01-04': [entry],
}
const selected = plannedWeek('2026-12-28').flatMap((d) => d.entries)
if (selected.length !== 3 || plannedTotals(selected).kcal !== 3 * Number(V(R[0]).kcal))
  throw Error('Selected week totals')
if (
  plannedTotals([{ v: { protein: '0' } }, { v: null }]).protein !== 0 ||
  plannedTotals([{ v: null }]).kcal !== undefined
)
  throw Error('Unknown values')
P.plan = {}
for (let i = 0; i < 5; i++) go(i)
P.notes['11'] = 'Use <less> salt'
myNotes()
if (!D.innerHTML.includes('Use &lt;less> salt') || !D.innerHTML.includes('sticky'))
  throw Error('Existing private note')
detail('11')
for (const part of [
  'Close recipe',
  'Copy recipe link',
  'tab-ingredients',
  'tab-steps',
  'tab-notes',
  'tab-reviews',
]) {
  if (!D.innerHTML.includes(part)) throw Error('Missing recipe control ' + part)
}
const firstDish = find('11')
firstDish.private = true
detail('11')
if (D.innerHTML.includes('Copy recipe link')) throw Error('Private recipe sharing')
delete firstDish.private
S.offline = true
detail('11')
if (
  ['Copy recipe link', 'tab-notes', 'tab-reviews', 'Shopping basket', 'Log meal'].some((label) =>
    D.innerHTML.includes(label),
  ) ||
  !D.innerHTML.includes('Cooking mode')
)
  throw Error('Offline recipe actions')
delete S.offline
edit()
if (!D.innerHTML.includes('Save draft') || !D.innerHTML.includes('openDrafts()'))
  throw Error('Draft actions missing')
if (
  mealCategories.join('|') !==
    'Starter|Main Course|Dessert|Bread|Snacks|Drinks|Quick Bites|Salad' ||
  cookingMethods.join('|') !== 'Cooking|Baking|Steaming|Frying|Roasting|No cooking'
)
  throw Error('Recipe categories')
if (
  recipeMeal({ meal: 'Desserts' }) !== 'Dessert' ||
  recipeMethod({ cold: true }) !== 'No cooking' ||
  !categoryChoice('meal', mealCategories, 'Lunch').includes('Choose…')
)
  throw Error('Legacy recipe labels')
edit('11', true)
historyView('11')
schedule('11')
filters()
pantry()
match({ items: 'shrimp' })
profile()
if (!D.innerHTML.includes('Getting started') || !D.innerHTML.includes('openGuide()'))
  throw Error('Profile guide shortcut missing')
news()
collect('11')
edit('11')
if (!D.innerHTML.includes('200 g spaghetti') || !D.innerHTML.includes('Step'.toLowerCase() + ' 3'))
  throw Error('Legacy rows missing')
for (const label of [
  'Short description',
  'Cooking time (min)',
  'Add ingredient',
  'Add utensil',
  'Add step',
  'Tips',
]) {
  if (!D.innerHTML.includes(label)) throw Error('Missing ' + label)
}
for (const key of nut) {
  const input = D.innerHTML.split('name="' + key + '"')[1]?.split('>')[0]
  if (!input || input.includes('required')) throw Error('Nutrition should be optional ' + key)
}
if (
  meta({ kcal: '' }).includes('kcal') ||
  !meta({ kcal: 0 }).includes('0 kcal') ||
  macros({ protein: 12 }) !== '12 g protein'
)
  throw Error('Partial nutrition')
const stepField = recipeLine('step')
if (!stepField.includes('rows="1"') || !stepField.includes('input hidden type="file"'))
  throw Error('Compact step editor')
const coldRecipe = V(find('11'))
Object.assign(coldRecipe, { cold: true, prep: 5, cook: 12, time: 17 })
edit('11')
const cookInput = D.innerHTML.split('name="cook"')[1].split('>')[0]
if (cookInput.includes('disabled') || !cookInput.includes('value="12"'))
  throw Error('No cooking time field')
const output = {},
  elements = { cold: { value: 'No cooking' }, prep: { value: '5' }, cook: { value: '12' } }
updateTimes({ elements, querySelector: () => output })
if (output.textContent !== '17 min total') throw Error('No cooking total')
const custom = {
  parts: [{ text: 'Sauce', section: true }, { text: 'Basil' }],
  instructions: [{ text: 'Stir' }, { text: 'Serve' }],
  tips: 'Serve warm',
}
if (!method(custom).includes('Serve warm') || recipeParts(custom).length !== 2)
  throw Error('Structured recipe')
if (method(custom).includes('Utensils needed')) throw Error('Empty utensils list')
custom.utensils = ['Pan & lid', 'Spatula']
if (!method(custom).includes('Pan &amp; lid') || !method(custom).includes('Spatula'))
  throw Error('Missing utensils')
welcome({ mode: 'register' })
if (!M.innerHTML.includes('Create account') || !M.innerHTML.includes('name="name"'))
  throw Error('Registration')
welcome({})
if (
  !M.innerHTML.includes('type="password"') ||
  !M.innerHTML.includes('type="email"') ||
  M.innerHTML.includes('admin')
)
  throw Error('Email sign-in')
if (location.pathname !== '/login') throw Error('Sign-in URL')
for (const [id, path] of Object.entries(sectionPaths)) {
  if (sectionId(path) !== Number(id)) throw Error('Section URL lookup')
}

if (M.innerHTML.includes('data-theme-choice')) throw Error('Appearance picker before sign-in')
S = { name: 'Cook', email: 'cook@example.org' }
profile()
if (!D.innerHTML.includes('Getting started') || !D.innerHTML.includes('openGuide()'))
  throw Error('Profile guide shortcut missing')
for (const choice of ['system', 'light', 'dark', 'meadow', 'candy']) {
  if (!D.innerHTML.includes(`data-theme-choice="${choice}" aria-pressed="${choice === 'system'}"`))
    throw Error('Missing or incorrectly selected appearance option ' + choice)
}
if (
  suggestedMinutes('Bake 15 minutes') !== 15 ||
  suggestedMinutes('Stir 30 seconds') !== 0.5 ||
  suggestedMinutes('Wait 2 hours') !== 120 ||
  suggestedMinutes('Bake 18–22 min') !== 18
)
  throw Error('Cooking timer units')
if (
  scaleLine('1 1/2 cups rice', 2) !== '3 cups rice' ||
  scaleLine('½ tsp salt', 3) !== '1.5 tsp salt' ||
  scaleLine('2–3 carrots', 2) !== '4–6 carrots' ||
  scaleLine('salt to taste', 2) !== 'salt to taste'
)
  throw Error('Serving adjustments')

if (popularCuisines.length > 40 || new Set(popularCuisines).size !== popularCuisines.length)
  throw Error('Keep a short list of distinct cuisines')
if (cuisineName('  INDIAN ') !== 'Indian' || cuisineName('Home style') !== null)
  throw Error('Only listed cuisines are allowed')
const originalRecipes = R
R = ['indian', 'Indian', 'Family style', 'Thai'].map((cuisine) => ({
  hidden: cuisine === 'Thai',
  versions: [{ cuisine }],
}))
if (cuisines().join() !== 'Indian') throw Error('Visible cuisine filters')
R = originalRecipes

if (
  printTitle('Sweet Potato') !== 'Sweet Potato' ||
  printTitle('  Crème brûlée / berries?.pdf') !== 'Crème brûlée berries' ||
  printTitle('...') !== 'Recipe'
)
  throw Error('Recipe print filename')

P = { cooked: { 11: true } }
if (recipeLabels({ id: 11 }, {}) !== '') throw Error('Unexpected cooked label')

const optionalDish = {
  parts: [
    { text: 'Toppings', section: true },
    { text: 'Fruit' },
    { text: 'Almonds', optional: true },
  ],
}
if (
  requiredIngredients(optionalDish).join() !== 'Fruit' ||
  requiredIngredients({ ing: 'Oil\nSalt' }).join() !== 'Oil,Salt'
)
  throw Error('Only required ingredients belong on the shopping list')
if (
  !ingredientRows(optionalDish).includes('data-optional') ||
  !ingredientRows(optionalDish).includes('>Optional<') ||
  recipeLine('section').includes('optionalChoice')
)
  throw Error('Optional ingredient controls')

if (
  parseRecipeFile(recipeExample.replace('Method: No cooking', 'Method: Baking'), 'baked.txt')
    .method !== 'Baking'
)
  throw Error('Baking import')
const imported = parseRecipeFile(recipeExample, 'sample.txt')
if (
  imported.parts.length !== 3 ||
  !imported.parts[2].optional ||
  imported.instructions.length !== 2 ||
  imported.cuisine !== 'Greek' ||
  imported.time !== 5 ||
  imported.serves !== 2 ||
  imported.method !== 'No cooking' ||
  imported.veg !== true ||
  imported.meal !== 'Snacks' ||
  imported.utensils.length !== 2
)
  throw Error('Incomplete recipe import')
const basic = parseRecipeFile(
  '## Ingredients\nFor the sauce:\n- 1.5 cups milk\n## Directions\n1. Heat the milk\nuntil warm.\n2. Serve.',
  'warm-milk.md',
)
if (
  basic.title !== 'warm milk' ||
  basic.veg !== undefined ||
  !basic.parts[0].section ||
  basic.parts[1].text !== '1.5 cups milk' ||
  basic.instructions[0].text !== 'Heat the milk until warm.'
)
  throw Error('Markdown recipe import')
let rejected = false
try {
  parseRecipeFile('Soup\nIngredients\nStock', 'soup.txt')
} catch (e) {
  rejected = e instanceof RecipeFileError
}
if (!rejected) throw Error('Missing instructions accepted')
