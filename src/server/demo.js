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
    {
      title: 'Kanda batata poha',
      meal: 'Quick Bites',
      cuisine: 'Indian',
      method: 'Cooking',
      prep: 10,
      cook: 15,
      serves: 2,
      description:
        'A Maharashtrian breakfast of fluffy flattened rice, potato, onion and crunchy peanuts.',
      sourceUrl: 'https://www.indianhealthyrecipes.com/poha-recipe-kanda-batata-poha/',
      ingredients: [
        '1½ cups thick poha',
        '1 medium onion',
        '1 medium potato',
        '¼ cup peanuts',
        '2 tbsp oil',
        '¾ tsp mustard seeds',
        '¾ tsp cumin seeds',
        '1–2 green chilies',
        '8 curry leaves',
        '¼ tsp turmeric',
        '½ tsp salt',
        '1 tbsp lemon juice',
        '2 tbsp coriander leaves',
        { text: '1 tsp sugar', optional: true },
        { text: '2 tbsp sev', optional: true },
      ],
      utensils: ['Colander', 'Lidded frying pan', 'Spatula'],
      steps: [
        'Rinse the thick rice flakes briefly in a colander, drain well and leave them to soften while you prep the vegetables.',
        'Dice the onion and potato. Toast the peanuts in a little oil and reserve them.',
        'Heat the remaining oil, bloom the mustard and cumin seeds, then stir in the curry leaves, chilies and onion.',
        'Add the potato cubes, cover and cook until tender. Stir in turmeric, salt and optional sugar.',
        'Fold the softened rice flakes into the pan and steam gently for a few minutes. Add a splash of water if needed.',
        'Finish with lemon, coriander and the toasted peanuts. Add sev just before serving, if desired.',
      ],
      tips: 'Use medium or thick poha rather than delicate thin flakes.',
    },
    {
      title: 'Malai kofta',
      meal: 'Main Course',
      cuisine: 'North Indian',
      method: 'Cooking',
      prep: 25,
      cook: 35,
      serves: 4,
      description: 'Golden paneer-potato dumplings served in a smooth tomato and cashew gravy.',
      sourceUrl: 'https://www.indianhealthyrecipes.com/malai-kofta-recipe/',
      ingredients: [
        { text: 'For the koftas', section: true },
        '200 g paneer',
        '100 g cooked potato',
        '2½ tbsp cornstarch',
        '1 tsp grated ginger',
        '1 green chili',
        '½ tsp garam masala',
        '½ tsp salt',
        '1 tbsp coriander leaves',
        'Oil for frying',
        { text: 'For the gravy', section: true },
        '1½ tbsp ghee',
        '2 green cardamoms',
        '1½ cups sliced onion',
        '1 tbsp ginger-garlic paste',
        '350 g tomatoes',
        '18 cashews',
        '¾ tsp Kashmiri chili powder',
        '1 tsp coriander powder',
        '½ tsp garam masala',
        '¾ tsp salt',
        '2 tbsp butter',
        '1½ tsp kasuri methi',
        '¼ cup fresh cream',
        '1½ cups water',
        { text: '1 tsp sugar', optional: true },
      ],
      utensils: ['Saucepan', 'Blender', 'Mixing bowl', 'Deep frying pan'],
      steps: [
        'Soften the sliced onion with cardamom in ghee. Stir in ginger-garlic paste, tomatoes, cashews and salt, and cook until the vegetables collapse.',
        'Season with chili powder, coriander and garam masala. Let the mixture cool, blend it with some water and strain for a silky sauce.',
        'Simmer the purée with butter and enough water to reach a pourable consistency. Finish with cream and crushed kasuri methi.',
        'Grate the cooled potato and paneer into a bowl. Mix in ginger, chili, coriander, salt, garam masala and cornstarch to make a firm mixture.',
        'Roll the mixture into small dumplings. Test one in hot oil, add a little extra starch if it breaks apart, then fry the remaining koftas until golden.',
        'Arrange the koftas in warm gravy at the last moment. Serve with rice, naan or roti.',
      ],
      tips: 'The potato and paneer should be as dry as possible; keep the koftas separate until serving.',
    },
    {
      title: 'Eggless Christmas fruit cake',
      meal: 'Dessert',
      cuisine: 'British',
      method: 'Baking',
      prep: 20,
      cook: 40,
      serves: 8,
      description: 'An alcohol-free, egg-free festive cake filled with dried fruit and nuts.',
      sourceUrl: 'https://www.indianhealthyrecipes.com/eggless-christmas-fruit-cake-recipe/',
      ingredients: [
        { text: 'Fruit and nuts', section: true },
        '40 g raisins',
        '30 g dried apricots',
        '60 g glacé cherries',
        '20 g dried cranberries',
        '20 g candied citrus peel',
        '100 g mixed nuts',
        { text: 'Cake batter', section: true },
        '180 ml hot water',
        '210 g all-purpose flour',
        '170 g brown sugar',
        '80 ml oil or melted butter',
        '120 ml orange juice',
        '1 tbsp vanilla extract',
        '1 tbsp vinegar',
        '1 tsp baking soda',
        '¼ tsp salt',
        '1 tsp cinnamon',
        '¼ tsp ground cloves',
        '¼ tsp nutmeg',
      ],
      utensils: ['8-inch cake tin', 'Mixing bowls', 'Sieve', 'Spatula', 'Cooling rack'],
      steps: [
        'Chop the dried fruit, cherries and nuts, keeping the cherries and nuts separate. Soften the other fruit and peel with hot water and allow it to cool completely.',
        'Line an 8-inch tin and heat the oven to 170°C. Stir sugar, oil, orange juice, vanilla and vinegar into the cooled soaked fruit.',
        'Sift the flour, baking soda, salt and ground spices into a separate bowl.',
        'Combine the wet and dry mixtures with a spatula just until no dry flour remains, then fold in the cherries and nuts.',
        'Transfer the batter into the lined tin. Bake for approximately 35–40 minutes, checking the center with a skewer.',
        'Rest in the tin for 10–15 minutes before turning onto a rack. Slice when completely cool.',
      ],
      tips: 'Baking time varies by oven and tin size; check the center before removing the cake.',
    },
    {
      title: 'Chole tikki chaat',
      meal: 'Snacks',
      cuisine: 'North Indian',
      method: 'Frying',
      prep: 25,
      cook: 35,
      serves: 4,
      description:
        'Crisp potato patties over spiced chickpeas, finished with tangy chutneys and fresh toppings.',
      sourceUrl: 'https://www.indianhealthyrecipes.com/chaat-tikki/',
      ingredients: [
        { text: 'Chole', section: true },
        '1¼ cups dried chickpeas, soaked overnight',
        '1 tbsp oil',
        '1 bay leaf',
        '1 black cardamom',
        '1 tbsp minced garlic',
        '1 tsp grated ginger',
        '1 green chili',
        '¾ tsp Kashmiri chili powder',
        '1 tsp garam masala',
        '1 tbsp coriander powder',
        '¾ tsp cumin powder',
        '¾ tsp fennel powder',
        '½ tsp salt',
        '¾ tsp black salt',
        '1 tbsp tamarind paste',
        '1 tbsp jaggery',
        '1 tbsp kasuri methi',
        { text: 'Potato patties', section: true },
        '450 g potatoes',
        '½ cup breadcrumbs or powdered poha',
        '1 tsp chaat masala',
        '¾ tsp garam masala',
        '1 tsp grated ginger',
        '½ tsp salt',
        '2 tbsp coriander leaves',
        '2 tbsp oil, plus more if needed',
        { text: 'To serve', section: true },
        '½ cup tamarind chutney',
        '½ cup green coriander chutney',
        '½ cup chopped onion',
        '½ cup coriander leaves',
        { text: '¼ cup sev', optional: true },
        { text: '½ cup pomegranate arils', optional: true },
      ],
      utensils: ['Pressure cooker or saucepan', 'Masher', 'Nonstick frying pan', 'Spatula'],
      steps: [
        'Heat oil with bay leaf, cardamom, ginger, garlic and chili. Add the soaked chickpeas, spices and sufficient water, then pressure-cook until completely tender, following your cooker’s directions.',
        'Mash a few of the cooked chickpeas into the sauce to thicken it. Simmer with tamarind, jaggery, black salt and fenugreek until the flavors combine.',
        'Boil the potatoes until just tender, let them cool and grate or mash. Mix with the spices, herbs and only as much binder as needed to form patties.',
        'Divide into eight flat patties. Pan-fry them in batches until both sides are crisp and golden.',
        'Divide the hot chickpea mixture among four plates. Add two patties per plate and drizzle on both chutneys.',
        'Finish with onion, coriander and optional sev or pomegranate. Serve right away while the patties are crisp.',
      ],
    },
  ].map(({ ingredients, steps, ...v }, i) => {
    const author = i === 6 ? guest : chef
    const parts = ingredients.map((item) => (typeof item === 'string' ? { text: item } : item))
    const recipe = {
      id: uuid(),
      creator: author.name,
      owner: author.uid,
      private: false,
      versions: [
        {
          ...v,
          serves: v.serves || 2,
          veg: true,
          time: v.prep + v.cook,
          ing: parts
            .filter((part) => !part.section)
            .map((part) => part.text)
            .join('\n'),
          parts,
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
  // Keep the new Indian recipes at the front while preserving the original demo fixtures.
  const indianRecipes = recipes.splice(7)
  guest.personal.collections['Indian favorites'] = indianRecipes.map((recipe) => recipe.id)
  recipes.unshift(...indianRecipes)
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
