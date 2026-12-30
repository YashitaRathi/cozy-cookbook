import { digest, uuid } from './accounts.js'

// Guest cookbooks are never stored in the production bucket. Each visitor gets a
// fresh, in-memory copy with a fixed lifetime and bounded storage.
const lifetime = 60 * 60 * 1000
const maxSessions = 64
const maxBookSize = 512 * 1024
const sessions = new Map()

function prune(now) {
  for (const [token, session] of sessions) if (session.until <= now) sessions.delete(token)
}

export function findDemo(token, now = Date.now()) {
  prune(now)
  return sessions.get(token)
}

export function closeDemo(token) {
  sessions.delete(token)
}

export async function createDemo(now = Date.now()) {
  prune(now)
  if (sessions.size >= maxSessions) return null
  const token = 'demo-' + uuid()
  const guest = {
    uid: uuid(),
    name: 'Guest Cook',
    email: 'guest@example.invalid',
    verified: true,
    personal: {
      list: [
        { item: 'Cherry tomatoes', quantity: '250 g' },
        { item: 'Yogurt', quantity: '200 g' },
      ],
      notes: {},
      collections: { Favorites: [], 'Weeknight favorites': [] },
      plan: {},
      log: [],
      pantry: [
        { name: 'Garlic', group: 'Vegetables' },
        { name: 'Lemon', group: 'Fruits' },
        { name: 'Chickpeas', group: 'Grains & pulses' },
        { name: 'Olive oil', group: 'Other' },
        { name: 'Rice', group: 'Grains & pulses' },
      ],
    },
    news: [],
  }
  const chef = {
    uid: uuid(),
    name: 'Maya',
    email: 'maya@example.invalid',
    verified: true,
    bio: 'Easy recipes for slow mornings and cozy evenings.',
  }
  const recipes = [
    {
      title: 'Lemon chickpea salad',
      meal: 'Salad',
      cuisine: 'Mediterranean',
      method: 'No cooking',
      prep: 10,
      cook: 0,
      description: 'A bright, crunchy lunch with pantry-friendly ingredients.',
      ingredients: ['1 can chickpeas', '1 cucumber', '1 lemon', '1 tbsp olive oil'],
      steps: [
        'Drain the chickpeas and dice the cucumber.',
        'Mix with lemon juice and olive oil. Season to taste.',
      ],
      tips: 'Let the salad rest for a few minutes before serving.',
    },
    {
      title: 'Garlic tomato pasta',
      meal: 'Main Course',
      cuisine: 'Italian',
      method: 'Cooking',
      prep: 10,
      cook: 15,
      description: 'A simple weeknight pasta with a silky tomato sauce.',
      ingredients: ['200 g pasta', '250 g cherry tomatoes', '3 cloves garlic', '2 tbsp olive oil'],
      steps: [
        'Cook the pasta according to the packet instructions.',
        'Sauté chopped garlic and halved tomatoes in olive oil until soft.',
        'Toss with the drained pasta and a splash of pasta water.',
      ],
    },
    {
      title: 'Cinnamon apple oats',
      meal: 'Quick Bites',
      cuisine: 'American',
      method: 'Cooking',
      prep: 5,
      cook: 10,
      description: 'Warm breakfast oats with apples and a little cinnamon.',
      ingredients: ['1 cup oats', '1 apple', '2 cups milk', '1 tsp cinnamon'],
      steps: [
        'Dice the apple and stir it into oats, milk and cinnamon.',
        'Simmer, stirring occasionally until the oats are creamy.',
      ],
    },
    {
      title: 'Paneer veggie rice bowl',
      meal: 'Main Course',
      cuisine: 'Indian',
      method: 'Cooking',
      prep: 10,
      cook: 20,
      description: 'Golden paneer and colorful vegetables over fluffy rice.',
      ingredients: ['1 cup rice', '200 g paneer', '1 bell pepper', '2 cloves garlic'],
      steps: [
        'Cook the rice.',
        'Sauté diced paneer, pepper and garlic until golden.',
        'Serve over the rice.',
      ],
    },
    {
      title: 'Berry yogurt cups',
      meal: 'Dessert',
      cuisine: 'Fusion',
      method: 'No cooking',
      prep: 10,
      cook: 0,
      description: 'Layers of creamy yogurt, berries and toasted oats.',
      ingredients: ['200 g yogurt', '1 cup berries', '2 tbsp toasted oats'],
      steps: ['Spoon yogurt and berries into glasses.', 'Scatter toasted oats over the top.'],
    },
    {
      title: 'Lemon mint cooler',
      meal: 'Drinks',
      cuisine: 'Indian',
      method: 'No cooking',
      prep: 5,
      cook: 0,
      description: 'A little something refreshing for the afternoon.',
      ingredients: ['1 lemon', '1 handful mint', '2 cups water'],
      steps: ['Squeeze lemon into a jug.', 'Add water and lightly crushed mint. Serve chilled.'],
    },
    {
      title: 'Crispy garlic toast',
      meal: 'Snacks',
      cuisine: 'Italian',
      method: 'Roasting',
      prep: 5,
      cook: 5,
      description: 'A quick snack from your own kitchen.',
      ingredients: ['2 slices bread', '1 clove garlic', '1 tbsp butter'],
      steps: ['Spread garlic butter over bread.', 'Toast until the edges are golden.'],
    },
  ].map(({ ingredients, steps, ...v }, i) => {
    const author = i === 6 ? guest : chef
    const recipe = {
      id: uuid(),
      creator: author.name,
      owner: author.uid,
      private: false,
      versions: [
        {
          ...v,
          serves: 2,
          veg: true,
          time: v.prep + v.cook,
          ing: ingredients.join('\n'),
          parts: ingredients.map((text) => ({ text })),
          steps: steps.join('\n'),
          instructions: steps.map((text) => ({ text })),
          by: author.name,
          date: now,
        },
      ],
      reviews:
        i === 0
          ? [
              {
                reviewId: uuid(),
                authorId: guest.uid,
                name: guest.name,
                version: 1,
                rating: 5,
                text: 'Fresh, easy and perfect for lunch!',
              },
            ]
          : [],
    }
    return recipe
  })
  guest.personal.collections.Favorites = [recipes[0].id, recipes[1].id]
  guest.personal.collections['Weeknight favorites'] = [recipes[1].id, recipes[3].id]
  guest.personal.notes[recipes[1].id] = 'Save a little pasta water for the sauce.'
  const today = new Date(now).toISOString().slice(0, 10)
  guest.personal.plan[today] = [
    { id: recipes[0].id, date: today, meal: 'Salad' },
    { id: recipes[3].id, date: today, meal: 'Main Course' },
  ]
  const until = now + lifetime
  const key = await digest(token)
  let book = JSON.stringify({
    users: [guest, chef],
    recipes,
    sessions: [{ uid: guest.uid, key, until }],
  })
  let revision = 0
  if (sessions.size >= maxSessions) return null
  const bucket = {
    get(k) {
      return k === 'book' ? { json: () => JSON.parse(book), etag: String(revision) } : null
    },
    put(k, value, options) {
      if (
        k !== 'book' ||
        value.length > maxBookSize ||
        options?.onlyIf?.etagMatches !== String(revision)
      )
        return false
      book = value
      revision++
      return true
    },
  }
  sessions.set(token, { bucket, until })
  return token
}
