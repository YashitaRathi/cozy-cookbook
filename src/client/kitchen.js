function recipeLabels(r, v) {
  const labels = [v.cuisine, r.private ? 'Only me' : ''].filter(Boolean)
  return labels.length
    ? '<div class="dishLabels">' +
        labels.map((x) => '<span>' + E(x) + '</span>').join('') +
        '</div>'
    : ''
}
function cookKey(r) {
  return 'cook:' + S.uid + ':' + r.id + ':' + (V(r).date || 0)
}
function progress(r) {
  if (demoMode) return demoProgress.get(cookKey(r)) || {}
  try {
    return JSON.parse(localStorage.getItem(cookKey(r))) || {}
  } catch {
    return {}
  }
}
function recipeTools(r) {
  const id = "'" + r.id + "'",
    steps = instructions(V(r)),
    state = progress(r)
  return (
    '<div class="dishTools">' +
    (steps.length
      ? B(
          state.index ? 'Resume step ' + (state.index + 1) : 'Cooking mode',
          'beginCook(' + id + ')',
          'chef-hat',
          'primary',
        )
      : '') +
    B('Print', 'printDish(' + id + ')') +
    (S.offline || demoMode ? '' : B('Save offline', 'offerOffline(' + id + ')', 'bookmark')) +
    '</div>'
  )
}
function scaleLine(text, factor) {
  if (factor === 1) return text
  const fractions = {
    '¼': 0.25,
    '½': 0.5,
    '¾': 0.75,
    '⅓': 1 / 3,
    '⅔': 2 / 3,
    '⅛': 0.125,
    '⅜': 0.375,
    '⅝': 0.625,
    '⅞': 0.875,
  }
  function amount(s) {
    if (fractions[s]) return fractions[s]
    if (s.includes('/')) {
      const [a, b] = s.split('/')
      return Number(a) / Number(b)
    }
    return Number(s)
  }
  const qty = '(?:\\d+\\s+\\d+/\\d+|\\d+/\\d+|\\d*\\s*[¼½¾⅓⅔⅛⅜⅝⅞]|\\d*\\.\\d+|\\d+)'
  return text.replace(new RegExp('^' + qty + '(?:\\s*[-–]\\s*' + qty + ')?'), (m) =>
    m.replace(new RegExp(qty, 'g'), (n) => {
      const parts = n
        .replace(/([0-9])([¼½¾⅓⅔⅛⅜⅝⅞])/, '$1 $2')
        .trim()
        .split(/\s+/)
      const value = parts.reduce((s, p) => s + amount(p), 0) * factor
      return Number.isFinite(value) ? String(+value.toFixed(2)) : n
    }),
  )
}
let cooking
function persistCook() {
  if (demoMode) return demoProgress.set(cookKey(cooking.r), cooking.state)
  try {
    localStorage.setItem(cookKey(cooking.r), JSON.stringify(cooking.state))
  } catch {}
}
async function keepAwake() {
  const c = cooking
  if (!c || document.hidden || !navigator.wakeLock || (c.lock && !c.lock.released)) return
  try {
    const lock = await navigator.wakeLock.request('screen')
    if (cooking !== c) await lock.release()
    else c.lock = lock
  } catch {}
}
function stopCooking() {
  const c = cooking
  if (!c) return
  cooking = null
  clearInterval(c.tick)
  c.audio?.close().catch(() => {})
  c.lock?.release().catch(() => {})
  document.removeEventListener('visibilitychange', keepAwake)
  c.box.close()
  c.box.remove()
  if (c.fullscreen && document.fullscreenElement === document.documentElement)
    document.exitFullscreen().catch(() => {})
}
function beginCook(id) {
  const r = find(id),
    v = V(r),
    steps = instructions(v),
    base = Math.max(1, Number(v.serves) || 1)
  if (!steps.length) return
  const box = document.createElement('dialog')
  box.className = 'cookMode'
  box.setAttribute('aria-label', 'Cooking mode')
  document.body.append(box)
  const state = { index: 0, serves: base, checked: [], timers: {}, ...progress(r) }
  state.index = Math.min(steps.length - 1, state.index)
  cooking = { r, v, base, steps, state, box }
  box.oncancel = (e) => {
    e.preventDefault()
    leaveCook()
  }
  box.showModal()
  if (!document.fullscreenElement && document.fullscreenEnabled)
    document.documentElement
      .requestFullscreen()
      .then(() => {
        if (cooking?.box === box) cooking.fullscreen = true
      })
      .catch(() => {})
  document.addEventListener('visibilitychange', keepAwake)
  keepAwake()
  drawStep()
  cooking.tick = setInterval(tickTimers, 500)
}
function leaveCook() {
  const { r } = cooking
  stopCooking()
  // Keep unsaved notes, selected tabs and checked ingredients in the underlying dialog.
  const tools = D.querySelector('.dishTools')
  if (tools) {
    tools.outerHTML = recipeTools(r)
    D.querySelector('.dishTools .primary')?.focus()
  }
}
// Start a range at the first check, and never mistake the plural s for seconds.
function suggestedMinutes(text) {
  const normalized = text.replace(/(\d*)½/g, (_, n) => (n || '0') + '.5')
  const hint = normalized.match(
    /(\d+(?:\.\d+)?)(?:\s*(?:–|-|to)\s*\d+(?:\.\d+)?)?\s*(minutes?|mins?|seconds?|secs?|hours?|hrs?)\b/i,
  )
  if (!hint) return ''
  const unit = hint[2].toLowerCase()[0]
  const value = Number(hint[1]) * (unit === 'h' ? 60 : unit === 's' ? 1 / 60 : 1)
  return value > 1440 ? '' : Math.max(0.01, +value.toFixed(3))
}

function drawStep() {
  const { state, box, v, steps, base } = cooking
  const n = state.index,
    step = steps[n],
    last = n === steps.length - 1
  persistCook()
  const minutes = suggestedMinutes(step.text)
  box.innerHTML = `<div class="cookSheet"><div class="cookContent">
    <div class="cookTop"><strong>${E(v.title)}</strong>${B('Exit', 'leaveCook()', 'x', 'plain', 'Exit cooking mode')}</div>
    <progress aria-label="Cooking progress" max="${steps.length}" value="${n + 1}"></progress>
    <section tabindex="-1" class="currentStep" aria-labelledby="stepNumber" aria-describedby="stepText"><b id="stepNumber">Step ${n + 1} of ${steps.length}</b>
    <p class="cookText" id="stepText">${E(step.text)}</p></section>
    ${step.photo ? cover(step) : ''}
    <section class="cookTimer"><form onsubmit="event.preventDefault();startTimer(this.minutes.value)">
    <label>Minutes<input name="minutes" type="number" step="any" min="0.01" max="1440" placeholder="Set time" value="${minutes}" required></label>
    <button class="mint">${I('clock')} Start timer</button></form><div id="runningTimers"></div></section>
    <details class="cookParts" ${!n ? 'open' : ''}><summary>Ingredients · <span id="serveCount"></span> servings</summary>
    <div class="cookCount">${B('−', 'resizeDish(-1)', '', '', 'Decrease servings')}<b id="yieldCount" role="status"></b>${B('+', 'resizeDish(1)', '', '', 'Increase servings')}</div>
    <div id="scaledParts"></div><small>Only leading quantities scale. Check amounts in the instructions.</small></details>
    ${last && v.tips ? '<h3>Tips</h3><p class="recipeText">' + E(v.tips) + '</p>' : ''}
    <small>Keep cooking mode open for timer alerts.</small></div>
    <footer><div class="timerAlerts"></div>${n ? B('Back', 'moveStep(-1)', 'chevron-left') : ''}
    ${last ? B('Finish cooking', 'finishDish()', '', 'primary') : B('Next step', 'moveStep(1)', 'chevron-right', 'primary')}</footer></div>`
  resizeDish(0)
  tickTimers()
  box.querySelector('.currentStep').focus({ preventScroll: true })
  box.scrollTop = 0
}
function moveStep(by) {
  cooking.state.index += by
  drawStep()
}
function resizeDish(by) {
  const { v, base, state } = cooking
  state.serves = Math.max(1, state.serves + by)
  $('#serveCount').textContent = state.serves
  $('#yieldCount').textContent = state.serves + ' servings'
  $('#scaledParts').innerHTML = recipeParts(v)
    .map((x, i) =>
      x.section
        ? '<h4>' + E(x.text) + '</h4>'
        : '<label><input type="checkbox" ' +
          (state.checked[i] ? 'checked' : '') +
          ' onchange="cooking.state.checked[' +
          i +
          ']=this.checked;persistCook()"> ' +
          E(scaleLine(x.text, state.serves / base)) +
          optionalLabel(x) +
          '</label>',
    )
    .join('')
  persistCook()
}
function startTimer(minutes) {
  try {
    cooking.audio ??= new AudioContext()
    cooking.audio.resume().catch(() => {})
  } catch {}
  const { state } = cooking
  state.timers[state.index] = { end: Date.now() + Math.round(minutes * 60) * 1000 }
  persistCook()
  tickTimers()
}
function cancelTimer(n) {
  cooking.box.querySelector('[name=minutes]').focus()
  delete cooking.state.timers[n]
  cooking.box.querySelector('.timerAlerts [data-step="' + n + '"]')?.remove()
  persistCook()
  tickTimers()
}
function tickTimers() {
  const { timers } = cooking.state
  const list = $('#runningTimers')
  const keys = Object.keys(timers)
  if (list.dataset.keys !== keys.join(',')) {
    list.dataset.keys = keys.join(',')
    list.innerHTML = keys
      .map(
        (n) =>
          '<div class="cookTop"><strong>Step ' +
          (+n + 1) +
          ' · <span id="clock' +
          n +
          '"></span></strong>' +
          B('Clear', 'cancelTimer(' + n + ')', 'x', 'plain', 'Clear timer for step ' + (+n + 1)) +
          '</div>',
      )
      .join('')
  }
  for (const n of keys) {
    const t = timers[n],
      secs = Math.max(0, Math.ceil((t.end - Date.now()) / 1000))
    $('#clock' + n).textContent = secs
      ? Math.floor(secs / 60) + ':' + String(secs % 60).padStart(2, '0')
      : 'Time’s up!'
    if (!secs && !t.alerted) {
      t.alerted = true
      persistCook()
      navigator.vibrate?.([250, 100, 250])
      const audio = cooking.audio
      if (audio && audio.state === 'running') {
        for (const offset of [0, 0.4, 0.8]) {
          const tone = audio.createOscillator(),
            gain = audio.createGain(),
            start = audio.currentTime + offset
          tone.frequency.value = 784
          gain.gain.setValueAtTime(0.15, start)
          gain.gain.exponentialRampToValueAtTime(0.001, start + 0.35)
          tone.connect(gain).connect(audio.destination)
          tone.start(start)
          tone.stop(start + 0.36)
        }
      }
      const notice = document.createElement('div')
      notice.className = 'timerDone'
      notice.dataset.step = n
      notice.setAttribute('role', 'alert')
      notice.textContent = 'Step ' + (+n + 1) + ' · Time’s up!'
      cooking.box.querySelector('.timerAlerts').append(notice)
      setTimeout(() => notice.remove(), 6000)
    }
  }
}
async function finishDish() {
  const { r } = cooking
  if (cooking.finishing) return
  if (
    Object.values(cooking.state.timers).some((t) => t.end > Date.now()) &&
    !confirm('Stop active timers and finish cooking?')
  )
    return
  cooking.finishing = true
  if (!demoMode && !S.offline && !navigator.onLine) {
    cooking.finishing = false
    toast('Reconnect to finish cooking, or reopen a saved copy offline.')
    return
  }
  if (S.offline) {
    if (!(await offlineCooked(r))) {
      cooking.finishing = false
      return
    }
  } else {
    try {
      await api('cooked', null, r.id)
    } catch {
      if (cooking) cooking.finishing = false
      return
    }
    if (!cooking) return
    if (!S) return stopCooking()
  }
  try {
    if (demoMode) demoProgress.delete(cookKey(r))
    else localStorage.removeItem(cookKey(r))
  } catch {}
  stopCooking()
  pop(
    '<h2>Enjoy your meal!</h2><p>' +
      E(V(r).title) +
      '</p>' +
      (S.offline
        ? '<p>Reconnect to sync and leave a review.</p>' + B('Done', 'D.close()')
        : reviewForm(r, B('Done', 'D.close()'))),
  )
}
