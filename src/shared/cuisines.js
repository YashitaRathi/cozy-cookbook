// The editor and the API use the same fixed menu. A blank value means no cuisine was chosen.
const popularCuisines = [
  'American',
  'Brazilian',
  'British',
  'Caribbean',
  'Chinese',
  'Ethiopian',
  'Filipino',
  'French',
  'Fusion',
  'German',
  'Greek',
  'Indian',
  'Indo-Chinese',
  'Indonesian',
  'Italian',
  'Japanese',
  'Korean',
  'Lebanese',
  'Malaysian',
  'Mediterranean',
  'Mexican',
  'Middle Eastern',
  'Moroccan',
  'Nepali',
  'North Indian',
  'Pakistani',
  'Persian',
  'South Indian',
  'Spanish',
  'Sri Lankan',
  'Thai',
  'Turkish',
  'Vietnamese',
]

function cuisineKey(name) {
  return (name || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

function cuisineName(value) {
  if (value == null || value === '') return ''
  if (typeof value !== 'string') return null
  const key = value.trim().toLowerCase()
  if (!key) return ''
  return popularCuisines.find((name) => name.toLowerCase() === key) ?? null
}
