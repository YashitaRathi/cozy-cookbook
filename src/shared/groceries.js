function ingredientKey(text) {
  // Ignore measurements and common preparation words, retaining compound names.
  return text
    .toLowerCase()
    .normalize('NFKC')
    .split(/[,;(]/)[0]
    .replace(/^[\s\d./⁄–—-]+/, '')
    .replace(
      /^(?:a |an )?(?:kg|g|mg|grams?|kilograms?|ml|l|litres?|liters?|oz|lbs?|cups?|tbsps?|tsps?|tablespoons?|teaspoons?|pinch(?:es)?|cloves?|bunch(?:es)?|cans?|pieces?)\b\.?\s+(?:of\s+)?/,
      '',
    )
    .replace(/[-\s]+/g, ' ')
    .trim()
    .replace(
      /^(?:(?:a|an|large|small|medium|fresh|ripe|finely|roughly|thinly|chopped|diced|sliced|minced|grated|peeled|crushed) )+/,
      '',
    )
    .replace(/ (?:chopped|diced|sliced|minced|grated|peeled|to taste|as needed)$/, '')
    .replace(/(tomato|potato|mango)es$/, '$1')
    .replace(/ies$/, 'y')
    .replace(/(ch|sh|x)es$/, '$1')
    .replace(/([^su])s$/, '$1')
}

// Keep existing lists readable, including the old repeated-recipe multiplier.
function groceryParts(row) {
  if (row.quantity) return row
  const match = row.item
    .trim()
    .match(
      /^((?:[\d.\/¼½¾⅓⅔⅛⅜⅝⅞–-]+(?:\s+\d+\/\d+)?|an?)(?:\s*(?:kg|g|mg|grams?|kilograms?|ml|l|litres?|liters?|oz|lbs?|cups?|tbsps?|tsps?|tablespoons?|teaspoons?|pinch(?:es)?|cloves?|bunch(?:es)?|cans?|pieces?)\b\.?)?)\s+(?:of\s+)?(.+)$/i,
    )
  const count = row.count || 1
  const quantity = match ? (count > 1 ? count + ' × ' + match[1] : match[1]) : String(count)
  return { ...row, item: match ? match[2] : row.item, quantity }
}
function productKey(item) {
  return ingredientKey(item) || item.trim().toLowerCase()
}
