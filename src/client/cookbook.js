const nav = ['Our Cookbook', 'Weekly Menu', 'Basket', 'My Recipe Shelf']
window.onpopstate = () => {
  if (cooking) stopCooking()
  if (S?.offline) return offlineShelf()
  if (S) go(sectionId(location.pathname))
  else startLogin()
}
function go(i, folder = '') {
  if (location.pathname !== sectionPaths[i]) history.pushState(null, '', sectionPaths[i])
  page = i
  collection = folder
  q = ''
  filter = {}
  D.close()
  render()
  scrollTo(0, 0)
}
function render() {
  if (location.pathname !== sectionPaths[page]) history.replaceState(null, '', sectionPaths[page])
  const title = nav[page] || { 4: 'Nutrition', 6: 'My Pantry', 7: 'Popular Chefs' }[page]
  document.title = title + ' · Cozy Cookbook'
  $('header').innerHTML =
    '<div><div class=brand>' +
    I('kitten') +
    'Cozy Cookbook</div><nav>' +
    nav
      .map((label, i) => {
        const active = page === i || (page === 6 && i === 2)
        const icon = ['cookbook', 'calendar-days', 'shopping-basket', 'shelf'][i]
        const short = ['Cookbook', 'Menu', 'Basket', 'Shelf'][i]
        return `<button type="button" onclick="go(${i})" aria-label="${label}"
        ${active ? 'class="active" aria-current="page"' : ''}>
        ${I(icon)}<span class="navFull">${label}</span><span class="navShort">${short}</span>
      </button>`
      })
      .join('') +
    '</nav>' +
    row(
      postBell() +
        '<button class="avatar" aria-label="My profile" onclick="profile()">' +
        portrait(S) +
        '</button>',
    ) +
    '</div>' +
    (S.demo
      ? '<aside class="demoNotice"><span><strong>Demo mode</strong> · Your sample cookbook is temporary.</span>' +
        B('Exit demo', 'signOut()', 'x') +
        '</aside>'
      : '')
  if (page === 7) return chefPage()
  if (page === 6) return pantryPage()
  if (page === 2) return shopping()
  const writeRecipe = page === 1 ? '' : B('Write a recipe', 'edit()', 'plus', 'primary')
  const actions =
    page === 0
      ? B('Popular Chefs', 'go(7)', 'toque', 'chefLink') + writeRecipe
      : page === 3
        ? '<div class="shelfActions">' +
          writeRecipe +
          B('Drafts', 'openDrafts()', 'pencil') +
          B('Offline recipes', 'offlineShelf()', 'book-open') +
          B('My Notes', 'myNotes()', 'pencil', 'mint') +
          '</div>'
        : writeRecipe
  M.innerHTML =
    '<div class="row between"><h1>' + title + I('berries') + '</h1>' + actions + '</div>'
  if (page === 1) return planner()
  if (page === 4) return nutrition()
  if (page === 3) M.innerHTML += shelfFolders()
  M.innerHTML +=
    '<div class=tools><div class=search>' +
    I('search') +
    '<input type=search aria-label="Search recipes, cuisines or ingredients" placeholder="Search recipes…" value="' +
    E(q) +
    '" oninput="q=this.value;cards()"></div>' +
    B('Filters', 'filters()', 'sliders-horizontal') +
    B('What can I cook?', 'pantry()', 'chef-hat', 'mint') +
    '</div><div class=chips>' +
    filterChips() +
    '</div>' +
    filterSummary() +
    '<div class=grid></div>'
  cards()
  if (page === 3) {
    const active = $('.shelfOptions [aria-pressed=true]')
    if (active?.parentElement)
      active.parentElement.scrollLeft =
        active.offsetLeft - (active.parentElement.clientWidth - active.offsetWidth) / 2
  }
}
function cover(v) {
  return (
    '<div class=cover>' +
    ((S.offline && /^data:image\/(webp|jpeg);base64,[a-zA-Z0-9+/=]+$/.test(v.photo)) ||
    String(v.photo).match(/^\/(p|media)\/[a-z0-9-]+$/)
      ? '<img loading=lazy src="' + v.photo + '" alt="">'
      : I('chef-hat')) +
    '</div>'
  )
}
function meta(v) {
  return (
    '<div class=meta><span class="' +
    (v.veg ? 'veg' : 'nonveg') +
    '"><i class=dot></i>' +
    (v.veg ? 'Veg' : 'Non-veg') +
    '</span><span>' +
    I('clock') +
    E(v.time) +
    ' min</span>' +
    (hasValue(v.kcal) ? '<span>' + I('flame') + E(v.kcal) + ' kcal</span>' : '') +
    '</div>'
  )
}
function ribbon(r) {
  let saved = P.collections.Favorites.includes(r.id)
  return (
    '<button type="button" class="mark" aria-pressed="' +
    saved +
    '" aria-label="Favorite ' +
    E(V(r).title) +
    '" title="' +
    (saved ? 'Remove from favorites' : 'Save to favorites') +
    '" onclick="event.stopPropagation();favorite(\'' +
    r.id +
    '\')">' +
    I('heart') +
    '</button>'
  )
}
function cards() {
  const shelf = page === 3 ? shelfIds(collection) : null
  const query = cuisineKey(q)
  let f = filter
  $('.grid').innerHTML =
    R.filter((r) => {
      let v = V(r)
      return (
        !r.hidden &&
        (!f.meal || f.meal === recipeMeal(v)) &&
        (!f.cuisine || cuisineKey(v.cuisine) === cuisineKey(f.cuisine)) &&
        (!f.mine || r.mine) &&
        (!f.diet || v.veg === (f.diet === 'Veg')) &&
        (!f.method || recipeMethod(v) === f.method) &&
        (!f.time || +v.time <= +f.time) &&
        (!f.kcal || (hasValue(v.kcal) && +v.kcal <= +f.kcal)) &&
        (!query ||
          cuisineKey([v.title, v.cuisine, v.ing, r.creator, v.by].join(' ')).includes(query)) &&
        (!shelf || shelf.has(r.id))
      )
    })
      .map((r, i) => {
        let v = V(r),
          id = "'" + r.id + "'",
          name = v.by || r.creator
        return (
          '<article tabindex=0 onkeydown="if(event.target===this&&event.key===\'Enter\')this.click()" onclick="detail(' +
          id +
          ')">' +
          cover(v) +
          ribbon(r) +
          '<div class=body><h3>' +
          E(v.title) +
          '</h3>' +
          recipeLabels(r, v) +
          meta(v) +
          '<div class=foot><small>' +
          I('berries').replace('class="berries"', 'class="flowers"') +
          'From ' +
          E(name) +
          '’s kitchen</small><small>' +
          (r.reviews.length
            ? '★ ' +
              (r.reviews.reduce((s, x) => s + Number(x.rating), 0) / r.reviews.length).toFixed(1)
            : I('cooking-pot') + E(recipeMeal(v))) +
          '</small></div></div></article>'
        )
      })
      .join('') ||
    '<section class="panel basketEmpty emptyRecipes">' +
      I('meadow') +
      (activeFilters() || q
        ? '<h2>No matching recipes</h2><p>Try a different search or clear your filters.</p>'
        : '<h2>No recipes here yet.</h2>') +
      '</section>'
}
