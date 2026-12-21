export function popularChefs(users, recipes) {
  const chefs = new Map(
    users
      .filter((u) => !u.disabled)
      .map((u) => [
        u.uid,
        {
          name: u.name,
          bio: u.bio || '',
          avatar: u.avatar || '',
          count: 0,
          stars: 0,
          reviews: 0,
          top: [],
        },
      ]),
  )
  for (const recipe of recipes) {
    const chef = chefs.get(recipe.owner)
    if (!chef || recipe.hidden || recipe.private) continue
    chef.count++
    const ratings = recipe.reviews
      .filter((x) => !x.private)
      .map((x) => Number(x.rating))
      .filter((n) => n >= 1 && n <= 5)
    if (!ratings.length) continue
    const stars = ratings.reduce((sum, n) => sum + n, 0)
    chef.stars += stars
    chef.reviews += ratings.length
    chef.top.push({ id: recipe.id, average: stars / ratings.length, reviews: ratings.length })
  }
  const rank = (a, b) => b.average - a.average || b.reviews - a.reviews
  return [...chefs.values()]
    .filter((c) => c.count > 5 && c.stars > 4 * c.reviews)
    .map(({ stars, top, ...c }) => ({
      ...c,
      average: stars / c.reviews,
      top: top.sort(rank).slice(0, 3),
    }))
    .sort(rank)
}
