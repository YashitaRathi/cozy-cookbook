function quick(i) {
  if (!i) {
    filter = {}
    q = ''
  } else if (i < 3) {
    let x = i === 1 ? 'Veg' : 'Non-veg'
    filter.diet = filter.diet === x ? '' : x
  } else if (i === 3) filter.method = filter.method === 'No cooking' ? '' : 'No cooking'
  else filter.meal = filter.meal === cats[i - 3] ? '' : cats[i - 3]
  render()
}
