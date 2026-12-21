// Keys match the page IDs used by the cookbook navigation.
const sectionPaths = {
  0: '/cookbook',
  1: '/weekly-menu',
  2: '/basket',
  3: '/my-recipe-shelf',
  4: '/nutrition',
  6: '/pantry',
  7: '/popular-chefs',
}
function sectionId(path) {
  return Number(Object.keys(sectionPaths).find((id) => sectionPaths[id] === path) ?? 0)
}
