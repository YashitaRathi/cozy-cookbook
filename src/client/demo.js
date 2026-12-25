// This file is bundled only into the static /demo document. Each tab owns its data.
const demoProgress = new Map()
const draftRecords = new Map()
const demoDrafts = {
  put(record) {
    draftRecords.set(record.key, structuredClone(record))
  },
  delete([, key]) {
    draftRecords.delete(key)
  },
  index() {
    return { getAll: () => structuredClone([...draftRecords.values()]) }
  },
}
let demoSequence = 0
const sampleId = () => 'demo-' + ++demoSequence
const sampleChef = {
  uid: 'alba',
  name: 'Alba',
  bio: 'Fresh herbs, bright salads and something sweet for the weekend.',
}

function startDemo() {
  // History may restore an old page from the browser's back-forward cache.
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) location.reload()
  })
  const today = new Date()
  const monday = new Date(today)
  monday.setDate(today.getDate() - ((today.getDay() + 6) % 7))
  const comments = [
    'A splash of pasta water made the pesto silky.',
    'The banana kept these lovely and soft.',
    'Delicious with warm naan.',
    'I packed the dressing separately for lunch.',
    'I made these in little jam jars for a picnic.',
    'Fresh basil at the end makes all the difference.',
    'A little extra cucumber gave this a nice crunch.',
    'The sunflower seeds give the crust a wonderful texture.',
    'I served this warm with extra lemon zest.',
  ]
  // Illustrative per-serving values for the nutrition screens.
  const nutrition = [
    [485, 15, 68, 17],
    [345, 8, 58, 9],
    [475, 36, 13, 31],
    [410, 13, 49, 18],
    [260, 3, 17, 20],
    [530, 22, 70, 18],
    [540, 37, 53, 20],
    [220, 8, 38, 4],
    [225, 7, 29, 9],
  ]
  R = demoRecipes.map(({ ingredients, steps, cook, prep, ...dish }, i) => {
    const [kcal, protein, carbs, fat] = nutrition[i]
    const mine = [0, 4, 7].includes(i)
    const creator = mine ? 'Maya' : sampleChef.name
    return {
      id: sampleId(),
      mine,
      creator,
      owner: mine ? 'guest' : sampleChef.uid,
      versions: [
        {
          ...dish,
          prep,
          cook,
          time: prep + cook,
          by: creator,
          date: Date.now() - (i + 1) * 86400000,
          kcal,
          protein,
          carbs,
          fat,
          ing: ingredients.join('\n'),
          steps: steps.join('\n'),
        },
      ],
      reviews: [
        {
          reviewId: sampleId(),
          name: mine ? 'Alba' : 'Sam',
          rating: i % 3 ? 5 : 4,
          version: 1,
          text: comments[i],
        },
      ],
    }
  })
  const plan = {}
  for (const [i, index] of [0, 3, 2, 8, 5, 6, 1].entries()) {
    const date = new Date(monday)
    date.setDate(monday.getDate() + i)
    const recipe = R[index]
    plan[day(date)] = [{ id: recipe.id, meal: V(recipe).meal }]
  }
  P = {
    plan,
    log: [],
    cooked: {},
    notes: {
      [R[0].id]: 'Save a little pasta water before draining. Add the rocket just before serving.',
    },
    collections: {
      Favorites: [R[0].id, R[1].id, R[6].id],
      'Weeknight dinners': [R[0].id, R[2].id, R[5].id],
      'Weekend brunch': [R[1].id, R[4].id, R[7].id],
    },
    pantry: [
      { name: 'Farfalle', group: 'Grains & pulses' },
      { name: 'Vegetarian basil pesto', group: 'Other' },
      { name: 'Cherry tomatoes', group: 'Vegetables' },
      { name: 'Rocket', group: 'Vegetables' },
      { name: 'Flour', group: 'Grains & pulses' },
      { name: 'Garam masala', group: 'Spices' },
      { name: 'Milk', group: 'Dairy & eggs', stockId: 'milk' },
      { name: 'Lemon', group: 'Fruits' },
    ],
    list: [
      { item: 'Blueberries', quantity: '1 cup' },
      { item: 'Salmon fillets', quantity: '2' },
      { item: 'Fresh basil', quantity: '1 bunch' },
      { item: 'Milk', quantity: '1 litre', done: true, stockId: 'milk' },
    ],
  }
  S = {
    uid: 'guest',
    name: 'Maya',
    bio: 'Weekend baker and pasta enthusiast.',
    p: P,
    recipes: R,
    news: [
      {
        postId: sampleId(),
        kind: 'reviewed',
        actor: 'Alba',
        title: V(R[0]).title,
        id: R[0].id,
        at: Date.now() - 3600000,
        read: false,
      },
    ],
  }
  S.chefs = popularChefs([sampleChef], R)
  page = sectionId(currentSection())
  $('header').insertAdjacentHTML(
    'beforebegin',
    `<aside class="demoBar" aria-label="Demo controls">
  <strong>Demo</strong><span>Changes reset on refresh.</span>
  ${B('Reset', 'location.replace("/demo")', '', 'plain', 'Reset demo')}
  ${B('Exit demo', 'exitDemo()', '', 'mint')}</aside>`,
  )
  render()
}

function exitDemo() {
  location.replace('/login')
}

function demoBasket(list) {
  if (list.length === P.list.length)
    list.forEach((item, i) => {
      const old = P.list[i]
      if (!!old.done === !!item.done && old.item === item.item) return
      if (old.stockId) P.pantry = P.pantry.filter((x) => x.stockId !== old.stockId)
      delete item.stockId
      if (item.done && !P.pantry.some((x) => productKey(x.name) === productKey(item.item))) {
        item.stockId = sampleId()
        P.pantry.push({ name: item.item, group: 'Other', stockId: item.stockId })
      }
    })
  P.list = list
}

// Same result shape as the account client, with no network fallback.
async function request(action, data, id) {
  const r = find(id)
  switch (action) {
    case 'personal':
      P.collections = data.collections
      P.plan = data.plan
      P.log = data.log
      break
    case 'basket':
      demoBasket(data.list)
      break
    case 'addStock':
      P.pantry.push(...data)
      break
    case 'removeStock':
      P.pantry = P.pantry.filter((x) => x.name !== data.name || x.group !== data.group)
      break
    case 'note':
      if (data === null) delete P.notes[id]
      else P.notes[id] = data
      break
    case 'cooked':
      P.cooked[id] = Date.now()
      break
    case 'upload':
      return {
        key: 'data:image/' + (data.startsWith('/9j/') ? 'jpeg' : 'webp') + ';base64,' + data,
      }
    case 'profile':
      if (!data.name.trim()) return { error: 'Enter a display name.' }
      S.name = data.name.trim()
      S.avatar = data.avatar
      S.bio = data.bio
      break
    case 'markRead':
      for (const post of S.news) if (data.includes(post.postId)) post.read = true
      break
    case 'clearPosts':
      S.news = S.news.filter((x) => !data.includes(x.postId))
      break
    case 'save': {
      const { base, ...fields } = data
      const version = { ...fields, by: S.name, date: Date.now() }
      if (id) {
        if (!r?.mine) return { error: 'Choose Add my own twist to make a copy.' }
        r.versions.push(version)
        r.private = !!version.private
      } else
        R.unshift({
          id: sampleId(),
          mine: true,
          creator: find(base)?.creator || S.name,
          base,
          owner: S.uid,
          private: !!version.private,
          versions: [version],
          reviews: [],
        })
      break
    }
    case 'deleteRecipe':
      if (!r?.mine) return { error: 'Only your own recipes can be removed.' }
      R.splice(R.indexOf(r), 1)
      delete P.notes[id]
      delete P.cooked[id]
      for (const key in P.collections)
        P.collections[key] = P.collections[key].filter((x) => x !== id)
      for (const key in P.plan) P.plan[key] = P.plan[key].filter((x) => x.id !== id)
      S.news = S.news.filter((x) => x.id !== id)
      break
    case 'review':
      if (!data.rating || !data.text.trim()) return { error: 'Choose a rating and write a review.' }
      r.reviews.unshift({
        ...data,
        rating: Number(data.rating),
        reviewId: sampleId(),
        name: S.name,
        mine: true,
        version: r.versions.length,
      })
      break
    case 'deleteReview':
      r.reviews = r.reviews.filter((x) => !x.mine || x.reviewId !== data)
      break
    default:
      return { error: 'This action requires a signed-in account.' }
  }
  S.chefs = popularChefs([sampleChef], R)
  return S
}
