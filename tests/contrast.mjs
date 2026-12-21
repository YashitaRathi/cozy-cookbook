import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const css = ['base', 'themes']
  .map((name) => readFileSync(`src/client/styles/${name}.css`, 'utf8'))
  .join('\n')
  .replaceAll("'", '"')
function palette(selector) {
  const block = css.split(selector + ' {')[1].split('}')[0]
  return Object.fromEntries(
    [...block.matchAll(/--([\w-]+):\s*#([\da-f]{6});/gi)].map(([_, key, hex]) => [key, hex]),
  )
}

function luminance(hex) {
  const [r, g, b] = hex.match(/../g).map((channel) => {
    const x = parseInt(channel, 16) / 255
    return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function checkContrast(selector) {
  const colors = palette(selector)
  const meadow = selector.includes('meadow')
  for (const [background, foregrounds] of Object.entries({
    ...(meadow ? { sage: ['ink'] } : {}),
    paper: ['ink', 'title', 'muted'],
    surface: ['ink', 'title', 'muted', 'forest', 'oak', 'plum', 'purple', 'leaf', 'meat'],
    field: ['ink', 'muted'],
    mist: ['ink', 'muted', 'forest'],
    lavender: ['ink', 'plum'],
    'oak-light': ['oak'],
    forest: ['on-action'],
    meat: ['on-action'],
    ribbon: ['on-ribbon'],
    'post-unread': ['title', 'plum', 'muted'],
  })) {
    for (const foreground of foregrounds) {
      const a = luminance(colors[foreground])
      const b = luminance(colors[background])
      const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
      assert(
        ratio >= 4.5,
        `${selector} ${foreground} on ${background} has contrast ${ratio.toFixed(2)}`,
      )
    }
  }
}

checkContrast(':root')
checkContrast(':root[data-theme="dark"]')
checkContrast(':root[data-preference="meadow"]')
checkContrast(':root[data-preference="candy"]')
console.log('Palette contrast passed')
