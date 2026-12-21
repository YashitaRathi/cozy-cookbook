const recipeExample = `Lemon yogurt dip
Description: A quick dip for vegetables.
Cuisine: Greek
Meal: Snacks
Food type: Veg
Method: No cooking
Servings: 2
Prep time: 5 minutes
Cooking time: 0 minutes

Ingredients
- 1 cup plain yogurt
- 1 tbsp lemon juice
- 1 tsp chopped dill (optional)

Utensils
- Bowl
- Spoon

Steps
1. Spoon the yogurt into a bowl.
2. Stir in the lemon juice. Top with dill if using.

Tips
Serve chilled.`

function importPanel(draft) {
  return `<section class="importPanel">
    <input hidden type="file" accept=".txt,.md,.docx,.pdf" aria-label="Recipe file" onchange="readRecipeFile(this)">
    ${B(draft ? 'Choose another file' : 'Import recipe', 'this.previousElementSibling.click()', 'upload', 'mint')}
    <small>Text, Markdown, Word (.docx) or text-based PDF · up to 10 MB</small>
    <div role="status">${draft ? 'Check the ingredients and steps before saving. Review the defaults for any missing times or servings, and choose who can see the recipe.' : ''}</div>
    ${draft ? '<details><summary>Check original text</summary><pre data-original>' + E(draft.source) + '</pre></details>' : ''}
    <details><summary>How to format your file</summary>
      <p>Use one recipe per file. Put each ingredient and each step on a new line under separate Ingredients and Steps headings.</p>
      <a download="Cozy Cookbook template.txt" href="data:text/plain;charset=utf-8,${encodeURIComponent(recipeExample)}">Download example</a>
      <pre>${E(recipeExample)}</pre>
    </details>
  </section>`
}

async function readRecipeFile(input) {
  const file = input.files[0]
  if (!file) return
  input.value = ''
  const panel = input.closest('.importPanel')
  const status = panel.querySelector('[role=status]')
  const form = D.querySelector('.recipeEditor').closest('form')
  const button = panel.querySelector('button')
  button.disabled = true
  status.textContent = 'Reading your recipe…'
  try {
    if (file.size > 10000000) throw new RecipeFileError('Choose a file smaller than 10 MB.')
    const ext = file.name.split('.').pop().toLowerCase()
    if (!['txt', 'md', 'docx', 'pdf'].includes(ext))
      throw new RecipeFileError('Choose a TXT, MD, DOCX or PDF file.')
    const text =
      ext === 'docx'
        ? await wordRecipe(file)
        : ext === 'pdf'
          ? await pdfRecipe(file)
          : await file.text()
    const draft = parseRecipeFile(text, file.name)
    if (!input.isConnected || !D.open || form.querySelector('button.primary').disabled) return
    if (
      (form.dataset.changed ||
        panel.querySelector('pre[data-original]') ||
        form.querySelector('[type=file]').files.length) &&
      !confirm('Replace your current recipe draft with the imported recipe?')
    ) {
      status.textContent = 'Your current draft is unchanged.'
      return
    }
    edit('', false, draft)
  } catch (e) {
    status.textContent =
      e instanceof RecipeFileError
        ? e.message
        : 'Could not read this file. Try an unlocked document with selectable text or use the example format.'
  } finally {
    button.disabled = false
  }
}

class RecipeFileError extends Error {}
async function wordRecipe(file) {
  const { unzipSync, strFromU8 } = await import('/zip.mjs')
  let found = false
  const archive = unzipSync(new Uint8Array(await file.arrayBuffer()), {
    filter(entry) {
      if (entry.name !== 'word/document.xml' || found || entry.originalSize > 4000000) return false
      found = true
      return true
    },
  })
  if (!found) throw Error()
  const xml = strFromU8(archive['word/document.xml'])
  if (/<!DOCTYPE/i.test(xml)) throw Error()
  const doc = new DOMParser().parseFromString(xml, 'application/xml')
  if (doc.querySelector('parsererror')) throw Error()
  return Array.from(doc.getElementsByTagNameNS('*', 'p'), (p) =>
    Array.from(p.getElementsByTagNameNS('*', '*'), (node) => {
      if (node.localName === 't') return node.textContent
      if (node.localName === 'tab') return ' '
      if (['br', 'cr'].includes(node.localName)) return '\n'
      return ''
    }).join(''),
  ).join('\n')
}

// Keep columns separate when a printable recipe places both headings on one row.
function pdfLines(items) {
  const words = items
    .filter((i) => i.str.trim())
    .map((i) => ({ text: i.str.trim(), x: i.transform[4], y: i.transform[5], width: i.width }))
  const left = words.find((w) => /^ingredients:?$/i.test(w.text))
  const right =
    left &&
    words.find(
      (w) =>
        /^(method|steps|instructions|directions):?$/i.test(w.text) &&
        Math.abs(w.y - left.y) < 5 &&
        w.x > left.x + 60,
    )
  const groups = [[], [], [], []]
  let footer = false
  for (const w of words) {
    if (/^(Kitchen notes|Per serving|Cook’s tips)/i.test(w.text)) footer = true
    const group = footer ? 3 : !right || w.y > left.y + 5 ? 0 : w.x < right.x - 18 ? 1 : 2
    const rows = groups[group]
    const row = rows.at(-1)
    if (row && Math.abs(row[0].y - w.y) < 3) row.push(w)
    else rows.push([w])
  }
  return groups
    .flat()
    .map((row) => {
      row.sort((a, b) => a.x - b.x)
      if (
        row.length > 1 &&
        /^\d+$/.test(row[0].text) &&
        row[0].x + row[0].width + 7 < row[1].x &&
        right &&
        row[0].x >= right.x - 18
      )
        row[0].text += '.'
      return row
        .map((w, i) => (i && w.x > row[i - 1].x + row[i - 1].width + 1 ? ' ' : '') + w.text)
        .join('')
    })
    .join('\n')
}

async function pdfRecipe(file) {
  const pdf = await import('/pdf.mjs')
  pdf.GlobalWorkerOptions.workerSrc = '/pdf.worker.mjs'
  const task = pdf.getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
    isEvalSupported: false,
    useWorkerFetch: false,
  })
  try {
    const doc = await task.promise
    if (doc.numPages > 15) throw new RecipeFileError('Choose a single recipe of up to 15 pages.')
    const pages = []
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i)
      const { items } = await page.getTextContent()
      pages.push(pdfLines(items))
      page.cleanup()
    }
    if (!pages.join('').trim())
      throw new RecipeFileError(
        'This PDF has no selectable text. Try a text-based PDF or Word file.',
      )
    return pages.join('\n')
  } finally {
    await task.destroy()
  }
}

function recipeMinutes(value) {
  const match = value.match(
    /^(?:(\d+)\s*(?:hours?|hrs?|h)\s*)?(?:(\d+)\s*(?:minutes?|mins?|m)?)?$/i,
  )
  if (match && value) return Number(match[1] || 0) * 60 + Number(match[2] || 0)
}

function parseRecipeFile(source, filename) {
  if (source.length > 80000 || source.includes('\0'))
    throw new RecipeFileError('Choose a shorter text recipe.')
  const draft = { source, parts: [], instructions: [], utensils: [], tips: '', description: '' }
  const rows = source
    .split(/\r\n?|\n/)
    .map((x) =>
      x
        .trim()
        .replace(/^#+\s*/, '')
        .replace(/\*\*/g, '')
        .trim(),
    )
    .filter(Boolean)
  const printed = rows[0] === 'Cozy Cookbook'
  if (printed) rows.shift()
  const sections = {
    ingredients: 'parts',
    ingredient: 'parts',
    steps: 'instructions',
    instructions: 'instructions',
    directions: 'instructions',
    method: 'instructions',
    preparation: 'instructions',
    utensils: 'utensils',
    'utensils needed': 'utensils',
    equipment: 'utensils',
    tools: 'utensils',
    tips: 'tips',
    notes: 'tips',
    'cooking tips': 'tips',
    "cook's tips": 'tips',
    'cook’s tips': 'tips',
    description: 'description',
    nutrition: 'nutrition',
    'nutrition per serving': 'nutrition',
    'per serving': 'nutrition',
  }
  let section = '',
    numbered = false,
    optional = false
  function metadata(key, value) {
    const n = parseFloat(value)
    switch (key) {
      case 'title':
      case 'recipe':
      case 'recipe title':
      case 'recipe name':
        draft.title = value
        break
      case 'cuisine':
        draft.cuisine = cuisineName(value) || ''
        break
      case 'meal':
      case 'category':
      case 'meal type':
        draft.meal = mealCategories.find(
          (c) => c.toLowerCase().replace(/s$/, '') === value.toLowerCase().replace(/s$/, ''),
        )
        break
      case 'food type':
      case 'diet':
        if (/^(non[- ]?veg(etarian)?|veg(etarian)?|vegan)$/i.test(value))
          draft.veg = !/^non/i.test(value)
        break
      case 'method':
      case 'cooking method':
        draft.method = cookingMethods.find((m) => m.toLowerCase() === value.toLowerCase())
        if (!draft.method) {
          if (!/^no[- ]?cook(ing)?$/i.test(value)) return false
          draft.method = 'No cooking'
        }
        break
      case 'serves':
      case 'servings':
      case 'yield':
        if (Number.isInteger(n) && n > 0) draft.serves = n
        break
      case 'prep':
      case 'prep time':
      case 'preparation time':
        draft.prep = recipeMinutes(value)
        break
      case 'cook':
      case 'cooking':
      case 'cook time':
      case 'cooking time':
        draft.cook = recipeMinutes(value)
        break
      case 'time':
      case 'total time':
      case 'total':
        draft.time = recipeMinutes(value)
        break
      case 'calories':
      case 'kcal':
      case 'protein':
      case 'carbs':
      case 'carbohydrates':
      case 'fat':
      case 'fats':
        if (Number.isFinite(n) && n >= 0)
          draft[{ calories: 'kcal', carbohydrates: 'carbs', fats: 'fat' }[key] || key] = n
        break
      default:
        return false
    }
    return true
  }
  for (let i = 0; i < rows.length; i++) {
    let line = rows[i]
    if (printed) {
      if (/^Kitchen notes$/i.test(line)) break
      if (/^From .* kitchen$/.test(line)) continue
      const key = line.replace(/\s/g, '').toLowerCase()
      if (['servings', 'prep', 'cooking', 'total'].includes(key) && /^\d/.test(rows[i + 1])) {
        metadata(key, rows[++i])
        continue
      }
      if (!section && line.includes(' · ')) {
        for (const item of line.split(' · ')) {
          if (cuisineName(item)) draft.cuisine = cuisineName(item)
          else if (mealCategories.includes(item) || item === 'Desserts')
            draft.meal = recipeMeal({ meal: item })
          else if (cookingMethods.includes(item)) draft.method = item
          else metadata('food type', item)
        }
        continue
      }
      if (/^Per serving\b/i.test(line)) line = line.replace(/^Per serving\s*/i, 'Per serving: ')
    }
    const colon = line.indexOf(':')
    const key = (colon < 0 ? line : line.slice(0, colon))
      .trim()
      .toLowerCase()
      .replace(/\s*\((?:minutes?|mins?|g|kcal)\)$/, '')
    const value = colon < 0 ? '' : line.slice(colon + 1).trim()
    if (colon >= 0 && value && metadata(key, value)) continue
    if (Object.hasOwn(sections, key) || key === 'optional ingredients') {
      optional = key === 'optional ingredients'
      section = optional ? 'parts' : sections[key]
      if (!value) continue
      line = value
    }
    const marker = /^(?:step\s+\d+\s*[:.)-]?|\d+[.)]\s+|[-*•▪●–]\s*)\s*/i
    const listed = marker.test(line)
    line = line.replace(marker, '').trim()
    if (!line) continue
    if (section === 'parts') {
      if (/^\(optional\)$/i.test(line) && draft.parts.length) {
        draft.parts.at(-1).optional = true
        continue
      }
      const group = line.endsWith(':')
      draft.parts.push({
        text: line
          .replace(/:$/, '')
          .replace(/\s*\(optional\)$/i, '')
          .trim(),
        section: group,
        optional: !group && (optional || /\(optional\)$/i.test(line)),
      })
    } else if (section === 'instructions') {
      const prior = draft.instructions.at(-1)
      if (prior && numbered && !listed) prior.text += ' ' + line
      else draft.instructions.push({ text: line })
      numbered ||= listed
    } else if (section === 'utensils') draft.utensils.push(...line.split(/\s*[·,]\s*/))
    else if (section === 'nutrition') {
      for (const item of line.matchAll(
        /(\d+(?:\.\d+)?)\s*(?:g\s*)?(kcal|calories|protein|carbs|fat)\b/gi,
      ))
        metadata(item[2].toLowerCase(), item[1])
    } else if (section === 'tips') draft.tips += (draft.tips ? '\n' : '') + line
    else if (!section && !draft.title) draft.title = line
    else draft.description += (draft.description ? ' ' : '') + line
  }
  if (!draft.parts.some((x) => !x.section && x.text) || !draft.instructions.length)
    throw new RecipeFileError(
      'Could not find both lists. Add Ingredients and Steps headings on separate lines, then try again.',
    )
  if (draft.parts.length + draft.instructions.length + draft.utensils.length > 400)
    throw new RecipeFileError('Choose a single recipe with fewer than 400 entries.')
  draft.title ||= filename.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ')
  draft.prep ??= 0
  draft.cook ??= Math.max(0, (draft.time || 0) - draft.prep)
  draft.time = draft.prep + draft.cook
  return draft
}
