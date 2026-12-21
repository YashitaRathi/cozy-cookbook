const quickFilters = [
  { label: 'All recipes' },
  ...foodTypes.map((label) => ({ label, field: 'diet' })),
  ...mealCategories.map((label) => ({ label, field: 'meal' })),
]

function filterChips() {
  return quickFilters
    .map(({ label, field }, index) => {
      const active = field ? filter[field] === label : !activeFilters()
      return B(label, `quick(${index})`, '', active ? 'active' : '')
    })
    .join('')
}

function quick(index) {
  const { label, field } = quickFilters[index]
  if (field) {
    filter[field] = filter[field] === label ? '' : label
  } else {
    filter = {}
    q = ''
  }
  render()
}

function activeFilters() {
  return Object.values(filter).some(Boolean)
}
function filterSummary() {
  if (!activeFilters()) return ''
  const f = filter
  const labels = [
    f.meal,
    f.cuisine,
    f.diet,
    f.method,
    f.time && 'Up to ' + f.time + ' min',
    f.kcal && 'Up to ' + f.kcal + ' kcal',
    f.mine && 'My recipes only',
  ]
  return (
    '<div class="row wrap filterSummary"><strong>' +
    E(labels.filter(Boolean).join(' · ')) +
    '</strong>' +
    B('Clear filters', 'resetFilters()', 'x', 'plain') +
    '</div>'
  )
}
function resetFilters() {
  filter = {}
  D.close()
  render()
}
function cuisines() {
  const used = new Set(R.filter((r) => !r.hidden).map((r) => cuisineName(V(r).cuisine)))
  return popularCuisines.filter((name) => used.has(name))
}
function filters() {
  const choice = (name, label, values) =>
    '<label>' + label + sel(name, values, filter[name], { any: true }) + '</label>'
  pop(
    '<h2>Filters</h2>' +
      form(
        choice('meal', 'Meal', mealCategories) +
          choice('cuisine', 'Cuisine', cuisines()) +
          choice('diet', 'Food type', foodTypes) +
          choice('method', 'Method', cookingMethods) +
          F('time', 'Maximum minutes', filter.time, 'number').replace('required', '') +
          F('kcal', 'Maximum kcal', filter.kcal, 'number').replace('required', '') +
          '<label><input type=checkbox name=mine ' +
          (filter.mine ? 'checked' : '') +
          '> My recipes only</label>',
        'Apply filters',
        'd=>{filter=d;D.close();render()}',
        B('Clear filters', 'resetFilters()', '', 'plain'),
      ),
  )
}
