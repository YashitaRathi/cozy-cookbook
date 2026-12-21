function quick(i) {
  if (!i) {
    filter = {}
    q = ''
  } else if (i < 3) {
    let x = i === 1 ? 'Veg' : 'Non-veg'
    filter.diet = filter.diet === x ? '' : x
  } else filter.meal = filter.meal === cats[i - 2] ? '' : cats[i - 2]
  render()
}
