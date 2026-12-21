function cuisineField(value) {
  return `<div class="cuisineField">
    <label for="dishCuisine">Cuisine (optional)</label>
    <div class="cuisineControl">
    <input id="dishCuisine" name="cuisine" maxlength="60" value="${E(value)}"
      placeholder="Choose a cuisine" autocomplete="off" role="combobox"
      aria-expanded="false" aria-autocomplete="list" aria-controls="cuisineChoices"
      onclick="showCuisines(this, true)" oninput="searchCuisines(this)" onkeydown="cuisineKeydown(event)"
      onblur="closeCuisines(this)" aria-describedby="cuisineError">
    <button type="button" class="plain" aria-label="Browse cuisines" tabindex="-1"
      onmousedown="event.preventDefault()" onclick="toggleCuisines()">⌄</button>
    <div class="cuisinePopup" hidden>
      <div id="cuisineChoices" role="listbox" aria-label="Cuisines" onscroll="syncCuisineScroll()"></div>
      <div class="cuisineTrack" aria-hidden="true" onpointerdown="scrollCuisines(event)"
        onpointermove="if(this.hasPointerCapture(event.pointerId))scrollCuisines(event)"><span></span></div>
    </div>
    </div>
    <small id="cuisineError" role="status"></small>
  </div>`
}

function closeCuisines(input) {
  input.setAttribute('aria-expanded', 'false')
  input.removeAttribute('aria-activedescendant')
  $('.cuisinePopup').hidden = true
}

function searchCuisines(input) {
  const invalid = cuisineName(input.value) === null && input.value !== input.defaultValue
  input.setCustomValidity(invalid ? 'Choose a listed cuisine or leave it blank.' : '')
  showCuisines(input)
}

function showCuisines(input, all = false) {
  const list = $('#cuisineChoices')
  const query = all ? '' : cuisineKey(input.value)
  const matches = popularCuisines.filter((name) => cuisineKey(name).includes(query))
  $('#cuisineError').textContent = matches.length
    ? ''
    : 'No match. Choose a listed cuisine or leave it blank.'
  if (!matches.length) return closeCuisines(input)
  list.innerHTML = matches
    .map(
      (name, i) =>
        `<div role="option" id="cuisine-${i}" aria-selected="false"
      onmousedown="event.preventDefault()" onclick="pickCuisine(this)">${E(name)}</div>`,
    )
    .join('')
  list.parentElement.hidden = false
  list.scrollTop = 0
  syncCuisineScroll()
  input.removeAttribute('aria-activedescendant')
  input.setAttribute('aria-expanded', 'true')
}

function toggleCuisines() {
  const input = $('#dishCuisine')
  input.focus()
  if ($('.cuisinePopup').hidden) showCuisines(input, true)
  else closeCuisines(input)
}

function pickCuisine(option) {
  const input = $('#dishCuisine')
  input.value = option.textContent
  input.dispatchEvent(new Event('change', { bubbles: true }))
  input.setCustomValidity('')
  $('#cuisineError').textContent = ''
  input.focus()
  closeCuisines(input)
}

function cuisineKeydown(event) {
  const input = event.target
  const list = $('#cuisineChoices')
  if (event.isComposing) return
  if (event.key === 'Escape' && !list.parentElement.hidden) {
    event.preventDefault()
    closeCuisines(input)
    return
  }
  const active = list.querySelector('[aria-selected="true"]')
  if (event.key === 'Enter') {
    event.preventDefault()
    if (!list.parentElement.hidden && active) pickCuisine(active)
    else closeCuisines(input)
    return
  }
  if (
    !['ArrowDown', 'ArrowUp'].includes(event.key) &&
    (list.parentElement.hidden || !['Home', 'End'].includes(event.key))
  )
    return
  event.preventDefault()
  if (list.parentElement.hidden) showCuisines(input, true)
  const previous = list.contains(active) ? active : null
  let next
  if (event.key === 'Home') next = list.firstElementChild
  else if (event.key === 'End') next = list.lastElementChild
  else if (event.key === 'ArrowDown') next = previous?.nextElementSibling || list.firstElementChild
  else next = previous?.previousElementSibling || list.lastElementChild
  previous?.setAttribute('aria-selected', 'false')
  next.setAttribute('aria-selected', 'true')
  input.setAttribute('aria-activedescendant', next.id)
  next.scrollIntoView({ block: 'nearest' })
}

// Keep focus in the combobox during track jumps and mouse or touch drags.
function syncCuisineScroll() {
  const list = $('#cuisineChoices')
  if (!list || !list.clientHeight) return
  const track = list.nextElementSibling
  const overflow = list.scrollHeight - list.clientHeight
  track.hidden = overflow <= 0
  if (track.hidden) return
  const thumb = track.firstElementChild
  thumb.style.height =
    Math.max(30, (track.clientHeight * list.clientHeight) / list.scrollHeight) + 'px'
  thumb.style.top = ((track.clientHeight - thumb.offsetHeight) * list.scrollTop) / overflow + 'px'
}

function scrollCuisines(event) {
  const track = event.currentTarget
  const list = track.previousElementSibling
  const thumb = track.firstElementChild
  if (event.type === 'pointerdown') {
    if (event.button !== 0) return
    event.preventDefault()
    track.setPointerCapture(event.pointerId)
    track.dataset.offset =
      event.target === thumb
        ? event.clientY - thumb.getBoundingClientRect().top
        : thumb.offsetHeight / 2
  }
  const y = event.clientY - track.getBoundingClientRect().top - Number(track.dataset.offset)
  list.scrollTop =
    (y / (track.clientHeight - thumb.offsetHeight)) * (list.scrollHeight - list.clientHeight)
  syncCuisineScroll()
}
