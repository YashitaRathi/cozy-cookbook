function kitchenStories(r) {
  if (page === 1 && !r.reviews.length) return ''
  const stories = '<h3>Kitchen stories</h3><div class="reviews">' + reviewList(r) + '</div>'
  if (page === 1) return stories
  return stories + reviewForm(r)
}

function reviewForm(r, secondary = '') {
  return form(
    starPicker() + T('text', 'Your review') + upload,
    'Share review',
    "d=>review(d,'" + r.id + "')",
    secondary,
  )
}
const starIcon =
  '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round"><path d="M11.2 3Q12 1.4 12.8 3L15.6 8.5 21.5 9.4Q23 9.6 21.9 10.8L17.6 15 18.6 21Q18.8 22.4 17.4 21.7L12 18.8 6.6 21.7Q5.2 22.4 5.4 21L6.4 15 2.1 10.8Q1 9.6 2.5 9.4L8.4 8.5Z"/></svg>'
function starPicker() {
  return (
    '<fieldset class="starPicker"><legend>Your rating</legend><div>' +
    [1, 2, 3, 4, 5]
      .map(
        (n) =>
          '<label><input type="radio" name="rating" value="' +
          n +
          '" aria-label="' +
          n +
          (n === 1 ? ' star' : ' stars') +
          '" required>' +
          starIcon +
          '</label>',
      )
      .join('') +
    '</div></fieldset>'
  )
}
function reviewList(r) {
  return r.reviews
    .map((x) => {
      const actions = x.mine
        ? '<div class="reviewActions" data-recipe="' +
          E(r.id) +
          '" data-review="' +
          E(x.reviewId) +
          '">' +
          B('Delete review', 'confirmReview(this)', 'trash-2', 'plain') +
          '</div>'
        : ''
      return panel(
        '<b>' +
          E(x.name) +
          '</b> · ' +
          E(x.rating) +
          ' ★ · v' +
          E(x.version) +
          '<p class="recipeText">' +
          E(x.text) +
          '</p>' +
          (x.photo ? cover(x) : '') +
          actions,
      )
    })
    .join('')
}
function confirmReview(button) {
  button.hidden = true
  button.insertAdjacentHTML(
    'afterend',
    '<div><b>Delete this review and its rating?</b>' +
      row(
        B('Cancel', 'cancelReview(this)') + B('Yes, delete', 'deleteReview(this)', '', 'danger'),
      ) +
      '</div>',
  )
  button.nextElementSibling.querySelector('button').focus()
}
function cancelReview(button) {
  const actions = button.closest('.reviewActions')
  actions.lastElementChild.remove()
  actions.firstElementChild.hidden = false
  actions.firstElementChild.focus()
}
async function deleteReview(button) {
  const actions = button.closest('.reviewActions'),
    list = actions.closest('.reviews')
  const { recipe, review } = actions.dataset
  const buttons = actions.querySelectorAll('button')
  buttons.forEach((b) => (b.disabled = true))
  try {
    await api('deleteReview', review, recipe)
    if (S && list.isConnected && D.open) {
      list.innerHTML = reviewList(find(recipe))
      D.querySelector('#tab-reviews')?.focus()
      toast('Review deleted')
    }
  } catch {
    buttons.forEach((b) => (b.disabled = false))
  }
}
async function review(d, id) {
  try {
    d.photo = await photo(d.file)
    delete d.file
    await api('review', d, id)
    if (S) detail(id, null, 'reviews')
  } catch (err) {
    toast(err.message || 'Could not save review')
  }
}
function historyView(id) {
  let r = find(id)
  pop(
    '<h2>Recipe journey</h2>' +
      r.versions
        .map((x, i) =>
          panel(
            B(
              (i ? 'Version ' + (i + 1) : 'Original') + ' · ' + (x.by || r.creator),
              "detail('" + id + "'," + i + ')',
            ) +
              (x.date ? new Date(x.date).toLocaleString() : '') +
              (r.mine && x !== V(r) ? B('Restore', "restore('" + id + "'," + i + ')') : ''),
          ),
        )
        .join(''),
  )
}
async function restore(id, i) {
  const recipe = find(id)
  const version = recipe.versions[i]
  if (
    version.private &&
    !recipe.private &&
    !confirm('Share this private version with all members?')
  )
    return
  await api('save', { ...version, private: !!recipe.private }, id)
  detail(id)
}
