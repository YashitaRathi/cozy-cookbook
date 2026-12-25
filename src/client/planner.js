const day = (d = new Date()) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-')
function schedule(id, date = day()) {
  if (!R.some((x) => !x.hidden)) return toast('Write your first recipe before planning a meal.')
  pop(
    '<h2>Plan meal</h2>' +
      form(
        F('date', 'Date', date, 'date') +
          '<label>Meal' +
          categoryChoice('meal', mealCategories, id ? recipeMeal(V(find(id))) : '') +
          '</label>' +
          '<label>Recipe<select name=id>' +
          R.filter((x) => !x.hidden)
            .map(
              (r) =>
                '<option value="' +
                r.id +
                '" ' +
                (id === r.id ? 'selected' : '') +
                '>' +
                E(V(r).title) +
                '</option>',
            )
            .join('') +
          '</select></label>',
        'Add to plan',
        "d=>{(P.plan[d.date]??=[]).push(d);D.close();save('Meal planned')}",
      ),
  )
}
function planner() {
  const d = new Date(),
    ids = []
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + week * 7)
  const controls =
    B('Previous', 'week--;render()', 'chevron-left', '', 'Previous week') +
    B('This week', 'week=0;render()', '', week === 0 ? 'mint' : '') +
    B('Next', 'week++;render()', 'chevron-right', '', 'Next week') +
    B('Nutrition', "weekNutrition('" + day(d) + "')", 'chart-pie') +
    B('Shop this week', 'shopWeek()', 'shopping-basket', 'primary')
  let html = panel('<div class="weekTools">' + controls + '</div>')
  for (let i = 0; i < 7; i++) {
    const k = day(d),
      meals = P.plan[k] || []
    const weekday = d.toLocaleDateString('en', { weekday: 'long' })
    const date = d.toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric' })
    const stamp = '<time datetime="' + k + '"><b>' + weekday + '</b>' + date + '</time>'
    const add = B('Add meal', "schedule('','" + k + "')", 'plus')
    const entries = meals
      .map((x, j) => {
        const r = find(x.id)
        if (r) ids.push(r.id)
        const remove = B(
          'Remove',
          "P.plan['" + k + "'].splice(" + j + ',1);save()',
          'x',
          '',
          'Remove ' + (r ? V(r).title : 'meal') + ' from ' + date,
        )
        return (
          '<div class="mealRow"><span>' +
          E(recipeMeal(x)) +
          '</span>' +
          (r ? link(r) : '<span>Unavailable</span>') +
          remove +
          '</div>'
        )
      })
      .join('')
    html += panel(
      '<div class="planDay">' +
        stamp +
        add +
        '<div class="dayMeals">' +
        (entries || '<small>No meals planned yet</small>') +
        '</div></div>',
    )
    d.setDate(d.getDate() + 1)
  }
  M.innerHTML += html
  window.planned = ids
}
function plannedWeek(start) {
  const date = new Date(start + 'T12:00:00')
  return Array.from({ length: 7 }, () => {
    const entries = (P.plan[day(date)] || []).map((item) => {
      const recipe = find(item.id)
      return { meal: item.meal, v: recipe && !recipe.hidden ? V(recipe) : null }
    })
    const result = { date: new Date(date), entries }
    date.setDate(date.getDate() + 1)
    return result
  })
}
function plannedTotals(entries) {
  const totals = {}
  for (const key of nut) {
    const values = entries
      .map((x) => x.v?.[key])
      .filter(hasValue)
      .map(Number)
      .filter(Number.isFinite)
    if (values.length) totals[key] = Number(values.reduce((sum, v) => sum + v, 0).toFixed(2))
  }
  return totals
}
function weekNutrition(start) {
  const days = plannedWeek(start),
    entries = days.flatMap((d) => d.entries)
  const dateLabel = (date) =>
    date.toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric' })
  const title =
    '<h2>Weekly nutrition</h2><p>' +
    dateLabel(days[0].date) +
    ' – ' +
    dateLabel(days[6].date) +
    '</p>'
  if (!entries.length) return pop(title + panel('No meals planned for this week yet.'))
  const totals = plannedTotals(entries)
  const summary = nut
    .map((key, i) => {
      const unit = i ? ' g' : ' kcal'
      return (
        '<div>' +
        ['Calories', 'Protein', 'Carbs', 'Fat'][i] +
        '<b>' +
        (hasValue(totals[key]) ? totals[key] + unit : '—') +
        '</b></div>'
      )
    })
    .join('')
  const partial = entries.some((x) => nut.some((k) => !hasValue(x.v?.[k])))
  const details = days
    .filter((d) => d.entries.length)
    .map(({ date, entries }) => {
      const rows = entries
        .map(
          ({ meal, v }) =>
            '<div class="plannedMeal"><b>' +
            E(meal) +
            '</b> · ' +
            E(v?.title || 'Recipe unavailable') +
            '<small>' +
            ((v && macros(v)) || 'Nutrition unavailable') +
            '</small></div>',
        )
        .join('')
      return panel(
        '<h3>' +
          date.toLocaleDateString('en', { weekday: 'long', month: 'short', day: 'numeric' }) +
          '</h3>' +
          rows +
          (entries.length > 1
            ? '<div class="dayTotal">Daily total · ' +
              (macros(plannedTotals(entries)) || 'Unavailable') +
              '</div>'
            : ''),
      )
    })
    .join('')
  pop(
    title +
      '<div class="plannedTotals">' +
      summary +
      '</div><p class="planHint">One serving per planned meal.' +
      (partial ? ' Some values are missing. Totals include only available amounts.' : '') +
      '</p>' +
      details,
  )
}
async function shopWeek() {
  if (!planned.length) return toast('Add a meal first')
  const names = stockedNames()
  const items = planned
    .flatMap((id) => requiredIngredients(V(find(id))))
    .filter((item) => !names.has(ingredientKey(item)))
  if (!items.length) return toast('No required ingredients to buy.')
  await addItems(items)
  go(2)
}
function logMeal(id) {
  pop(
    form(
      F('date', 'Date', day(), 'date') + F('amount', 'Servings eaten', 1, 'number'),
      'Log meal',
      "d=>{P.log.push({...d,v:V(find('" +
        id +
        "'))});D.close();save('Meal logged');page=4;render();nutrition(d.date)}",
    ),
  )
}
function nutrition(k = day()) {
  M.innerHTML =
    '<h1>Nutrition</h1><input type=date value="' + k + '" onchange="nutrition(this.value)">'
  let total = {},
    a = P.log.filter((x) => x.date === k)
  for (let n of nut) total[n] = a.reduce((s, x) => s + x.amount * x.v[n], 0).toFixed(1)
  const entries = a
    .map(
      (x) =>
        '<div class="loggedMeal"><span>' +
        E(x.v.title) +
        ' × ' +
        E(x.amount) +
        '</span>' +
        B(
          'Remove',
          'P.log.splice(' + P.log.indexOf(x) + ',1);save()',
          'x',
          '',
          'Remove ' + x.v.title + ' from meal log',
        ) +
        '</div>',
    )
    .join('')
  M.innerHTML += panel(
    'Logged totals · ' +
      macros(total) +
      '<p>Missing values count as zero.</p>' +
      '<div class="mealLog">' +
      entries +
      B('Choose a recipe to log', 'go(0)', 'plus') +
      '</div>',
  )
}
